import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {roomAPI} from '../hosting/rooms.mjs'
import {profileAPI} from '../hosting/profiles.mjs'
import {createGameServer} from '../server.mjs'

function sqlite() {
  const sql=new DatabaseSync(':memory:')
  sql.exec(readFileSync('drizzle/0000_game_rooms.sql','utf8'));sql.exec(readFileSync('drizzle/0001_game_profiles.sql','utf8'));sql.exec(readFileSync('drizzle/0002_profile_names.sql','utf8'))
  return {prepare(query){
    const stmt=sql.prepare(query)
    return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}
  }}
}
let fixture=0
function setup(){
 const client='192.0.2.'+(++fixture)
 const db=sqlite()
 let now=Date.now()
 const api=async(path,data,token,expected)=>{
  const req=new Request('https://game.local/api/'+path,{
    method:data?'POST':'GET',headers:{'CF-Connecting-IP':client,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:data?JSON.stringify(data):undefined
  })
  const res=await roomAPI(req,db,async c=>c==='learn'?[]:JSON.parse(readFileSync('data/'+c+'.json')).questions,()=>now)
  const result=await res.json()
  assert.equal(res.status,expected??(path==='create'?201:200),result.error||path)
  return result
 }
 return {api,wait:ms=>now+=ms}
}
test('sala en la nube: 30 participantes, cierre de cupos e inicio concurrente',async()=>{
 const {api}=setup()
 const host=await api('create',{name:'Anfitrión'})
 const code=host.state.code
 const guests=await Promise.all(Array.from({length:29},(_,i)=>api('join',{name:'Jugador '+i,code})))
 await api('join',{name:'Extra',code},null,400)
 const group=(await api('state',null,host.token)).state
 assert.equal(new Set(group.players.map(p=>p.look.character)).size,30)
 await Promise.all(guests.map(p=>api('action',{type:'ready',ready:true},p.token)))
 const start=await api('action',{type:'start'},host.token)
 assert.equal(start.state.phase,'countdown')
 assert.equal(start.state.players.length,30)
})
test('dos teléfonos terminan una partida completa de trivia, salen y vuelven a la sala',async()=>{
 const {api,wait}=setup()
 const host=await api('create',{name:'Luz',settings:{mode:'trivia',category:'chile',count:6}})
 const {code}=host.state
 const guest=await api('join',{name:'Río',code})
 const send=(token,type,data={})=>api('action',{type,...data},token)
 await api('action',{type:'start'},guest.token,403)
 await api('action',{type:'start'},host.token,400)
 await send(guest.token,'ready',{ready:true})
 await send(host.token,'start')
 for(let i=0;i<6;i++){
   wait(3100)
   const {state}=await api('state',null,guest.token)
   assert.equal(state.phase,'playing');assert.equal(state.index,i)
   assert.equal(state.question.answer,undefined)
   const shot={roundId:state.question.id,value:1}
   await Promise.all([send(host.token,'answer',shot),send(guest.token,'answer',shot)])
   const latest=(await api('state',null,host.token)).state
   assert.equal(latest.phase,'reveal')
   assert.equal(latest.history.length,i+1)
   assert.equal(latest.players[0].score,latest.players[1].score)
   assert.equal((await api('state?since='+latest.version,null,host.token)).state,undefined)
   await send(host.token,'next')
 }
 assert.equal((await api('state',null,guest.token)).state.phase,'results')
 await send(host.token,'replay')
 const lobby=(await api('state',null,guest.token)).state
 assert.equal(lobby.history.length,0)
 assert.equal(lobby.players[0].score,0)
 await send(host.token,'leave')
 const after=(await api('state',null,guest.token)).state
 assert.equal(after.hostId,after.me)
 await send(guest.token,'leave')
 await api('state',null,guest.token,401)
})
test('privacidad de stickers, desconexión del anfitrión y caducidad',async()=>{
 const {api,wait}=setup()
 const a=await api('create',{name:'A'}),code=a.state.code
 const b=await api('join',{name:'B',code}),c=await api('join',{name:'C',code})
 await api('action',{type:'sticker',target:b.state.me,emoji:'👏'},a.token)
 assert.equal((await api('state',null,c.token)).state.messages.length,0)
 assert.equal((await api('state',null,b.token)).state.messages.length,1)
 wait(33000)
 assert.equal((await api('state',null,b.token)).state.hostId,b.state.me)
 wait(91*60000)
 await api('state',null,a.token,401)
})
test('servidor original Node · salas y carga de recursos del juego',async t=>{
 const game=createGameServer()
 await new Promise(done=>game.server.listen(0,'127.0.0.1',done))
 t.after(()=>game.close())
 const base='http://127.0.0.1:'+game.server.address().port+'/'
 const post=async(path,body,token)=> (await fetch(base+'api/'+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)})).json()
 const h=await post('create',{name:'Prueba'})
 const guest=await post('join',{name:'Invitado',code:h.state.code})
 assert.equal(guest.state.players.length,2)
 await post('action',{type:'ready',ready:true},guest.token)
 assert.equal((await post('action',{type:'start'},h.token)).state.phase,'countdown')
 for(const path of ['','arcade/media/copa.webp','data/trivia.json','arcade/media/Nunito700Bold.woff']){
  const res=await fetch(base+path);assert.equal(res.status,200)
  assert.ok((await res.arrayBuffer()).byteLength>500)
 }
})
test('la versión empaquetada entrega los recursos del juego y crea salas',async()=>{
 const {default:worker}=await import('../dist/server/index.js')
 const DB=sqlite()
 // The production worker forwards audio to the static Assets binding.
 const ASSETS={async fetch(request){const path=new URL(request.url).pathname;
  if(!['/audio/pulse.mp3','/audio/franco-pulso.mp3','/audio/franco-fiesta.mp3','/audio/franco-publico.mp3'].includes(path))return new Response(null,{status:404});
  return new Response(readFileSync('dist/client'+path),{headers:{'Content-Type':'audio/mpeg'}});
 }};
 const load=(path,args)=>worker.fetch(new Request('https://game.local/'+path,args),{DB,ASSETS})
 const cache=JSON.parse(readFileSync('sw.js','utf8').match(/const ASSETS=(.*);/)[1])
 for(const name of cache){
   const response=await load(name)
   assert.equal(response.status,200,name)
   assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(name==='./'?'index.html':name))
 }
 const response=await load('api/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Prueba'})})
 assert.equal(response.status,201)
 assert.ok((await response.json()).poll)
})

import {pilot,tracks,runner,step,raceSpawn,raceQuota} from '../arcade/race.mjs'
test('Salto Turbo · salida sincronizada y torneo de 30→23→14→7→4→1',async()=>{
 const {api,wait}=setup()
 const host=await api('create',{name:'Luz',settings:{mode:'race'}})
 const code=host.state.code
 const guests=await Promise.all(Array.from({length:29},(_,i)=>api('join',{name:'Jugador '+i,code})))
 await Promise.all(guests.map(p=>api('action',{type:'ready',ready:true},p.token)))
 const group=[host,...guests],players=new Map(group.map(u=>[u.state.me,u]))
 let start=await api('action',{type:'start'},host.token)
 for(const [index,level] of tracks.entries()){
   const pre=start.state,roundId=pre.question.id,active=pre.race.active,quota=raceQuota(active.length,index)
   assert.equal(pre.phase,'countdown');assert.equal(pre.race.quota,quota)
   assert.equal(pre.startedAt-pre.serverNow,3000)
   await api('race',{roundId,keys:'1'},players.get(active[0]).token,400)
   wait(3100)
   const {state}=await api('state',null,host.token)
   assert.equal(state.phase,'playing')
   const controls=new Map(active.map(id=>{
      let keys='',p=raceSpawn(active,id)
      while(!p.finish&&p.f<2250){const k=pilot(p,level,0);step(p,level,k);keys+=k}
      assert.ok(p.finish,level.name);return [id,keys]
   }))
   wait(1500)
   const runs=await Promise.all(active.map(id=>api('race',{roundId,keys:controls.get(id).slice(0,45)},players.get(id).token)))
   assert.equal(runs.at(-1).runners.length,active.length)
   assert.ok(runs.at(-1).runners.every(o=>o.z>0))
   wait(Math.ceil(Math.max(...[...controls.values()].map(k=>k.length))*1000/30)-1500)
   const qualifying=active.slice(0,quota)
   await Promise.all(qualifying.map(id=>api('action',{type:'race',roundId,keys:controls.get(id)},players.get(id).token)))
   const progress=(await api('state',null,host.token)).state
   assert.equal(progress.phase,'reveal')
   assert.equal(progress.race.finished.length,quota)
   if(quota<active.length){
     const id=active.at(-1),spectator=players.get(id)
     const eliminated=(await api('state',null,spectator.token)).state
     assert.equal(eliminated.race.status,'eliminated');assert.equal(eliminated.myAnswer.points,0)
     await api('action',{type:'race',roundId,keys:controls.get(id)},spectator.token,400)
     const view=await api('race',{roundId,spectate:true},spectator.token)
     assert.equal(view.runners.length,active.length)
   }
   start=await api('action',{type:'next'},host.token)
 }
 const results=(await api('state',null,host.token)).state
 assert.equal(results.phase,'results');assert.ok(results.race.champion)
 assert.equal(results.players.filter(p=>p.correct===5).length,1)
})
test('Karaoke · un invitado pide una canción del ZIP y el anfitrión inicia su turno',async()=>{
 const {api}=setup()
 const h=await api('create',{name:'Sol',settings:{mode:'karaoke'}})
 const g=await api('join',{name:'Luna',code:h.state.code})
 await api('action',{type:'ready',ready:true},g.token)
 await api('action',{type:'start'},h.token)
 const song={type:'karaoke',kind:'add',video:'club:0',title:'La mesa está puesta'}
 await api('action',song,g.token)
 await api('action',{...song,kind:'sing'},g.token,400)
 const {state}=await api('action',{type:'karaoke',kind:'next'},h.token)
 assert.equal(state.karaoke.now.singer,'Luna')
 assert.equal(state.karaoke.now.video,'club:0')
})

