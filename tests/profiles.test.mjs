import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {profileAPI,publicProfile,createMemoryProfileDB,createSQLiteProfileDB,mergeProfileRows,profileSummary} from '../hosting/profiles.mjs'

let fixture=0
function setup(t,{memory=false}={}){
 const sql=memory?null:new DatabaseSync(':memory:')
 if(sql){sql.exec(readFileSync('drizzle/0001_game_profiles.sql','utf8'));t.after(()=>sql.close())}
 const db=memory?createMemoryProfileDB():{prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}}},ip='192.0.2.'+(++fixture),now=1800000000000
 async function request(route,{method,body,credential,origin,headers={}}={}){
  return profileAPI(new Request('https://game.local/api/profile/'+route,{method:method||((body===undefined)?'GET':'POST'),headers:{'CF-Connecting-IP':ip,...(body===undefined?{}:{'Content-Type':'application/json'}),...(credential?{Authorization:'Bearer '+credential}:{}),...(origin?{Origin:origin}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),db,()=>now)
 }
 async function get(route,args,status=200){const response=await request(route,args);assert.equal(response.status,status,await response.clone().text());return response.json()}
 const create=async(name='Ricardo',rows=[],extra={})=>get('create',{body:{name,look:{character:'c3',color:'#72dbb5',outfit:'Astronauta',accessory:'crown'},rows,...extra}},201)
 return {db,sql,request,get,create,now}
}
const row=(id,patch={})=>({id,mode:'trivia',date:1799999999000,kind:'solo',completed:true,score:1250,correct:4,total:6,streak:3,win:true,accuracy:true,...patch})

test('perfil D1: credencial privada, verificador almacenado y recuperación en otro dispositivo',async t=>{
 const {sql,get,create}=setup(t),account=await create('Ricardo',[row('a')])
 assert.match(account.credential,/^gq1\.[0-9a-f-]{36}\.[a-f0-9]{64}$/)
 assert.equal(account.profile.name,'Ricardo');assert.equal(account.profile.look.character,'c3');assert.equal(account.rows.length,1)
 const stored=sql.prepare('SELECT * FROM game_profiles').get()
 assert.equal(stored.id,account.profile.id);assert.match(stored.auth_hash,/^[a-f0-9]{64}$/)
 assert.ok(!stored.payload.includes(account.credential));assert.ok(!JSON.stringify(stored).includes(account.credential.split('.').at(-1)))
 const recovered=await get('state',{credential:account.credential})
 assert.deepEqual(recovered.profile,account.profile);assert.deepEqual(recovered.rows,account.rows);assert.equal(recovered.credential,undefined)
 await get('state',{},401)
 await get('state',{credential:account.profile.id},401)
 await get('state',{credential:account.credential.slice(0,-1)+(account.credential.at(-1)==='a'?'b':'a')},401)
 await get('sync',{body:{rows:[row('unauthorized')]}},401)
})
test('perfiles con nombres iguales son independientes; no se pueden leer por nombre o ID',async t=>{
 const {db,get,create}=setup(t),a=await create('Jugador',[row('a')]),b=await create('Jugador',[row('b')])
 assert.notEqual(a.profile.id,b.profile.id);assert.notEqual(a.credential,b.credential)
 assert.deepEqual((await get('state',{credential:a.credential})).rows.map(r=>r.id),['a'])
 assert.deepEqual((await get('state',{credential:b.credential})).rows.map(r=>r.id),['b'])
 assert.equal(await publicProfile(db,a.profile.id),null);assert.equal(await publicProfile(db,'Jugador'),null)
 const fake=a.credential.replace(a.profile.id,b.profile.id)
 assert.equal(await publicProfile(db,fake),null)
})
test('deduplicación y fusión monotónica: snapshots atrasados, concurrencia y nueva partida real',async t=>{
 const {get,create}=setup(t),account=await create('A',[row('same',{completed:false,total:2,score:70,revision:1}),row('o')])
 const credential=account.credential,send=rows=>get('sync',{credential,body:{rows}})
 const first=await send([row('same',{total:6,score:1800,revision:5,final:true}),row('other')]);assert.equal(first.rows.length,3)
 const second=await send([row('same',{total:1,score:50,revision:0,completed:false}),row('other')]);assert.equal(second.rows.length,3)
 const current=second.rows.find(r=>r.id==='same');assert.equal(current.total,6);assert.equal(current.score,1800);assert.equal(current.completed,true)
 await Promise.all([send([row('device-A')]),send([row('device-B')])]);const state=await get('state',{credential})
 assert.equal(state.rows.length,5);assert.equal(state.summary.played,5);assert.equal(state.summary.wins,5)
 assert.ok(state.rows.some(x=>x.id==='device-A')&&state.rows.some(x=>x.id==='device-B'))
})
test('resumen para salas: agrega logros, mejores juegos por victorias, nunca credencial ni registros privados',async t=>{
 const {db,create,get}=setup(t),account=await create('A',[row('private-id',{detail:'mensaje privado',opponent:'No se comparte',date:1799999999001}),row('bowling',{mode:'bowling',score:99999999,accuracy:false,win:false}),row('trivia-2',{mode:'trivia',score:100,correct:3,total:4})])
 const pub=await publicProfile(db,account.credential)
 assert.equal(pub.name,'A');assert.equal(pub.summary.source,'personal');assert.equal(pub.summary.played,3)
 assert.equal(pub.summary.bestGames[0].mode,'trivia');assert.equal(pub.summary.bestGames[0].accuracyPercent,70)
 const serialized=JSON.stringify(pub);for(const privateValue of [account.credential,'private-id','mensaje privado','No se comparte','1799999999001'])assert.ok(!serialized.includes(privateValue),privateValue)
 assert.deepEqual(Object.keys(pub).sort(),['avatar','id','look','name','shareProgress','summary'])
 const updated=await get('sync',{credential:account.credential,body:{profile:{name:'Nuevo',shareProgress:false},revision:account.revision,rows:[]}})
 assert.equal(updated.profile.name,'Nuevo');assert.equal(updated.rows.length,3)
 assert.equal((await publicProfile(db,account.credential)).summary,null)
 const recovered=await get('state',{credential:account.credential});assert.equal(recovered.summary.played,3)
})
test('edición obsoleta no sobreescribe preferencias actuales y aun conserva nuevas partidas',async t=>{
 const {create,get}=setup(t),account=await create('A')
 const credential=account.credential
 const edited=await get('sync',{credential,body:{profile:{name:'B',look:{character:'c20',outfit:'Gala'}},revision:0}})
 assert.equal(edited.profile.look.character,'c20');assert.equal(edited.profile.name,'B')
 const stale=await get('sync',{credential,body:{profile:{name:'Obsoleto'},revision:0,rows:[row('new')]}})
 assert.equal(stale.profile.name,'B');assert.equal(stale.profileConflict,true);assert.equal(stale.rows.length,1)
})
test('valida entradas, tamaños, CORS único Pages y acceso por credenciales en Node preview',async t=>{
 const {create,get,request}=setup(t,{memory:true})
 await get('create',{body:{name:''}},400)
 const account=await create('A\u202e\x02',[row('x',{score:-213,total:2,correct:14,win:true,secret:'x',detail:'x'}),row('bad',{mode:'evil'}),row('x'.repeat(257))])
 assert.equal(account.profile.name,'A');assert.equal(account.rows.length,1);assert.equal(account.rows[0].score,0);assert.equal(account.rows[0].correct,2);assert.equal(account.rows[0].detail,undefined);assert.equal(account.rows[0].secret,undefined)
 const cors=await request('state',{credential:account.credential,origin:'https://geocam25.github.io'});assert.equal(cors.status,200);assert.equal(cors.headers.get('Access-Control-Allow-Origin'),'https://geocam25.github.io');assert.equal(cors.headers.get('Cache-Control'),'no-store')
 const preflight=await request('sync',{method:'OPTIONS',origin:'https://geocam25.github.io'});assert.equal(preflight.status,204);assert.match(preflight.headers.get('Access-Control-Allow-Headers'),/Authorization/)
 const wrong=await request('state',{credential:account.credential,origin:'https://other.example'});assert.equal(wrong.status,403);assert.equal(wrong.headers.get('Access-Control-Allow-Origin'),null)
 await get('sync',{body:{rows:Array.from({length:2001},(_,i)=>row('id-'+i))},credential:account.credential},400)
 await get('sync',{body:{rows:[]},credential:account.credential,headers:{'Content-Type':'text/plain'}},400)
})
test('retención acotada, registros más recientes primero, totales estables sin duplicados',()=>{
 const entries=Array.from({length:2400},(_,i)=>row('id-'+i,{date:1799999990000+i})),first=mergeProfileRows(entries.slice(0,1800),entries.slice(1800),1800000000000)
 assert.equal(first.length,2000);assert.equal(first[0].id,'id-2399');assert.equal(first.at(-1).id,'id-400');assert.equal(profileSummary(first).played,2000)
 const again=mergeProfileRows(first,entries,1800000000000);assert.deepEqual(again,first)
})

test('no se crea esquema D1 durante requests; falta de migración devuelve 503',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());const db={prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}}};
 const request=new Request('https://game.local/api/profile/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'A'})});
 const response=await profileAPI(request,db);assert.equal(response.status,503);assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'game_profiles'").get().n,0);
 const local=createSQLiteProfileDB(sql);const localResponse=await profileAPI(new Request('https://game.local/api/profile/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'A'})}),local);assert.equal(localResponse.status,201);
})

test('límite de sincronización no permite bloquear otra cuenta con su ID público',async t=>{
 const {create,request}=setup(t,{memory:true}),account=await create('A'),fake=account.credential.slice(0,-1)+(account.credential.at(-1)==='a'?'b':'a');
 for(let i=0;i<185;i++)assert.equal((await request('state',{credential:fake})).status,401);
 assert.equal((await request('state',{credential:account.credential})).status,200);
 for(let i=0;i<179;i++)assert.equal((await request('state',{credential:account.credential})).status,200);
 assert.equal((await request('state',{credential:account.credential})).status,429);
})
