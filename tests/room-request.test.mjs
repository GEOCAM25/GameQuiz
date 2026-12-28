import {test} from 'node:test'
import assert from 'node:assert/strict'
import {roomRequest} from '../arcade/room-request.mjs'
import {readFileSync} from 'node:fs'

test('crear Bachillerato se comunica directamente con el servidor sin comprobación previa',async()=>{
 const calls=[]
 const options={fetcher:async (path,init)=>{
  calls.push(path)
  assert.equal(init.method,'POST')
  assert.equal(init.cache,'no-store')
  assert.equal(JSON.parse(init.body).settings.mode,'bachillerato')
  assert.ok(init.signal)
  return Response.json({token:'test',state:{code:'ABCDE'}},{status:201})
 }}
 const r=await roomRequest('create',{settings:{mode:'bachillerato'}},null,options)
 assert.equal(r.state.code,'ABCDE')
 assert.deepEqual(calls,['api/create'])
 assert.doesNotMatch(readFileSync('arcade/app.mjs','utf8'),/hasServer\(|AbortSignal\.timeout\(/)
})

test('no hace falta AbortSignal.timeout: funciona con AbortController',async()=>{
 const original=AbortSignal.timeout
 try{
  AbortSignal.timeout=undefined
  const r=await roomRequest('state',null,'abc',{fetcher:async(url,init)=>{
    assert.equal(init.headers.Authorization,'Bearer abc')
    return Response.json({state:{phase:'bach-ready'}})
  }})
  assert.equal(r.state.phase,'bach-ready')
 }finally{AbortSignal.timeout=original}
})
test('errores de servidor, tiempo de espera y resultados incompletos se muestran sin duplicar la creación',async()=>{
 let calls=0
 const options={fetcher:async()=>{calls++;return Response.json({error:'Servidor temporalmente ocupado.'},{status:503})}}
 await assert.rejects(roomRequest('create',{},null,options),e=>e.status===503&&e.message==='Servidor temporalmente ocupado.')
 assert.equal(calls,1)
 await assert.rejects(roomRequest('create',{},null,{timeoutMs:5,fetcher:(_,init)=>new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>reject(new Error('aborted'))))}),/demoró/)
 await assert.rejects(roomRequest('create',{},null,{fetcher:async()=>Response.json({ok:true})}),/no se confirmó/)
})

test('GitHub Pages usa el servicio de salas para todo el ciclo y conserva el código y la sesión',async()=>{
 const location=new URL('https://geocam25.github.io/GameQuiz/?juego=ludo')
 for(const path of ['create','join','state?since=2','action','race']){
   const token=['create','join'].includes(path)?null:'test-session'
   const data=path.startsWith('state')?null:{code:'ABCDE'}
   await roomRequest(path,data,token,{location,fetcher:async(url,init)=>{
     assert.equal(url,'https://gamequiz-copa-relampago-rs25.drysong32.chatgpt.site/api/'+path)
     assert.equal(init.credentials,'omit')
     assert.equal(init.headers.Authorization,token?'Bearer '+token:undefined)
     assert.equal(init.method,data?'POST':'GET')
     return Response.json({token:'test-session',state:{code:'ABCDE'}})
   }})
 }
})

test('una invitación explícita tiene prioridad visible sin descartar la sesión anterior',async()=>{
 const {roomInviteChoice}=await import('../arcade/room-request.mjs')
 const saved={token:'saved',code:'ABCDE'}
 assert.equal(roomInviteChoice(saved,'ZX123'),'choose')
 assert.equal(roomInviteChoice(saved,'abcde'),'restore')
 assert.equal(roomInviteChoice(saved,''),'restore')
 assert.equal(roomInviteChoice(saved,'ZX123',false),'offline')
 assert.equal(roomInviteChoice(null,'ZX123'),'join')
 assert.equal(roomInviteChoice(null,''),'home')
 assert.equal(roomInviteChoice(saved,'bad'),'restore')
 assert.deepEqual(saved,{token:'saved',code:'ABCDE'})
})