import {circuits,drive,autoDrive,driver} from '../arcade/motor.mjs'
test('Costa Nitro · 30 clientes envían posiciones y finalizan los 5 circuitos',async()=>{
 const {api,wait}=setup()
 const host=await api('create',{name:'Luz',settings:{mode:'motor'}})
 const code=host.state.code
 const guests=await Promise.all(Array.from({length:29},(_,i)=>api('join',{name:'Jugador '+i,code})))
 await Promise.all(guests.map(p=>api('action',{type:'ready',ready:true},p.token)))
 const group=[host,...guests]
 await api('action',{type:'start'},host.token)
 for(const level of circuits){
   wait(6100)
   const {state}=await api('state',null,host.token)
   const roundId=state.question.id
   let keys='',p=driver()
   while(!p.finish&&p.f<2250){
     const k=autoDrive(p,level,0)
     drive(p,level,k);keys+=k
   }
   wait(1500)
   const runs=await Promise.all(group.map(u=>api('race',{roundId,keys:keys.slice(0,45)},u.token)))
   assert.equal(runs.at(-1).runners.length,30)
   assert.ok(runs.at(-1).runners.every(o=>o.z>0))
   wait(Math.ceil(keys.length*1000/30)-1500)
   await Promise.all(group.map(u=>api('action',{type:'race',roundId,keys},u.token)))
   const progress=(await api('state',null,host.token)).state
   assert.equal(progress.phase,'reveal')
   assert.equal(progress.answeredIds.length,30)
   await api('action',{type:'next'},host.token)
 }
 const results=(await api('state',null,host.token)).state
 assert.equal(results.phase,'results')
 assert.ok(results.players.every(p=>p.correct===circuits.length&&p.score>0))
})
test('Ludo · las acciones se reflejan en otra pantalla y el reloj avanza sin el jugador',async()=>{
 const {api,wait}=setup()
 const a=await api('create',{name:'Rojo',settings:{mode:'ludo'}})
 const code=a.state.code
 const b=await api('join',{name:'Sol',code})
 await api('action',{type:'ready',ready:true},b.token)
 const {state}=await api('action',{type:'start'},a.token)
 const cmd={type:'ludo',kind:'roll',roundId:state.ludo.roundId,seq:state.ludo.seq}
 await api('action',cmd,b.token,400)
 const {state:roll}=await api('action',cmd,a.token)
 assert.ok(roll.ludo.die>0||roll.ludo.last>0)
 assert.deepEqual((await api('state',null,b.token)).state.ludo,roll.ludo)
 await api('action',cmd,a.token,400)
 wait(25100)
 const after=(await api('state',null,b.token)).state
 assert.ok(after.ludo.seq>roll.ludo.seq)
 assert.deepEqual((await api('state',null,a.token)).state.ludo,after.ludo)
})
test('Costa Nitro · dos garajes en la sala y vehículos fijos al arrancar',async()=>{
 const {api}=setup()
 const host=await api('create',{name:'Paz',vehicle:'buggy',settings:{mode:'motor'}})
 const b=await api('join',{name:'Luz',code:host.state.code,vehicle:'truck'})
 assert.equal(b.state.players[1].vehicle,'truck')
 await api('action',{type:'vehicle',vehicle:'formula'},b.token)
 await api('action',{type:'ready',ready:true},b.token)
 const {state}=await api('action',{type:'start'},host.token)
 assert.deepEqual(state.players.map(p=>p.vehicle),['buggy','formula'])
 await api('action',{type:'vehicle',vehicle:'truck'},b.token,400)
})

import {MODES} from '../arcade/catalog.mjs'
import {roomRequest,gameSite} from '../arcade/room-request.mjs'
test('GitHub Pages y el servidor publicado comparten salas en todos los modos de grupo',async()=>{
 const {default:worker}=await import('../dist/server/index.js')
 const DB=sqlite()
 const location=new URL('https://geocam25.github.io/GameQuiz/')
 const handle=(url,init)=>worker.fetch(new Request(url,init),{DB})
 const req=(path,body,token)=>roomRequest(path,body,token,{location,fetcher:async(url,init)=>{
   const headers={Origin:location.origin,'CF-Connecting-IP':'192.0.2.190'}
   const pre=await handle(url,{method:'OPTIONS',headers:{...headers,'Access-Control-Request-Method':init.method,'Access-Control-Request-Headers':Object.keys(init.headers).join(', ')}})
   assert.equal(pre.status,204)
   assert.equal(pre.headers.get('Access-Control-Allow-Origin'),location.origin)
   assert.match(pre.headers.get('Access-Control-Allow-Methods'),new RegExp(init.method))
   for(const key of Object.keys(init.headers))assert.ok(pre.headers.get('Access-Control-Allow-Headers').includes(key))
   const res=await handle(url,{...init,headers:{...init.headers,...headers}})
   assert.equal(res.headers.get('Access-Control-Allow-Origin'),location.origin)
   return res
 }})
 for(const {id:mode} of MODES.filter(m=>!m.soloOnly)){
   const a=await req('create',{name:'Anfitrión',settings:{mode}})
   const code=a.state.code
   assert.equal(a.state.settings.mode,mode)
   const b=await req('join',{name:'Invitado',code})
   await req('action',{type:'ready',ready:true},b.token)
   const view=await req('state?since=0',null,a.token)
   assert.equal(view.state.players.length,2)
   assert.equal(view.state.players[1].ready,true)
   if(mode==='impostor'){
     const c=await req('join',{name:'Tercero',code})
     await req('action',{type:'ready',ready:true},c.token)
   }
   const started=await req('action',{type:'start'},a.token)
   assert.notEqual(started.state.phase,'lobby')
   const guest=await req('state',null,b.token)
   assert.equal(guest.state.phase,started.state.phase)
 }
 await assert.rejects(req('state',null,'invalid'),e=>e.status===401)
 const denied=await handle(gameSite+'/api/create',{method:'POST',headers:{Origin:'https://example.org','Content-Type':'application/json'},body:'{}'})
 assert.equal(denied.status,403)
 assert.equal(denied.headers.get('Access-Control-Allow-Origin'),null)
})
test('Pool online: anfitrión e invitado reciben la misma simulación y turno, incluso tras recargar',async()=>{
 const {api,wait}=setup(),a=await api('create',{name:'Jugador A',settings:{mode:'pool',poolVariant:'quick'}});
 const b=await api('join',{name:'Jugador B',code:a.state.code});
 await api('join',{name:'Tercero',code:a.state.code},null,400);
 await api('action',{type:'ready',ready:true},b.token);
 const r=(await api('action',{type:'start'},a.token)).state;
 assert.equal(r.phase,'pool');assert.equal(r.pool.variant,'quick');
 await api('action',{type:'pool',kind:'shoot',seq:r.pool.seq,angle:0,power:.95},b.token,400);
 const shot=(await api('action',{type:'pool',kind:'shoot',seq:r.pool.seq,angle:0,power:.95},a.token)).state.pool;
 const guest=(await api('state',null,b.token)).state.pool;
 assert.deepEqual(shot.shot,guest.shot);assert.deepEqual(shot.balls,guest.balls);
 wait(shot.readyAt-shot.shot.at+20);
 const next=(await api('state',null,b.token)).state.pool;
 assert.equal(next.shot,null);assert.ok(next.seq>shot.seq);
 assert.deepEqual(next,(await api('state',null,a.token)).state.pool);
 await api('action',{type:'leave'},b.token);
 assert.equal((await api('state',null,a.token)).state.phase,'results');
})
test('Bowling online: 30 pistas independientes, se guarda la tirada al recargar',async()=>{
 const {api,wait}=setup(),a=await api('create',{name:'Jugador A',settings:{mode:'bowling',bowlingVariant:'quick'}});
 const users=[a,...await Promise.all(Array.from({length:29},(_,i)=>api('join',{name:'B'+i,code:a.state.code})))]
 await Promise.all(users.slice(1).map(p=>api('action',{type:'ready',ready:true},p.token)));
 await api('action',{type:'start'},a.token);
 const shot={type:'bowling',seq:0,x:8,angle:0,power:.85,spin:0};
 const shots=await Promise.all(users.map(p=>api('action',shot,p.token)));
 assert.ok(shots.every(r=>r.state.bowling.lane.shot.knocked===10));
 assert.equal((await api('state',null,a.token)).state.bowling.board.length,30)
 assert.ok((await api('state',null,users[2].token)).state.bowling.lane.shot.frames.length>5);
 wait(5000);
 const s=(await api('state',null,a.token)).state;
 assert.equal(s.bowling.lane.index,1);assert.deepEqual(s.bowling.lane.frames[0],[10]);
})

