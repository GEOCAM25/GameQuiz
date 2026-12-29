import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {normalizeSantaDraw,santaNameKey,santaDerangement,santaPinValid,santaNewPin} from '../arcade/secret-santa-core.mjs'
import {secretSantaAPI,createMemorySecretSantaDB,createSQLiteSecretSantaDB} from '../hosting/secret-santa.mjs'
import {santaLink,santaIdFromHash,santaRequest} from '../arcade/secret-santa.mjs'

let count=0
const createClient=db=>{
 const client='198.51.100.'+(++count)
 return async (action,body,{origin,method='POST'}={})=>{
  const request=new Request('https://gamequiz-copa-relampago-rs25.drysong32.chatgpt.site/api/secret-santa/'+action,{method,headers:{'CF-Connecting-IP':client,'Content-Type':'application/json',...(origin?{Origin:origin}:{})},...(method==='POST'?{body:JSON.stringify(body)}:{})})
  const r=await secretSantaAPI(request,db)
  return {status:r.status,headers:r.headers,data:method==='OPTIONS'?null:await r.json()}
 }
}
const demo={names:['Ana','Bruno','Carla','Diego','Érika'],title:'Navidad',date:'2027-12-25',budget:'$10.000',note:'Envuelve tu regalo'}
const personData=(id,person)=>({id,personId:person.id,pin:person.pin})
test('Sorteo: limpieza, nombres únicos y reparto criptográfico sin repetidos ni autoasignaciones',()=>{
 assert.throws(()=>normalizeSantaDraw({names:['José','Jose']}),/repetidos/)
 assert.throws(()=>normalizeSantaDraw({names:['Solo']}),/Participan/)
 assert.throws(()=>normalizeSantaDraw({names:Array.from({length:49},(_,i)=>'Invitado '+i)}),/Participan/)
 assert.equal(normalizeSantaDraw({...demo,date:'2027-02-31'}).date,'')
 assert.equal(santaNameKey('  ÉRIKA  '),'erika')
 for(let n=2;n<=48;n++)for(let i=0;i<5;i++){
  const assigned=santaDerangement(n)
  assert.equal(new Set(assigned).size,n)
  assert.ok(assigned.every((p,j)=>p!==j&&p>=0&&p<n))
 }
 for(let i=0;i<30;i++)assert.ok(santaPinValid(santaNewPin()))
})
test('Amigo secreto: enlace común, PIN personal, y un solo resultado por participante',async()=>{
 const db=createMemorySecretSantaDB(),call=createClient(db)
 const created=await call('create',demo)
 assert.equal(created.status,201)
 const {id,people}=created.data
 assert.equal(people.length,5)
 assert.equal(new Set(people.map(p=>p.pin)).size,5)
 assert.ok(people.every(p=>santaPinValid(p.pin)&&!('assigned'in p)&&!('friend'in p)))
 const link=santaLink(id,'https://geocam25.github.io/GameQuiz/?game=tools')
 const parsed=new URL(link)
 assert.equal(parsed.pathname,'/GameQuiz/amigo-secreto.html')
 assert.equal(santaIdFromHash(parsed.hash),id)
 assert.equal(parsed.search,'')
 assert.ok(!people.some(p=>link.includes(p.pin)))
 const lookup=await call('lookup',{id})
 assert.equal(lookup.status,200)
 assert.deepEqual(lookup.data.people,people.map(({id,name})=>({id,name})))
 people.forEach(p=>assert.ok(!JSON.stringify(lookup.data).includes(p.pin)))
 assert.equal((await call('verify',{id,personId:people[0].id,pin:people[1].pin})).status,401)
 assert.equal((await call('claim',{id,personId:people[0].id,pin:people[1].pin,confirm:true})).status,401)
 for(const person of people){
  const before=await call('verify',personData(id,person));assert.deepEqual(before.data,{ok:true,name:person.name})
  assert.equal((await call('claim',personData(id,person))).status,400)
 }
 const revealed=await Promise.all(people.map(p=>call('claim',{...personData(id,p),confirm:true})))
 assert.ok(revealed.every(r=>r.status===200&&r.data.friend!==r.data.name))
 assert.equal(new Set(revealed.map(r=>r.data.friend)).size,people.length)
 assert.deepEqual(new Set(revealed.map(r=>r.data.friend)),new Set(people.map(p=>p.name)))
 for(const p of people){
  const again=await call('claim',{...personData(id,p),confirm:true});assert.equal(again.status,409)
  assert.equal(again.data.code,'ALREADY_REVEALED');assert.ok(!('friend'in again.data))
 }
})
test('Claims simultáneos: solamente un ganador y persistencia entre conexiones SQLite',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'gamequiz-secret-santa-')),file=join(dir,'test.sqlite')
 let sql=new DatabaseSync(file)
 try{
  const a=createClient(createSQLiteSecretSantaDB(sql))
  const {data:{id,people}}=await a('create',demo)
  const b=createClient(createSQLiteSecretSantaDB(sql)),payload={...personData(id,people[0]),confirm:true}
  const [x,y]=await Promise.all([a('claim',payload),b('claim',payload)])
  assert.deepEqual([x.status,y.status].sort(),[200,409])
  assert.equal([x,y].filter(r=>'friend'in r.data).length,1)
  sql.close();sql=new DatabaseSync(file)
  const c=createClient(createSQLiteSecretSantaDB(sql))
  assert.equal((await c('claim',payload)).status,409)
  assert.equal((await c('lookup',{id})).data.people.length,5)
  const row=sql.prepare('SELECT payload FROM game_secret_santa WHERE id=?').get(id)
  assert.ok(!people.some(p=>row.payload.includes(p.pin)),'Los PIN no quedan almacenados en texto plano')
 }finally{sql.close();rmSync(dir,{recursive:true,force:true})}
})
test('CORS exacto, respuestas privadas no cacheadas y API desde Pages',async()=>{
 const call=createClient(createMemorySecretSantaDB())
 const allowed=await call('lookup',{}, {origin:'https://geocam25.github.io',method:'OPTIONS'})
 assert.equal(allowed.status,204)
 assert.equal(allowed.headers.get('Access-Control-Allow-Origin'),'https://geocam25.github.io')
 const denied=await call('lookup',{}, {origin:'https://evil.example.com'})
 assert.equal(denied.status,403)
 assert.equal(denied.headers.get('Access-Control-Allow-Origin'),null)
 const good=await call('create',demo,{origin:'https://geocam25.github.io'})
 assert.equal(good.headers.get('Cache-Control'),'no-store, private')
 assert.equal(good.headers.get('Referrer-Policy'),'no-referrer')
 let passed=false
 await santaRequest('lookup',{id:good.data.id},{location:{origin:'https://geocam25.github.io',pathname:'/GameQuiz/amigo-secreto.html'},fetcher:async(url,req)=>{
  assert.equal(url,'https://gamequiz-copa-relampago-rs25.drysong32.chatgpt.site/api/secret-santa/lookup')
  assert.equal(req.cache,'no-store');assert.equal(req.credentials,'omit')
  passed=true;return Response.json({people:[]})
 }})
 assert.ok(passed)
})
