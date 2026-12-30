import test from 'node:test'
import assert from 'node:assert/strict'
import {eventAPI,createMemoryEventDB,createSQLiteEventDB,normalizeEvent} from '../hosting/events.mjs'
import {eventLink,eventICS} from '../arcade/event-tool.mjs'
const token=n=>n.toString(16).padStart(64,'0')
const sample={title:'Junta 🎉',type:'Fiesta',place:'Calle 3, Santiago',description:'Hola; amigos\nNos vemos.',date:'2027-01-02',time:'17:00',zone:'America/Santiago',start:'2027-01-02T20:00:00.000Z',capacity:10}
function setup(db=createMemoryEventDB()){
 const call=async(action,data,ip='local',origin)=>{const response=await eventAPI(new Request('https://events.example/api/events/'+action,{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip,...(origin?{Origin:origin}:{})},body:JSON.stringify(data)}),db);return {status:response.status,data:await response.json(),headers:response.headers}}
 return{call,create:(over={})=>call('create',{...sample,...over},'create-event')}
}
test('event validation, safe links and calendar escaping',()=>{
 for(const bad of [{title:''},{capacity:0},{capacity:'5'},{date:'2027-02-31'},{zone:'invalid'},{time:'18:00'},{start:'2027-01-02T21:00:00.000Z'}])assert.throws(()=>normalizeEvent({...sample,...bad}))
 assert.deepEqual(normalizeEvent(sample),sample)
 const id='a'.repeat(32),link=eventLink(id,'https://geocam25.github.io/GameQuiz/?private=yes#secret')
 assert.equal(link,'https://geocam25.github.io/GameQuiz/?herramienta=eventos&evento='+id)
 const calendar=eventICS({...sample,id},0);assert.match(calendar,/DTSTART:20270102T200000Z\r\n/);assert.ok(calendar.includes('LOCATION:Calle 3\\, Santiago'));assert.ok(calendar.includes('DESCRIPTION:Hola\\; amigos\\nNos vemos.'))
 assert.ok(!eventICS({...sample,description:'hello\r\nATTENDEE:fake',id},0).includes('\r\nATTENDEE:'))
})
test('RSVP private organizer list and unique update by browser',async()=>{
 const {call,create}=setup(),c=await create(),{id,ownerToken}=c.data;assert.equal(c.status,201)
 const a=await call('rsvp',{id,guestToken:token(1),name:'Ana',answer:'yes',companions:2});assert.equal(a.status,200);assert.equal(a.data.remaining,7)
 await call('rsvp',{id,guestToken:token(2),name:'Beto',answer:'maybe',companions:2})
 const update=await call('rsvp',{id,guestToken:token(1),name:'Ana',answer:'no',companions:20});assert.equal(update.data.myRSVP.companions,0);assert.equal(update.data.remaining,10)
 const publicView=await call('lookup',{id});assert.equal(publicView.data.myRSVP,null);assert.equal(publicView.data.organizer,false);assert.equal(publicView.data.responses,undefined);assert.equal(publicView.data.totals,undefined);assert.equal(publicView.data.ownerToken,undefined);assert.ok(!JSON.stringify(publicView.data).includes('Ana'));assert.match(publicView.headers.get('cache-control'),/no-store/)
 const guest=await call('lookup',{id,guestToken:token(2)});assert.equal(guest.data.myRSVP.name,'Beto');assert.ok(!JSON.stringify(guest.data).includes('Ana'))
 const owner=await call('lookup',{id,ownerToken});assert.deepEqual(owner.data.totals,{yes:0,no:1,maybe:1,attending:0});assert.equal(owner.data.responses.length,2);assert.ok(!JSON.stringify(owner.data).includes(ownerToken))
})
test('capacity CAS rejects concurrent oversubscription and preserves own updates',async()=>{
 const {call,create}=setup(),{data:{id,ownerToken}}=await create({capacity:5})
 const results=await Promise.all(Array.from({length:20},(_,i)=>call('rsvp',{id,guestToken:token(100+i),name:'Guest '+i,answer:'yes',companions:0},'guest-'+i)))
 assert.equal(results.filter(x=>x.status===200).length,5);assert.equal(results.filter(x=>x.data.code==='EVENT_FULL').length,15)
 const owner=await call('lookup',{id,ownerToken});assert.equal(owner.data.totals.attending,5);assert.equal(owner.data.remaining,0)
 const i=results.findIndex(x=>x.status===200);assert.equal((await call('rsvp',{id,guestToken:token(100+i),name:'Corrected',answer:'yes',companions:0})).status,200)
 assert.equal((await call('rsvp',{id,guestToken:token(100+i),name:'Corrected',answer:'no',companions:0})).status,200)
 assert.equal((await call('lookup',{id,ownerToken})).data.remaining,1)
})
test('organizer-only edit status, responses retained and input validation',async()=>{
 const {call,create}=setup(),{data:{id,ownerToken}}=await create()
 assert.equal((await call('edit',{id,...sample,ownerToken:token(4)})).status,403)
 assert.equal((await call('status',{id,ownerToken:token(4),closed:true})).status,403)
 for(const bad of [{name:''},{answer:'other'},{companions:-1},{companions:21},{companions:'2'}])assert.equal((await call('rsvp',{id,guestToken:token(5),name:'A',answer:'yes',...bad})).status,400)
 await call('rsvp',{id,guestToken:token(5),name:'A',answer:'yes',companions:1})
 assert.equal((await call('edit',{...sample,id,ownerToken,capacity:1})).status,409)
 const update=await call('edit',{...sample,id,ownerToken,title:'Nuevo lugar',capacity:4});assert.equal(update.status,200);assert.equal(update.data.title,'Nuevo lugar');assert.equal(update.data.totals.attending,2)
 assert.equal((await call('status',{id,ownerToken,closed:true})).data.closed,true)
 assert.equal((await call('rsvp',{id,guestToken:token(5),name:'A',answer:'no'})).data.code,'EVENT_CLOSED')
 assert.equal((await call('status',{id,ownerToken,closed:false})).data.closed,false)
 assert.equal((await call('rsvp',{id,guestToken:token(5),name:'A',answer:'no'})).status,200)
 assert.equal((await call('lookup',{id},'cors','https://evil.example')).status,403)
 assert.equal((await call('lookup',{id},'cors','https://geocam25.github.io')).headers.get('access-control-allow-origin'),'https://geocam25.github.io')
})
test('SQLite durable adapter survives replacement',async t=>{
 let DatabaseSync;try{({DatabaseSync}=await import('node:sqlite'))}catch{t.skip('node:sqlite unavailable');return}
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());const first=setup(createSQLiteEventDB(sql)),{data:{id,ownerToken}}=await first.create()
 await first.call('rsvp',{id,guestToken:token(300),name:'Ana',answer:'yes',companions:3})
 const second=setup(createSQLiteEventDB(sql)),r=await second.call('lookup',{id,ownerToken,guestToken:token(300)});assert.equal(r.data.totals.attending,4);assert.equal(r.data.myRSVP.name,'Ana');assert.equal(r.data.organizer,true)
})