test('sala trivia: cambio de categoría atómico, pausa de invitado, cuenta atrás y regreso',async()=>{
 const {api,wait}=setup()
 const host=await api('create',{name:'Ricardo',settings:{mode:'trivia',category:'onepiece',time:15,count:6}})
 const guest=await api('join',{name:'Amigo',code:host.state.code})
 const send=(player,type,extra={})=>api('action',{type,...extra},player.token)
 await send(guest,'ready',{ready:true})
 const changed=await send(host,'start',{settings:{mode:'trivia',category:'animales',time:15,count:6}})
 assert.equal(changed.state.settings.category,'animales')
 wait(3500)
 const before=(await api('state',null,guest.token)).state
 await send(guest,'pause')
 const paused=(await api('state',null,host.token)).state
 assert.equal(paused.pause.name,'Amigo')
 await api('action',{type:'answer',value:0,roundId:before.question.id},host.token,400)
 wait(20000)
 await send(guest,'resume')
 const counting=(await api('state',null,host.token)).state
 assert.ok(counting.pause.resumeAt>counting.serverNow)
 wait(3000)
 const played=(await api('state',null,host.token)).state
 assert.equal(played.pause,null);assert.equal(played.question.id,before.question.id)
 assert.equal(played.deadline,before.deadline+23000)
 await send(host,'answer',{value:0,roundId:before.question.id})
 await send(guest,'answer',{value:0,roundId:before.question.id})
 assert.equal((await api('state',null,host.token)).state.phase,'reveal')
})

