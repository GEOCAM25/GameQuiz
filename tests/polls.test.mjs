import test from 'node:test'
import assert from 'node:assert/strict'
import {pollAPI,createMemoryPollDB,createSQLitePollDB,normalizePoll} from '../hosting/polls.mjs'
import {pollLink} from '../arcade/poll-tool.mjs'
const token=n=>n.toString(16).padStart(64,'0')
function setup(db=createMemoryPollDB()){
 const call=async(action,data,ip='local',origin)=>{const response=await pollAPI(new Request('https://poll.example/api/polls/'+action,{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip,...(origin?{Origin:origin}:{})},body:JSON.stringify(data)}),db);return {status:response.status,data:await response.json(),headers:response.headers}}
 const create=(mode='single')=>call('create',{question:'¿Qué comemos?',options:['Pizza','Sushi','Tacos'],mode},'create-'+mode)
 return {call,create}
}
test('validation and safe guest link',()=>{
 assert.throws(()=>normalizePoll({question:'Q',options:['Sí','Si'],mode:'single'}))
 assert.throws(()=>normalizePoll({question:'Q',options:['A','B'],mode:'other'}))
 assert.throws(()=>normalizePoll({question:'',options:['A','B'],mode:'single'}))
 const id='a'.repeat(32); const link=pollLink(id,'https://geocam25.github.io/GameQuiz/?private=secret#private')
 assert.equal(link,'https://geocam25.github.io/GameQuiz/?herramienta=encuestas&encuesta='+id)
})
test('real voting is anonymous with per-browser updates and unique counts',async()=>{
 const {call,create}=setup(),c=await create(),{id,ownerToken}=c.data
 assert.equal(c.status,201);assert.match(ownerToken,/^[a-f0-9]{64}$/)
 const first=await call('vote',{id,voterToken:token(1),selection:[0]})
 assert.equal(first.status,200);assert.deepEqual(first.data.counts,[1,0,0]);assert.equal(first.data.total,1)
 await call('vote',{id,voterToken:token(2),selection:[0]})
 const updated=await call('vote',{id,voterToken:token(1),selection:[2]})
 assert.equal(updated.data.total,2);assert.deepEqual(updated.data.counts,[1,0,1])
 const pub=await call('lookup',{id})
 assert.deepEqual(pub.data.myVote,null);assert.equal(pub.data.organizer,false)
 assert.deepEqual(Object.keys(pub.data).sort(),['closed','counts','id','mode','myVote','options','organizer','question','total'])
 assert.match(pub.headers.get('cache-control'),/no-store/)
 assert.equal((await call('lookup',{id,voterToken:token(1)})).data.myVote[0],2)
 assert.equal((await call('lookup',{id,ownerToken})).data.organizer,true)
})
test('organizer-only close and reopen, invalid ballots rejected',async()=>{
 const {call,create}=setup(),{data:{id,ownerToken}}=await create()
 assert.equal((await call('status',{id,ownerToken:token(5),closed:true})).status,403)
 for(const selection of [[0,1],[9],[],[0,0],[0.2],['0']])assert.equal((await call('vote',{id,voterToken:token(3),selection})).status,400)
 assert.equal((await call('status',{id,ownerToken,closed:true})).data.closed,true)
 assert.equal((await call('vote',{id,voterToken:token(3),selection:[1]})).data.code,'POLL_CLOSED')
 assert.equal((await call('status',{id,ownerToken,closed:false})).data.closed,false)
 assert.equal((await call('vote',{id,voterToken:token(3),selection:[1]})).status,200)
})
test('multiple selection and concurrent CAS updates',async()=>{
 const {call,create}=setup(),{data:{id}}=await create('multiple')
 const votes=await Promise.all(Array.from({length:20},(_,i)=>call('vote',{id,voterToken:token(100+i),selection:[0,2]},'voter-'+i)))
 assert.ok(votes.every(x=>x.status===200))
 const final=await call('lookup',{id})
 assert.equal(final.data.total,20);assert.deepEqual(final.data.counts,[20,0,20])
 const update=await call('vote',{id,voterToken:token(100),selection:[1]})
 assert.deepEqual(update.data.counts,[19,1,19])
 assert.equal(update.data.total,20)
})
test('CORS and limits',async()=>{
 const {call,create}=setup(),{data:{id}}=await create('multiple')
 assert.equal((await call('lookup',{id},'cors','https://bad.example')).status,403)
 assert.equal((await call('lookup',{id},'cors','https://geocam25.github.io')).headers.get('access-control-allow-origin'),'https://geocam25.github.io')
 assert.equal((await call('lookup',{id:'bad'})).status,400)
 const all=await Promise.all(Array.from({length:10},()=>call('create',{question:'Q',options:['A','B'],mode:'single'},'rate-limit')))
 assert.equal(all.filter(x=>x.status===429).length,2)
})
test('SQLite durable adapter survives replacement',async t=>{
 let DatabaseSync;try{({DatabaseSync}=await import('node:sqlite'))}catch{t.skip('node:sqlite unavailable');return}
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close())
 const first=setup(createSQLitePollDB(sql)),{data:{id,ownerToken}}=await first.create('multiple')
 await first.call('vote',{id,voterToken:token(300),selection:[0,2]})
 const second=setup(createSQLitePollDB(sql)),r=await second.call('lookup',{id,ownerToken,voterToken:token(300)})
 assert.equal(r.data.total,1);assert.equal(r.data.organizer,true);assert.deepEqual(r.data.myVote,[0,2])
})
