import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createSQLiteProfileDB,profileAPI} from '../hosting/profiles.mjs'
import {raffleBackupAPI} from '../hosting/raffle-backup.mjs'
import {startRaffleCloudSync,raffleAccountId} from '../arcade/raffle-cloud.mjs'
import {RAFFLE_STORAGE_KEY,emptyRaffleDraft} from '../arcade/raffle-tool.mjs'
const origin='https://gamequiz.test'
const request=(path,data,token)=>new Request(origin+path,{method:data===undefined?'GET':'POST',headers:{...(data!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})})
test('backup API authenticates owner, protects lists, uses CAS, never caches',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());const db=createSQLiteProfileDB(sql)
 const create=async name=>(await (await profileAPI(request('/api/profile/create',{name},null),db)).json()).credential
 const A=await create('Pruebas A'),B=await create('Pruebas B'),get=token=>raffleBackupAPI(request('/api/raffle-backup',undefined,token),db),put=(token,baseRevision,names)=>raffleBackupAPI(request('/api/raffle-backup',{baseRevision,draft:{...emptyRaffleDraft(),names,updatedAt:100}},token),db)
 assert.equal((await get(null)).status,401);assert.deepEqual(await (await get(A)).json(),{revision:0,draft:null})
 const saved=await put(A,0,'Primera lista');assert.equal(saved.status,200);assert.match(saved.headers.get('Cache-Control'),/no-store/);assert.equal((await saved.json()).revision,1)
 assert.deepEqual(await (await get(B)).json(),{revision:0,draft:null});assert.equal((await put(B,0,'Lista B')).status,200)
 const conflict=await put(A,0,'No sobrescribir');assert.equal(conflict.status,409);assert.equal((await conflict.json()).draft.names,'Primera lista')
 const race=await Promise.all([put(A,1,'Cambio A'),put(A,1,'Cambio B')]);assert.deepEqual(race.map(r=>r.status).sort(),[200,409])
 assert.equal((await (await get(B)).json()).draft.names,'Lista B')
})
function testStore(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
test('guest draft migrates on signup only; login/account switching restores isolated lists and conflict is explicit',async t=>{
 const storage=testStore(),events=new EventTarget();let token='',remote=new Map();
 const A='gq1.aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.'+'a'.repeat(64),B='gqs1.bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.'+'b'.repeat(64)
 const key=c=>raffleAccountId(c)
 const api=async(path,data,credential)=>{assert.equal(path,'raffle-backup');const id=key(credential),old=remote.get(id)||{revision:0,draft:null};if(data===undefined)return structuredClone(old);if(data.baseRevision!==old.revision)throw Object.assign(Error('conflict'),{code:'RAFFLE_CONFLICT',data:old});const next={revision:old.revision+1,draft:data.draft};remote.set(id,next);return structuredClone(next)}
 const s=startRaffleCloudSync({credential:()=>token,request:api,storage,events,delay:999999});t.after(()=>s.destroy())
 const write=names=>{storage.setItem(RAFFLE_STORAGE_KEY,JSON.stringify({...emptyRaffleDraft(),names,updatedAt:Date.now()}));s.updated()}
 const current=()=>JSON.parse(storage.getItem(RAFFLE_STORAGE_KEY)).names
 write('Invitados');token=A;s.assign('create');await s.sync();assert.equal(remote.get(key(A)).draft.names,'Invitados')
 token=B;s.assign('login');assert.equal(current(),'');remote.set(key(B),{revision:1,draft:{...emptyRaffleDraft(),names:'Familia B',updatedAt:10}});await s.sync();assert.equal(current(),'Familia B')
 write('Cambio B');remote.set(key(B),{revision:2,draft:{...emptyRaffleDraft(),names:'Otra versión',updatedAt:12}});await s.sync();assert.equal(s.status,'conflict');assert.equal(current(),'Cambio B');s.resolve('local');await s.sync();assert.equal(remote.get(key(B)).draft.names,'Cambio B')
 token=A;s.assign('recover');assert.equal(current(),'Invitados');token='';s.assign('logout');assert.equal(current(),'Invitados')
})