test('perfil persistente en salas D1: identidad verificada, avatar fijo, resumen y privacidad',async()=>{
 const db=sqlite(),ip='192.0.2.251'
 const request=async(path,data,token)=>{const req=new Request('https://game.local/api/'+path,{method:data?'POST':'GET',headers:{'CF-Connecting-IP':ip,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});const response=path.startsWith('profile/')?await profileAPI(req,db):await roomAPI(req,db,async()=>[]);return {status:response.status,data:await response.json()}}
 const look={character:'c11',color:'#72dbb5',outfit:'Gala',accessory:'crown'}
 const a=(await request('profile/create',{name:'Alicia',look,rows:[{id:'t1',mode:'trivia',completed:true,score:860,win:true,total:1,correct:1,accuracy:true}]})).data
 const b=(await request('profile/create',{name:'Bruno',look,shareProgress:false})).data
 const reserved=await request('create',{name:'  ALÍCÍA  '});assert.equal(reserved.status,409);assert.equal(reserved.data.code,'NAME_TAKEN')
 assert.equal((await request('create',{name:'Anónimo',profileCredential:'bad'})).status,401)
 
 const host=(await request('create',{name:'Nombre falso',look:{character:'c0'},profileCredential:a.credential,settings:{mode:'trivia'}})).data
 assert.equal(host.state.players[0].name,'Alicia');assert.equal(host.state.players[0].look.character,'c11');assert.equal(host.state.players[0].profileSummary.wins,1)
 const guest=(await request('join',{code:host.state.code,name:'Otro nombre',profileCredential:b.credential})).data
 assert.equal(guest.state.players[1].name,'Bruno');assert.equal(guest.state.players[1].look.character,'c11');assert.equal(guest.state.players[1].profileSummary,null)
 assert.ok(!JSON.stringify(guest.state).includes(a.credential));assert.ok(!JSON.stringify(guest.state).includes(b.credential))
 const impersonator=await request('join',{code:host.state.code,name:'BRÜNO'});assert.equal(impersonator.status,409);assert.equal(impersonator.data.code,'NAME_TAKEN')
 assert.equal((await request('join',{code:host.state.code,name:'Falso',profileCredential:null})).status,401)
 
 const forged=await request('join',{code:host.state.code,name:'Falso',verifiedProfile:{name:'Falsificado',id:'x',summary:{wins:999}}})
 assert.equal(forged.data.state.players[2].name,'Falso');assert.equal(forged.data.state.players[2].profileId,undefined)
 await request('profile/sync',{rows:[],profile:{name:'Alicia',look,shareProgress:false},revision:a.revision},a.credential)
 const hide=await request('action',{type:'profileRefresh',profileCredential:a.credential},host.token)
 assert.equal(hide.status,200);assert.equal(hide.data.state.players[0].profileSummary,null)
 assert.equal((await request('action',{type:'profileRefresh',profileCredential:b.credential},host.token)).status,403)
})

test('fútbol D1: 12 jugadores, 5 vs 5, suplente y observador, controles y relevo sincronizados',async()=>{
 const {api,wait}=setup();
 const host=await api('create',{name:'Capitán',settings:{mode:'football',footballSize:0,footballTime:90}});const code=host.state.code;
 const guests=await Promise.all(Array.from({length:11},(_,i)=>api('join',{name:'Futbolista '+i,code})));
 await api('action',{type:'footballRole',role:'watch'},guests[10].token);
 await Promise.all(guests.map(p=>api('action',{type:'ready',ready:true},p.token)));
 const kickoff=await api('action',{type:'start'},host.token);const f=kickoff.state.football;
 assert.equal(f.size,5);assert.equal(f.seats.length,10);assert.equal(f.reserves.length,1);assert.equal(f.observers.length,1);
 assert.equal((await api('state',null,guests[10].token)).state.football.role,'watch');
 const reserve=f.reserves[0].id;const reserveGuest=guests.find(p=>p.state.me===reserve);
 assert(reserveGuest);assert.equal((await api('state',null,reserveGuest.token)).state.football.role,'reserve');
 wait(3100);
 const a=await api('state',null,host.token);assert.equal(a.state.football.phase,'playing');
 const mine=a.state.football.seats.find(s=>s.id===host.state.me);
 await api('action',{type:'football',matchId:a.state.football.matchId,inputSeq:1,dx:0,dz:-1,sprint:true},host.token);
 wait(400);const observer=await api('state',null,guests[10].token);
 assert(observer.state.football.seats.find(s=>s.id===host.state.me).z<mine.z);
 await api('action',{type:'football',matchId:a.state.football.matchId,inputSeq:1,dx:1,dz:1},guests[10].token,400);
 await api('action',{type:'leave'},host.token);
 const promoted=await api('state',null,reserveGuest.token);assert.equal(promoted.state.football.role,'player');assert.equal(promoted.state.football.seats.length,10);
 const late=await api('join',{name:'Grada nueva',code});assert.equal(late.state.football.role,'watch');
});

test('Teclado Ciego · salas reales por rondas y revancha contrarreloj',async()=>{
 const {api,wait}=setup()
 const a=await api('create',{name:'Tecla',settings:{mode:'blind',blindVariant:'rounds'}})
 const b=await api('join',{name:'Ciego',code:a.state.code})
 const send=(x,data)=>api('action',data,x.token)
 await send(b,{type:'ready',ready:true});await send(a,{type:'start'});wait(3100)
 for (let i=0;i<5;i++){
   const {state}=await api('state',null,a.token),q=state.blind.question
   const correct={type:'blind',roundId:q.id,value:q.prompt}
   if(i===0){const wrong=await send(a,{...correct,value:'zz'});assert.equal(wrong.state.blind.mistakes,1);wait(350)}
   const {state:done}=await send(a,correct);assert.equal(done.blind.wait,true)
   wait(400);await send(b,correct);wait(1000)
 }
 assert.equal((await api('state',null,a.token)).state.phase,'results')
 await send(a,{type:'replay'});await send(a,{type:'settings',settings:{mode:'blind',blindVariant:'race'}})
 await send(b,{type:'ready',ready:true});await send(a,{type:'start'});wait(3100)
 for(let i=0;i<5;i++){const q=(await api('state',null,a.token)).state.blind.question;await send(a,{type:'blind',roundId:q.id,value:q.prompt});wait(350)}
 assert.equal((await api('state',null,a.token)).state.blind.board[0].finish,1)
 for(let i=0;i<5;i++){const q=(await api('state',null,b.token)).state.blind.question;await send(b,{type:'blind',roundId:q.id,value:q.prompt});wait(350)}
 const end=(await api('state',null,b.token)).state;assert.equal(end.phase,'results');assert.deepEqual(end.blind.board.map(x=>x.finish),[1,2])
})

test('Galería en el servidor de salas · el anfitrión también dibuja, notas anónimas y revancha',async()=>{
 const {api}=setup()
 const h=await api('create',{name:'Sol',settings:{mode:'galeria'}})
 const b=await api('join',{name:'Luz',code:h.state.code})
 await api('action',{type:'ready',ready:true},b.token)
 const start=await api('action',{type:'start'},h.token)
 const art=(actor,kind,data)=>api('action',{type:'art',kind,...data,roundId:start.state.gallery.roundId},actor.token)
 await art(h,'pick',{model:2})
 await art(b,'draw',{lines:['221234']})
 const view=await api('state',null,h.token)
 assert.equal(view.state.gallery.sent,1)
 assert.ok(!JSON.stringify(view.state).includes('"221234"'))
 const v=await art(h,'draw',{lines:['01ffff']})
 const g=v.state.gallery
 assert.equal(g.art.length,2)
 assert.equal(g.art[g.own][0],'01ffff')
 const wait=await art(h,'vote',{notes:g.own?[5,0]:[0,5]})
 assert.equal(wait.state.gallery.rank.length,0)
 const end=await art(b,'vote',{notes:g.own?[0,3]:[3,0]})
 assert.equal(end.state.phase,'results')
 assert.equal(end.state.gallery.rank[0].name,'Luz')
 assert.equal(end.state.gallery.rank[0].mean,5)
 const replay=await api('action',{type:'replay'},h.token)
 assert.equal(replay.state.gallery,null)
})

test('salas exprés D1: ocho juegos con dos clientes, cuenta regresiva, controles, privacidad y revancha',async()=>{
 const {RUSH_IDS}=await import('../arcade/rush-meta.mjs')
 for(const mode of RUSH_IDS){
  const {api,wait}=setup()
  const host=await api('create',{name:'Express A',settings:{mode}}),guest=await api('join',{name:'Express B',code:host.state.code})
  await api('action',{type:'ready',ready:true},guest.token)
  const start=(await api('action',{type:'start'},host.token)).state;
  assert.equal(start.phase,'rush',mode)
  const r=start.rush.roundId
  await api('action',{type:'rush',roundId:r,input:{}},guest.token,400)
  wait(3400)
  let st=(await api('state',null,guest.token)).state;
  assert.equal(st.rush.roundId,r)
  let input
  if(['bomb','crown','floor'].includes(mode))input={kind:'move',dx:1,dy:0}
  if(mode==='fruit')input={op:'slice',target:'f0'}
  if(mode==='tower')input={op:'drop',floor:st.rush.lane.floor}
  if(mode==='cross')input={kind:'move',dir:'up',seq:st.rush.players.find(p=>p.id===st.me).moveSeq}
  if(mode==='odd'){
   const board=st.rush.board,tiles=board.tiles;
   const different=tiles.findIndex(x=>tiles.filter(y=>x===y).length===1)
   input={kind:'pick',board:board.board,index:different,attempt:st.rush.my.attempt}
   assert.equal(board.answer,undefined)
  }
  if(mode==='snake-online')input={kind:'turn',dir:0,seq:st.rush.my.seq,epoch:st.rush.my.epoch,step:st.rush.match.steps}
  if(mode==='vote')input={kind:'vote',round:st.rush.vote.round,targetId:host.state.me}
  const played=(await api('action',{type:'rush',roundId:r,input},guest.token)).state;
  assert.equal(played.rush.roundId,r,mode);
  st=(await api('state',null,host.token)).state;
  if(mode==='odd')assert.ok(st.rush.ranking.find(x=>x.id===guest.state.me).score>0)
  if(mode==='vote'){assert.equal(st.rush.vote.myTarget,null);assert.equal(st.rush.vote.counts,undefined);assert.equal(played.rush.vote.myTarget,host.state.me)}
  wait(start.rush.endAt-start.rush.startAt+100)
  let done=(await api('state',null,host.token)).state
  assert.equal(done.phase,'results',mode)
  const other=(await api('state',null,guest.token)).state
  if(mode==='vote'){assert.deepEqual(done.rush.recap,other.rush.recap);assert.equal(done.rush.ranking.find(p=>p.id===guest.state.me).score,0);assert.equal(other.rush.ranking.find(p=>p.id===guest.state.me).score,10);}else assert.deepEqual(done.rush.ranking,other.rush.ranking)
  const lobby=(await api('action',{type:'replay'},host.token)).state
  assert.equal(lobby.phase,'lobby');assert.equal(lobby.rush,null)
 }
})

test('crown D1 cloud transport persists chosen arena and exact possession across concurrent polls and reconnect',async()=>{
 const {api,wait}=setup();
 const a=await api('create',{name:'Corona nube A',settings:{mode:'crown',crownMap:'moon'}});
 const b=await api('join',{name:'Corona nube B',code:a.state.code}),c=await api('join',{name:'Corona nube C',code:a.state.code});
 await Promise.all([b,c].map(p=>api('action',{type:'ready',ready:true},p.token)));
 const start=(await api('action',{type:'start',settings:{mode:'crown',crownMap:'garden'}},a.token)).state;
 assert.equal(start.rush.arenaTheme,'garden');assert.equal(start.rush.players.length,3);
 wait(4357);const r=start.rush.roundId;
 const poll=async p=>(await api('state',null,p.token)).state;
 const states=await Promise.all([a,b,c].map(poll));
 assert.ok(states.every(s=>s.rush.arenaTheme==='garden'&&s.rush.roundId===r));
 assert.ok(states.every(s=>s.rush.players.reduce((sum,p)=>sum+p.carryMs,0)===1357),states.map(s=>s.rush.players.map(p=>p.carryMs)));
 await Promise.all([a,b,c].map((p,i)=>api('action',{type:'rush',roundId:r,input:{kind:'move',dx:i===0?1:-1,dy:0,score:999999,x:9999,carryMs:99999}},p.token)));
 wait(743);const resumed=await poll(c);
 assert.ok(resumed.rush.players.every(p=>p.x>=0&&p.x<=11&&p.score<1000&&p.carryMs<=2100));
 assert.equal(resumed.rush.players.reduce((sum,p)=>sum+p.carryMs,0),2100);
 await api('action',{type:'rush',roundId:'stale',input:{kind:'special'}},c.token,400);
 wait(90000);const final=await Promise.all([a,b,c].map(poll));
 assert.ok(final.every(s=>s.phase==='results'&&s.rush.players.reduce((sum,p)=>sum+p.carryMs,0)===90000));
 assert.deepEqual(final[0].rush.ranking,final[1].rush.ranking);assert.deepEqual(final[1].rush.winners,final[2].rush.winners);
});

test('floor D1 transport locks chosen map, synchronizes shared tiles through reconnect and persists ranking',async()=>{
 const {api,wait}=setup(),a=await api('create',{name:'Piso nube A',settings:{mode:'floor',floorMap:'glacier'}});
 const b=await api('join',{name:'Piso nube B',code:a.state.code}),c=await api('join',{name:'Piso nube C',code:a.state.code});
 await api('action',{type:'settings',settings:{mode:'floor',floorMap:'lava'}},b.token,403);
 await Promise.all([b,c].map(p=>api('action',{type:'ready',ready:true},p.token)));
 const start=(await api('action',{type:'start',settings:{mode:'floor',floorMap:'galaxy'}},a.token)).state;
 assert.equal(start.rush.arenaTheme,'galaxy');assert.equal(start.rush.tiles.length,289);
 wait(3500);const round=start.rush.roundId,poll=async p=>(await api('state',null,p.token)).state;
 const snapshot=await Promise.all([a,b,c].map(poll));
 assert.ok(snapshot.every(s=>s.rush.arenaTheme==='galaxy'&&s.rush.tiles.some(x=>x>0)));
 assert.deepEqual(snapshot[0].rush.tiles,snapshot[2].rush.tiles);
 await Promise.all([a,b,c].map((p,i)=>api('action',{type:'rush',roundId:round,input:{kind:'move',dx:i===0?1:-1,dy:0}},p.token)));
 await api('action',{type:'rush',roundId:round,input:{kind:'special'}},b.token);
 await api('action',{type:'settings',settings:{mode:'floor',floorMap:'lava'}},a.token,400);
 wait(600);const after=await poll(b);assert.equal(after.rush.players.find(p=>p.id===b.state.me).jumps,1);
 assert.equal(after.rush.arenaTheme,'galaxy');
 wait(60000);const final=await Promise.all([a,b,c].map(poll));assert.ok(final.every(s=>s.phase==='results'));
 assert.deepEqual(final[0].rush.ranking,final[2].rush.ranking);assert.deepEqual(final[1].rush.winners,final[2].rush.winners);
});

test('Worker empaquetado Pinceles v2: sala real, pausa, tres artistas, votación anónima y medias correctas',async()=>{
 const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();
 const call=async(path,body,token,ip=1)=>{
  const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(220+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});
  const value=await r.json();return{status:r.status,...value}
 };
 const host=await call('create',{name:'Pincel A',settings:{mode:'galeria'}},null,1);assert.equal(host.status,201);
 const b=await call('join',{name:'Pincel B',code:host.state.code},null,2),c=await call('join',{name:'Pincel C',code:host.state.code},null,3);assert.equal(b.status,200);assert.equal(c.status,200);
 await call('action',{type:'ready',ready:true},b.token,2);await call('action',{type:'ready',ready:true},c.token,3);
 const start=await call('action',{type:'start'},host.token,1);assert.equal(start.state.gallery.rules,2);const roundId=start.state.gallery.roundId;
 if(start.state.introUntil>Date.now())await new Promise(r=>setTimeout(r,start.state.introUntil-Date.now()+60));
 const a=(kind,payload,token,ip)=>call('action',{type:'art',kind,roundId,...payload},token,ip);
 const pick=await a('pick',{model:3,seconds:90},host.token,1);assert.equal(pick.state.phase,'art-draw');assert.equal(pick.state.gallery.model,3);
 const pause=await call('action',{type:'pause'},b.token,2);assert.equal(pause.status,200);const blocked=await a('draw',{lines:['020000ffff']},host.token,1);assert.equal(blocked.status,400);
 const res=await call('action',{type:'resume'},b.token,2);assert.equal(res.status,200);await new Promise(r=>setTimeout(r,3100));
 const first=await a('draw',{lines:['020000ffff']},host.token,1);assert.equal(first.status,200);assert.deepEqual(first.state.gallery.art,[]);
 const second=await a('draw',{lines:['01aabb']},b.token,2);assert.equal(second.status,200);assert.deepEqual(second.state.gallery.art,[]);
 const third=await a('draw',{lines:['05aabb'.replace('05','01')]},c.token,3);assert.equal(third.status,200);assert.equal(third.state.phase,'art-vote');assert.equal(third.state.gallery.art.length,3);assert.deepEqual(third.state.gallery.rank,[]);
 const actors=[host,b,c],views=[];for(let i=0;i<3;i++){const q=await call('state?since=0',null,actors[i].token,i+1);assert.equal(q.state.gallery.rank.length,0);assert.equal(q.state.gallery.votes,undefined);views.push(q.state.gallery)}
 const vot=(g,n)=>g.art.map((_,i)=>i===g.own?0:n);await a('vote',{notes:vot(views[0],4)},host.token,1);await a('vote',{notes:vot(views[1],5)},b.token,2);const final=await a('vote',{notes:vot(views[2],5)},c.token,3);assert.equal(final.state.phase,'results');assert.equal(final.state.gallery.outcome,'voted');assert.equal(final.state.gallery.rank.length,3);assert.equal(final.state.gallery.rank[0].mean,5);assert.equal(final.state.gallery.rank[0].name,'Pincel A');assert.equal(final.state.players.find(p=>p.name==='Pincel A').score,1000);assert.equal(final.state.players.find(p=>p.name==='Pincel B').score,900)
})

test('Worker empaquetado Teclado Ciego v2: sincroniza apertura sin revelar reto, pausa y respuestas independientes',async()=>{
 const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();
 const call=async(path,body,token,ip=1)=>{
  const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(230+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});
  const value=await r.json();return{status:r.status,...value}
 };
 const a=await call('create',{name:'Tecla WA',settings:{mode:'blind',blindDifficulty:'hard',blindVariant:'race'}},null,1);assert.equal(a.status,201);
 const b=await call('join',{name:'Tecla WB',code:a.state.code},null,2);assert.equal(b.status,200);
 await call('action',{type:'ready',ready:true},b.token,2);
 const start=await call('action',{type:'start'},a.token,1);assert.equal(start.status,200);assert.equal(start.state.blind.rules,2);assert.equal(start.state.blind.difficulty,'hard');assert.equal(start.state.blind.question,null);
 const sleeping=await call('state?since='+start.state.version,null,b.token,2);assert.equal(sleeping.state,undefined);
 await new Promise(r=>setTimeout(r,Math.max(0,start.state.startedAt-Date.now()+40)));
 const opened=await call('state?since='+start.state.version,null,b.token,2);assert.equal(opened.status,200);assert.ok(opened.state.blind.question);
 const q=opened.state.blind.question;const same=await call('state',null,a.token,1);assert.deepEqual(same.state.blind.question,q);
 const p=await call('action',{type:'pause'},b.token,2);assert.equal(p.status,200);assert.ok(p.state.pause);const blocked=await call('action',{type:'blind',roundId:q.id,value:q.prompt},a.token,1);assert.equal(blocked.status,400);
 const resume=await call('action',{type:'resume'},b.token,2);assert.equal(resume.status,200);await new Promise(r=>setTimeout(r,Math.max(0,resume.state.pause.resumeAt-Date.now()+50)));
 const next=await call('action',{type:'blind',roundId:q.id,value:q.prompt},a.token,1);assert.equal(next.status,200);assert.equal(next.state.blind.step,1);
 const retry=await call('action',{type:'blind',roundId:q.id,value:q.prompt},a.token,1);assert.equal(retry.status,400);
 const guest=await call('state',null,b.token,2);assert.equal(guest.state.blind.step,0);assert.equal(guest.state.blind.question.id,q.id);
 for(const [member,ip] of [[a,1],[b,2]]){for(;;){const active=(await call('state',null,member.token,ip)).state;if(active.blind.done||active.phase==='results')break;const cur=active.blind.question;assert.ok(cur);const res=await call('action',{type:'blind',roundId:cur.id,value:cur.prompt},member.token,ip);assert.equal(res.status,200,res.error||'Teclado Worker')}}
 const finalA=(await call('state',null,a.token,1)).state,finalB=(await call('state',null,b.token,2)).state;
 assert.equal(finalA.phase,'results');assert.equal(finalB.phase,'results');assert.deepEqual(finalA.blind.board,finalB.blind.board);assert.equal(finalA.blind.board[0].id,a.state.me);assert.equal(finalA.blind.rows.length,5);assert.equal(finalB.blind.rows.length,5);assert.ok(finalA.blind.board.every(r=>r.correct===5));
});

test('Fútbol remaster D1: configuración de estadio/CPU, equipos por anfitrión, reserva y globito sincronizados',async()=>{
 const {api,wait}=setup(),a=await api('create',{name:'Capitan F2',settings:{mode:'football',footballSize:1,footballTime:90,footballPitch:'night',footballDifficulty:'easy'}}),b=await api('join',{name:'Coral F2',code:a.state.code}),c=await api('join',{name:'Reserva F2',code:a.state.code});
 await api('action',{type:'footballTeam',targetId:a.state.me,team:1},b.token,400);
 await api('action',{type:'footballTeam',targetId:b.state.me,team:1},a.token);
 await api('action',{type:'footballTeam',team:0},c.token);
 await api('action',{type:'ready',ready:true},b.token);await api('action',{type:'ready',ready:true},c.token);
 const start=(await api('action',{type:'start'},a.token)).state;assert.equal(start.football.rules,2);assert.equal(start.football.pitch,'night');assert.equal(start.football.difficulty,'easy');
 const reserve=(await api('state',null,c.token)).state;assert.equal(reserve.football.role,'reserve');assert.equal(start.football.seats.find(p=>p.id===b.state.me).team,1);
 wait(3100);const now=(await api('state',null,a.token)).state.football;assert.equal(now.phase,'playing');assert.equal(now.ball.owner,a.state.me);
 await api('action',{type:'football',matchId:now.matchId,inputSeq:1,dx:0,dz:-1,kick:'lob',charge:1},a.token);
 wait(350);const observed=(await api('state',null,b.token)).state.football;assert.ok(observed.ball.y>1.1);assert.equal(observed.event.kind,'lob');
 const stats=(await api('state',null,a.token)).state.football.stats;assert.equal(stats.shots,1);assert.ok(stats.playMs>0);assert.equal((await api('state',null,c.token)).state.football.stats,null);
});

test('Fútbol D1 30 participantes: 10 activos, 19 suplentes, espectador, reemplazo y continuación del partido',async()=>{
 const {api,wait}=setup(),host=await api('create',{name:'Capitan 30',settings:{mode:'football',footballPitch:'coast',footballSize:5,footballTime:90,footballDifficulty:'hard'}});
 const guests=await Promise.all(Array.from({length:29},(_,i)=>api('join',{name:'Futbol '+i,code:host.state.code})));
 await api('action',{type:'footballRole',role:'watch'},guests[28].token);await Promise.all(guests.map(p=>api('action',{type:'ready',ready:true},p.token)));
 const started=(await api('action',{type:'start'},host.token)).state;
 assert.equal(started.football.seats.length,10);assert.equal(started.football.reserves.length,19);assert.equal(started.football.observers.length,1);assert.equal(new Set(started.football.seats.map(s=>s.id)).size,10);
 wait(3200);const watch=(await api('state',null,guests[28].token)).state;assert.equal(watch.football.role,'watch');assert.equal(watch.football.stats,null);
 const initial=(await api('state',null,host.token)).state.football;assert.equal(initial.phase,'playing');assert.ok(initial.ball.owner);
 // Explicit leave of both sides promotes same-team reserves, not observers.
 const oldA=initial.seats.find(s=>s.team===0&&s.id!==host.state.me),oldB=initial.seats.find(s=>s.team===1);
 for(const [old,team] of [[oldA,0],[oldB,1]]){const player=guests.find(p=>p.state.me===old.id);assert.ok(player);const reserve=initial.reserves.find(p=>p.team===team);assert.ok(reserve);await api('action',{type:'leave'},player.token);wait(200);const promoted=guests.find(p=>p.state.me===reserve.id);const their=(await api('state',null,promoted.token)).state.football;assert.equal(their.role,'player');assert.equal(their.team,team);assert.ok(their.stats)}
 const now=(await api('state',null,host.token)).state.football;assert.equal(now.seats.length,10);assert.equal(now.reserves.length,17);assert.equal(now.observers.length,1);
 const play=await api('action',{type:'football',matchId:now.matchId,inputSeq:1,dx:0,dz:-1,sprint:true},host.token);wait(500);const after=(await api('state',null,host.token)).state.football;assert.ok(after.stats.distance>0);assert.ok(after.stats.sprintMs>0);
 // Host plus other active clients can poll independently and share one scoreboard.
 const connected=after.seats.filter(p=>p.id!==host.state.me&&!p.bot).map(s=>guests.find(p=>p.state.me===s.id)).filter(Boolean);
 const views=await Promise.all(connected.map(p=>api('state',null,p.token)));assert.ok(views.every(v=>v.state.football.score.join(',')===after.score.join(',')));
});

test('Bingo v2 en D1: dos clientes, 3 cartones privados, bolitas únicas y reclamaciones simultáneas',async()=>{
 const {api,wait}=setup(),a=await api('create',{name:'Bingo A',settings:{mode:'bingo',bingoRules:2,bingoFormat:30,bingoCards:3,bingoCaller:'manual'}})
 const b=await api('join',{name:'Bingo B',code:a.state.code})
 await api('action',{type:'ready',ready:true},b.token)
 const first=(await api('action',{type:'start'},a.token)).state
 const roundId=first.bingo.roundId,call=(token,kind,extra={},expected)=>api('action',{type:'bingo',roundId,kind,...extra},token,expected)
 const other=(await api('state',null,b.token)).state
 assert.equal(first.bingo.cards.length,3);assert.equal(other.bingo.cards.length,3);assert.notDeepEqual(first.bingo.cards,other.bingo.cards);assert.equal(first.bingo.bag,undefined)
 await call(b.token,'draw',{},400)
 await call(a.token,'auto',{enabled:true});await call(b.token,'auto',{enabled:true})
 for(let i=0;i<30;i++){if(i)wait(2000);await call(a.token,'draw');const s=(await api('state',null,b.token)).state;assert.equal(s.bingo.called.length,i+1)}
 const s=(await api('state',null,b.token)).state;assert.equal(new Set(s.bingo.called).size,30)
 assert.ok(s.bingo.marksByCard.every(m=>m.length===9))
 await Promise.all([call(a.token,'line',{card:0}),call(b.token,'line',{card:1})])
 wait(1900)
 const p=(await api('state',null,a.token)).state;assert.equal(p.bingo.lineWinners.length,2)
 await Promise.all([call(a.token,'bingo',{card:2}),call(b.token,'bingo',{card:1})])
 wait(1900)
 const end=(await api('state',null,b.token)).state
 assert.equal(end.phase,'results');assert.equal(end.bingo.winners.length,2);assert.deepEqual(end.players.map(p=>p.score),[1300,1300])
 await api('action',{type:'replay'},a.token);const lobby=(await api('state',null,b.token)).state;assert.equal(lobby.phase,'lobby');assert.equal(lobby.bingo,null)
})

test('servidor Node y SSE: bingo automático publica cada bolita nueva sin solicitudes del anfitrión',async t=>{
 let now=Date.now()
 const game=createGameServer({clock:()=>now})
 await new Promise(done=>game.server.listen(0,'127.0.0.1',done));t.after(()=>game.close())
 const base='http://127.0.0.1:'+game.server.address().port+'/api/'
 const post=async(path,body,token)=>{const res=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});assert.ok(res.ok);return res.json()}
 const a=await post('create',{name:'SSE host',settings:{mode:'bingo',bingoRules:2,bingoFormat:30,bingoCaller:'auto',bingoInterval:3}})
 const b=await post('join',{name:'SSE guest',code:a.state.code});await post('action',{type:'ready',ready:true},b.token)
 await post('action',{type:'start'},a.token)
 const res=await fetch(base+'events',{headers:{Authorization:'Bearer '+b.token},signal:AbortSignal.timeout(6000)})
 assert.equal(res.status,200);const reader=res.body.getReader(),decoder=new TextDecoder();let buffer=''
 async function next(){for(;;){const index=buffer.indexOf('\n\n');if(index>=0){const event=buffer.slice(0,index);buffer=buffer.slice(index+2);const line=event.split('\n').find(s=>s.startsWith('data: '));if(line)return JSON.parse(line.slice(6));continue}const r=await reader.read();assert.equal(r.done,false);buffer+=decoder.decode(r.value,{stream:true})}}
 try{
   const first=await next();assert.equal(first.bingo.called.length,0)
   now+=3000;const second=await next();assert.equal(second.bingo.called.length,1);assert.equal(second.bingo.bag,undefined)
   now+=3000;const third=await next();assert.equal(third.bingo.called.length,2);assert.notEqual(third.bingo.called[0],third.bingo.called[1])
 }finally{await reader.cancel()}
})

test('Bachillerato moderno D1: letra oculta, seis categorías automáticas, revisión y puntuación simultánea',async()=>{
 const {api,wait}=setup(),omitLetters=[...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'].filter(l=>l!=='C')
 const a=await api('create',{name:'STOP A',settings:{mode:'bachillerato',bachRules:2,bachRounds:3,bachSeconds:45,bachReview:'group',omitLetters}})
 const b=await api('join',{name:'STOP B',code:a.state.code});await api('action',{type:'ready',ready:true},b.token)
 const ready=(await api('action',{type:'start'},a.token)).state;assert.equal(ready.phase,'bach-ready');assert.equal(ready.bach.letter,undefined)
 const roundId=ready.bach.roundId,call=(token,kind,extra={},status)=>api('action',{type:'bach',roundId,kind,...extra},token,status)
 await call(b.token,'draw',{},400);const writing=(await call(a.token,'draw')).state;assert.equal(writing.bach.letter,'C')
 wait(2000)
 const good=['Carlos','Chile','Cereza','Celeste','Caballo','Coca-Cola'],unknown=good.slice();unknown[3]='Cosa local inédita'
 const data=values=>({values,noSe:[false,false,false,false,false,false],revision:1})
 const aDraft=(await call(a.token,'draft',data(unknown))).state;assert.equal(aDraft.bach.mine.values[3],unknown[3])
 const bWriting=(await api('state',null,b.token)).state;assert.equal(bWriting.bach.drafts,undefined);assert.equal(bWriting.bach.mine.values[3],'')
 await Promise.all([call(a.token,'submit',{...data(unknown),revision:2}),call(b.token,'submit',data(good))])
 const review=(await api('state',null,b.token)).state;assert.equal(review.phase,'bach-review');assert.equal(review.bach.reviews[a.state.me][3].status,'unknown')
 await call(b.token,'vote',{player:a.state.me,column:3,valid:true})
 await Promise.all([call(a.token,'reviewed'),call(b.token,'reviewed')])
 const scored=(await api('state',null,a.token)).state;assert.equal(scored.phase,'bach-score')
 assert.equal(scored.bach.scoreRows.find(r=>r.id===a.state.me).cells[3].accepted,true)
 assert.equal(scored.bach.scoreRows.find(r=>r.id===b.state.me).cells[3].status,'known')
 assert.deepEqual(scored.players.map(p=>p.score),[350,350])
})

test('Bachillerato moderno Node SSE: reloj automático publica revisión/resultado aunque nadie pulse STOP',async t=>{
 let now=Date.now();const game=createGameServer({clock:()=>now});await new Promise(done=>game.server.listen(0,'127.0.0.1',done));t.after(()=>game.close())
 const base='http://127.0.0.1:'+game.server.address().port+'/api/'
 const post=async(path,body,token)=>{const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});assert.ok(r.ok);return r.json()}
 const a=await post('create',{name:'STOP SSE',settings:{mode:'bachillerato',bachRules:2,bachRounds:3,bachSeconds:45,bachReview:'auto',omitLetters:[...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'].filter(l=>l!=='C')}})
 const ready=(await post('action',{type:'start'},a.token)).state;assert.equal(ready.bach.letter,undefined)
 const writing=(await post('action',{type:'bach',kind:'draw',roundId:ready.bach.roundId},a.token)).state;assert.equal(writing.bach.letter,'C')
 await post('action',{type:'bach',kind:'draft',roundId:ready.bach.roundId,values:['Carlos','Chile','Cereza','Celeste','Caballo','Coca-Cola'],noSe:Array(6).fill(false),revision:1},a.token)
 const res=await fetch(base+'events',{headers:{Authorization:'Bearer '+a.token},signal:AbortSignal.timeout(6000)}),reader=res.body.getReader(),decoder=new TextDecoder();let buffer=''
 async function next(){for(;;){const i=buffer.indexOf('\n\n');if(i>=0){const event=buffer.slice(0,i);buffer=buffer.slice(i+2);const line=event.split('\n').find(x=>x.startsWith('data: '));if(line)return JSON.parse(line.slice(6));continue}const r=await reader.read();assert.equal(r.done,false);buffer+=decoder.decode(r.value,{stream:true})}}
 try{const before=await next();assert.equal(before.phase,'bach-writing');now+=45000;const after=await next();assert.equal(after.phase,'bach-score');assert.equal(after.players[0].score,600)}finally{await reader.cancel()}
})

test('Salto Turbo v2 · progreso privado, llegada verificada y cupos por tiempo en D1',async()=>{
 const {modernTrack,modernSpawn,modernPilot,modernStep}=await import('../arcade/race-modern.mjs')
 const {api,wait}=setup(),a=await api('create',{name:'Turbo test A',settings:{mode:'race',raceRules:2,raceSeries:3,raceVariant:'alternate',raceDifficulty:'normal'}})
 const b=await api('join',{name:'Turbo test B',code:a.state.code})
 await api('action',{type:'ready',ready:true},b.token)
 const start=(await api('action',{type:'start'},a.token)).state
 assert.equal(start.question.raceRules,2);assert.equal(start.total,3);assert.equal(start.question.track,5)
 const track=modernTrack(start.question.track,start.question.raceDifficulty),run=id=>{
  const p=modernSpawn(start.race.active,id);let keys=''
  while(!p.finish&&p.f<2250){const k=modernPilot(p,track);keys+=k;modernStep(p,track,k)}assert.ok(p.finish);return {p,keys}
 }
 const aa=run(a.state.me),bb=run(b.state.me)
 wait(9000)
 const partial=(await api('action',{type:'raceProgress',roundId:start.question.id,keys:aa.keys.slice(0,140)},a.token)).state
 assert.equal(partial.race.myProgress.frames,140)
 assert.equal((await api('state',null,b.token)).state.race.myProgress,null)
 wait(Math.max(0,Math.ceil(Math.max(aa.p.f,bb.p.f)/30*1000)-6000)+100)
 const one=(await api('action',{type:'race',roundId:start.question.id,keys:bb.keys},b.token)).state
 assert.equal(one.race.status,'checking')
 const two=(await api('action',{type:'race',roundId:start.question.id,keys:aa.keys},a.token)).state
 assert.equal(two.race.status,'checking')
 wait(500)
 const result=(await api('state',null,b.token)).state
 assert.equal(result.phase,'reveal');assert.equal(result.race.finished.length,2);assert.equal(result.race.finished[0].frame,Math.min(aa.p.finish,bb.p.finish))
 assert.equal(result.race.records[0].me.proof.frames,bb.p.finish);assert.equal(result.race.competitive,true)
 assert.ok(!JSON.stringify(result.race).includes('"keys"'))
 const rejoined=(await api('state',null,a.token)).state;assert.equal(rejoined.race.records[0].me.proof.frames,aa.p.finish)
 await api('action',{type:'next'},a.token);const next=(await api('state',null,b.token)).state;assert.equal(next.index,1);assert.equal(next.question.track,7);assert.equal(next.race.myProgress,null)
})

test('Bowling v2 D1: 30 independent verified launches, private replay and settings',async()=>{
 const {api,wait}=setup(),host=await api('create',{name:'Boliche 0',settings:{mode:'bowling',bowlingRules:2,bowlingVariant:'quick',bowlingOil:'dry',bowlingBall:'medium',bowlingTheme:'ocean',bowlingTime:45}})
 const people=[host,...await Promise.all(Array.from({length:29},(_,i)=>api('join',{name:'Boliche '+(i+1),code:host.state.code})))];
 await Promise.all(people.slice(1).map(p=>api('action',{type:'ready',ready:true},p.token)));
 const start=(await api('action',{type:'start'},host.token)).state;assert.equal(start.bowling.rules,2);assert.equal(start.bowling.settings.bowlingOil,'dry')
 const shots=await Promise.all(people.map(p=>api('action',{type:'bowling',seq:0,x:8,angle:0,power:.85,spin:0},p.token)));
 assert.ok(shots.every(x=>x.state.bowling.lane.shot.knocked===10&&x.state.bowling.lane.shot.frames.length>8));assert.ok(shots.every(x=>!x.state.bowling.lanes))
 const guest=await api('state',null,people[1].token);assert.deepEqual(guest.state.bowling.lane.shot.frames,shots[1].state.bowling.lane.shot.frames)
 wait(8000);const settled=(await api('state',null,host.token)).state;assert.equal(settled.bowling.board.filter(p=>p.strikes===1).length,30);assert.equal(settled.bowling.lane.frames[0][0],10);assert.ok(settled.bowling.lane.lastReplay.controls);assert.equal(settled.bowling.lane.lastReplay.frames,undefined)
})

test('Worker publicado Pool v2: serie exprés, simulación idéntica y rechazo de tiro rival',async()=>{
 const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();
 const call=async(path,body,token,ip=1)=>{
  const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(214+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});
  return{status:r.status,...await r.json()};
 };
 const a=await call('create',{name:'Pool WA',settings:{mode:'pool',poolRules:2,poolVariant:'quick',poolSeries:3,poolTheme:'blue',poolGuide:'short',poolStrictBreak:true,countIn:false}},null,1);assert.equal(a.status,201);
 const b=await call('join',{name:'Pool WB',code:a.state.code},null,2);assert.equal(b.status,200);
 assert.equal((await call('action',{type:'ready',ready:true},b.token,2)).status,200);
 const start=await call('action',{type:'start'},a.token);assert.equal(start.status,200);assert.equal(start.state.pool.rules,2);assert.equal(start.state.pool.series,3);
 const initial=(await call('state',null,b.token,2)).state;assert.deepEqual(initial.pool.balls,start.state.pool.balls);
 const command={type:'pool',kind:'shoot',seq:initial.pool.seq,angle:0,power:.95,side:.27,vertical:-.19};
 let denied=await call('action',command,b.token,2);assert.equal(denied.status,400);
 const shot=(await call('action',command,a.token)).state.pool.shot;assert.ok(shot.frames.length>1);assert.ok(shot.events.some(e=>e.kind==='contact'));assert.deepEqual((await call('state',null,b.token,2)).state.pool.shot,shot);
 assert.equal((await call('action',command,a.token)).status,400);
 const pause=await call('action',{type:'pause'},b.token,2);assert.equal(pause.status,200);assert.ok(pause.state.pause);assert.deepEqual((await call('state',null,a.token)).state.pool.shot.frames,shot.frames);
});

test('Worker empaquetado Minigolf v2: formato y mundo, tiros simultáneos, repetición rechazada y pausa',async()=>{
 const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();
 const call=async(path,body,token,ip=1)=>{const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(202+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});return {status:r.status,...await r.json()}};
 const a=await call('create',{name:'Golf WA',settings:{mode:'golf',golfRules:2,golfWorld:'neon',golfHoles:3,golfDifficulty:'easy',golfGuide:'short',golfClock:120,countIn:true}},null,1);assert.equal(a.status,201);
 const b=await call('join',{name:'Golf WB',code:a.state.code},null,2);assert.equal(b.status,200);assert.equal((await call('action',{type:'ready',ready:true},b.token,2)).status,200);
 const start=await call('action',{type:'start'},a.token);assert.equal(start.status,200);assert.equal(start.state.total,3);
 await new Promise(r=>setTimeout(r,Math.max(0,start.state.startedAt-Date.now()+80)));
 const initial=(await call('state',null,a.token)).state;assert.equal(initial.question.course.id,'neon-1');assert.equal(initial.question.course.guide,'short');assert.equal(initial.deadline-initial.startedAt,120000);
 const cmd={type:'golf',roundId:initial.question.id,seq:0,angle:0,power:.6};
 const hitA=await call('action',cmd,a.token);assert.equal(hitA.status,200);
 const hitB=await call('action',{...cmd,angle:1,power:.45},b.token,2);assert.equal(hitB.status,200);assert.equal((await call('action',cmd,b.token,2)).status,400);
 const va=(await call('state',null,a.token)).state,vb=(await call('state',null,b.token,2)).state;assert.deepEqual(va.golf,vb.golf);assert.notDeepEqual(va.golf[va.me].path,va.golf[vb.me].path);
 const paused=await call('action',{type:'pause'},b.token,2);assert.equal(paused.status,200);assert.deepEqual(paused.state.golf[vb.me].path,vb.golf[vb.me].path);
});

test('Worker empaquetado Impostor v2: roles privados, cuenta-atrás, pistas selladas y votación real',async()=>{
 const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();
 const call=async(path,body,token,ip=1)=>{const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(190+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});return {status:r.status,...await r.json()}};
 const a=await call('create',{name:'Lupa Worker A',settings:{mode:'impostor',spyRules:2,spyVariant:'mystery',spyRounds:3,spyCount:1,spyPace:'relaxed',countIn:true,study:true}},null,1);assert.equal(a.status,201);
 const b=await call('join',{name:'Lupa Worker B',code:a.state.code},null,2),c=await call('join',{name:'Lupa Worker C',code:a.state.code},null,3);assert.equal(b.status,200);assert.equal(c.status,200);const all=[a,b,c];
 for(let i=1;i<3;i++)assert.equal((await call('action',{type:'ready',ready:true},all[i].token,i+1)).status,200);
 const started=await call('action',{type:'start'},a.token);assert.equal(started.status,200);assert.equal(started.state.total,3);
 const seq=started.state.impostor.phaseSeq,early=await call('action',{type:'impostor',kind:'ready',phaseSeq:seq},a.token);assert.equal(early.status,400);
 await new Promise(r=>setTimeout(r,Math.max(0,started.state.introUntil-Date.now()+50)));
 const views=[];for(let i=0;i<3;i++)views.push((await call('state',null,all[i].token,i+1)).state);let spy=views.findIndex(v=>v.impostor.role==='impostor');assert.ok(spy>=0);assert.equal(views[spy].impostor.word,null);assert.equal(views[spy].impostor.category,null);assert.ok(views.every(v=>v.impostor.impostors===undefined));
 for(let i=0;i<3;i++)assert.equal((await call('action',{type:'impostor',kind:'ready',phaseSeq:seq},all[i].token,i+1)).status,200);
 const word=views.find(v=>v.impostor.role==='detective').impostor.word;
 const rejected=await call('action',{type:'impostor',kind:'clue',phaseSeq:seq+1,text:word},all[(spy+1)%3].token,(spy+1)%3+1);assert.equal(rejected.status,400);
 for(let i=0;i<3;i++){const result=await call('action',{type:'impostor',kind:'clue',phaseSeq:seq+1,text:i===spy?word:'Una pista '+i},all[i].token,i+1);assert.equal(result.status,200);if(i!==2)assert.equal(result.state.impostor.clues[result.state.me],'✓ Pista guardada')}
 const voter=views.findIndex((_,i)=>i!==spy);
 for(let i=0;i<3;i++){const result=await call('action',{type:'impostor',kind:'vote',phaseSeq:seq+2,target:views[i===spy?voter:spy].me},all[i].token,i+1);assert.equal(result.status,200);if(i!==2)assert.equal(result.state.impostor.votes,undefined)}
 const caught=(await call('state',null,all[spy].token,spy+1)).state;assert.equal(caught.phase,'spy-guess');assert.equal(caught.impostor.word,null);
 const result=await call('action',{type:'impostor',kind:'guess',phaseSeq:seq+3,text:word},all[spy].token,spy+1);assert.equal(result.status,200);assert.equal(result.state.impostor.outcome.winner,'impostors');assert.equal(result.state.impostor.word,word);assert.ok(result.state.myAnswer.spyStats.guessCorrect);
 assert.equal((await call('action',{type:'impostor',kind:'guess',phaseSeq:seq+3,text:word},all[spy].token,spy+1)).status,400);
});

test('Worker empaquetado Tinta traicionera v2: formato, figura, seis teclas, respuesta oculta y sincronización',async()=>{
 const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();
 const call=async(path,body,token,ip=1)=>{const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(160+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});return {status:r.status,...await r.json()}};
 const a=await call('create',{name:'Tinta WA',settings:{mode:'stroop',stroopRules:2,stroopMode:'mixed',stroopStyle:'shape',stroopDifficulty:'hard',stroopCount:16,stroopTime:15,countIn:true,study:true}},null,1);assert.equal(a.status,201);
 const b=await call('join',{name:'Tinta WB',code:a.state.code},null,2);assert.equal(b.status,200);assert.equal((await call('action',{type:'ready',ready:true},b.token,2)).status,200);
 const start=await call('action',{type:'start'},a.token);assert.equal(start.status,200);assert.equal(start.state.total,16);assert.equal(start.state.question,null);assert.equal(start.state.deadline-start.state.startedAt,15000);
 await new Promise(r=>setTimeout(r,Math.max(0,start.state.startedAt-Date.now()+60)));
 const va=(await call('state',null,a.token)).state,vb=(await call('state',null,b.token,2)).state;assert.deepEqual(va.question,vb.question);assert.equal(va.question.stroopRules,2);assert.equal(va.question.stroopStyle,'shape');assert.equal(va.question.options.length,6);assert.equal(va.question.answer,undefined);
 const {STROOP_PALETTES}=await import('../arcade/stroop-modern.mjs');const q=va.question,correct=q.options.indexOf(q.readWord?q.word:STROOP_PALETTES.shape.find(p=>p.id===q.stimulusId).label);
 assert.equal((await call('action',{type:'answer',roundId:q.id,value:6},a.token)).status,400);
 const hit=await call('action',{type:'answer',roundId:q.id,value:correct},a.token);assert.equal(hit.status,200);assert.equal(hit.state.myAnswer.submitted,true);assert.equal(hit.state.myAnswer.correct,undefined);
 const miss=await call('action',{type:'answer',roundId:q.id,value:(correct+1)%6},b.token,2);assert.equal(miss.status,200);assert.equal(miss.state.phase,'reveal');assert.equal(miss.state.myAnswer.stroopStats.correct,false);assert.equal(miss.state.question.answer,correct);assert.equal((await call('state',null,a.token)).state.myAnswer.stroopStats.correct,true);
});

test('Worker empaquetado Balanza mental v2: incógnita, seis opciones, pesos privados y resultado físico',async()=>{
 const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();
 const call=async(path,body,token,ip=1)=>{const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(140+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});return {status:r.status,...await r.json()}};
 const a=await call('create',{name:'Balanza WA',settings:{mode:'balance',balanceRules:2,balanceMode:'unknown',balanceTheme:'orbit',balanceDifficulty:'hard',balanceCount:16,balanceTime:25,countIn:true,study:true}},null,1);assert.equal(a.status,201);
 const b=await call('join',{name:'Balanza WB',code:a.state.code},null,2);assert.equal(b.status,200);assert.equal((await call('action',{type:'ready',ready:true},b.token,2)).status,200);
 const start=await call('action',{type:'start'},a.token);assert.equal(start.status,200);assert.equal(start.state.total,16);assert.equal(start.state.question,null);assert.equal(start.state.deadline-start.state.startedAt,25000);
 await new Promise(r=>setTimeout(r,Math.max(0,start.state.startedAt-Date.now()+60)));
 const va=(await call('state',null,a.token)).state,vb=(await call('state',null,b.token,2)).state;assert.deepEqual(va.question,vb.question);assert.equal(va.question.balanceRules,2);assert.equal(va.question.balanceTheme,'orbit');assert.equal(va.question.answer,undefined);assert.equal(va.question.balanceChoices,undefined);assert.equal(va.question.options.length,6);
 const {sumMasses,balanceResult}=await import('../arcade/balance-modern.mjs');const q=va.question,correct=q.options.indexOf((sumMasses(q.balanceLeft)-sumMasses(q.balanceFixed))+' u');
 assert.equal((await call('action',{type:'answer',roundId:q.id,value:6},a.token)).status,400);
 const hit=await call('action',{type:'answer',roundId:q.id,value:correct},a.token);assert.equal(hit.status,200);assert.equal(hit.state.myAnswer.submitted,true);assert.equal(hit.state.question.balanceChoices,undefined);
 const miss=await call('action',{type:'answer',roundId:q.id,value:(correct+1)%6},b.token,2);assert.equal(miss.status,200);assert.equal(miss.state.phase,'reveal');assert.equal(miss.state.myAnswer.balanceStats.correct,false);assert.notEqual(miss.state.myAnswer.balanceStats.difference,0);assert.equal(miss.state.question.answer,correct);assert.equal(balanceResult(miss.state.question,correct).angle,0);assert.equal((await call('state',null,a.token)).state.myAnswer.balanceStats.correct,true);
});

test('Worker empaquetado Party Mix v2: mezcla ocho disciplinas y oculta solución durante partida',async()=>{const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();const call=async(path,body,token,ip=1)=>{const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(80+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});return{status:r.status,...await r.json()}};const h=await call('create',{name:'Party Worker A',settings:{mode:'party',partyRules:2,partyPack:'festival',partyTheme:'studio',partyDifficulty:'normal',partyCount:8,partyTime:15,category:'learn'}},null);assert.equal(h.status,201);const g=await call('join',{name:'Party Worker B',code:h.state.code},null,2);assert.equal(g.status,200);assert.equal((await call('action',{type:'ready',ready:true},g.token,2)).status,200);const start=(await call('action',{type:'start'},h.token)).state;assert.equal(start.party.playlist.length,8);assert.equal(new Set(start.party.playlist).size,8);assert.equal(start.question,null);await new Promise(r=>setTimeout(r,3070));const a=(await call('state',null,h.token)).state,b=(await call('state',null,g.token,2)).state;assert.deepEqual(a.question,b.question);assert.equal(a.question.answer,undefined);assert.equal(a.question.balanceChoices,undefined);assert.equal(a.deadline-a.startedAt,a.question.partyRoundTime*1000+(a.question.studyMs||0)+(a.question.waitMs||0));});

test('Worker empaquetado Súper Trivia v2: dos clientes, tarjetas visuales originales y respuesta sellada',async()=>{const {default:worker}=await import('../dist/server/index.js'),DB=sqlite();const call=async(path,body,token,ip=1)=>{const r=await worker.fetch(new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.'+(80+ip),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),{DB});return{status:r.status,...await r.json()}};const h=await call('create',{name:'Trivia Worker A',settings:{mode:'trivia',triviaRules:2,triviaPack:'visual',triviaTheme:'world',triviaDifficulty:'normal',triviaCount:8,triviaTime:25,category:'learn'}},null);assert.equal(h.status,201);const g=await call('join',{name:'Trivia Worker B',code:h.state.code},null,2);assert.equal(g.status,200);assert.equal((await call('action',{type:'ready',ready:true},g.token,2)).status,200);const st=(await call('action',{type:'start'},h.token)).state;assert.equal(st.total,8);assert.equal(st.question,null);await new Promise(r=>setTimeout(r,3070));const a=(await call('state',null,h.token)).state,b=(await call('state',null,g.token,2)).state;assert.deepEqual(a.question,b.question);assert.ok(a.question.img.startsWith('arcade/reference/trivia-visual/'));assert.equal(a.question.answer,undefined);const img=await worker.fetch(new Request('https://game.local/'+a.question.img),{DB});assert.equal(img.status,200);assert.match(await img.text(),/<svg/);assert.equal((await call('action',{type:'answer',roundId:a.question.id,value:0},h.token)).status,200);assert.equal((await call('state',null,g.token,2)).state.question.answer,undefined);const last=(await call('action',{type:'answer',roundId:a.question.id,value:1},g.token,2)).state;assert.equal(last.phase,'reveal');assert.ok(Number.isInteger(last.question.answer));});
