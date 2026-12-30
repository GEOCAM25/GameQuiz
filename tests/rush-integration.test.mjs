import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,addPlayer,begin,tick,snapshot,gameAction,validSettings,playerLeft} from '../arcade/engine.mjs'
import {RUSH_GAMES,RUSH_IDS,rushLimit} from '../arcade/rush-meta.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {applyAction} from '../hosting/actions.mjs'
import {existsSync} from 'node:fs'
import {createGameServer} from '../server.mjs'

const at=100000
function roomFor(mode,solo=true){
 const room=createMatch({code:solo?'SOLO':'ABCDE',seed:123,settings:validSettings({mode})});
 addPlayer(room,{id:'a',name:'A',look:{character:'c24'}},at)
 if(!solo)addPlayer(room,{id:'b',name:'B',look:{character:'c13'}},at)
 begin(room,at);return room
}
test('ocho juegos exprés: inicio sincronizado, reloj, progreso final y regreso a sala',async()=>{
 for(const mode of RUSH_IDS){
  const multi=['vote','snake-online'].includes(mode)
  if(multi)assert.throws(()=>roomFor(mode),/amigo/)
  const r=roomFor(mode,!multi);
  let s=snapshot(r,'a',at);
  assert.equal(s.phase,'rush');assert.equal(s.rush.mode,mode);assert.equal(s.rush.startAt,at+3000);assert.equal(s.deadline,s.rush.startAt+RUSH_GAMES[mode].seconds*1000);
  assert.ok(s.rush.ranking.some(p=>p.id==='a'));
  assert.throws(()=>gameAction(r,r.players[0],{type:'rush',roundId:s.rush.roundId,input:{}},at),/cuenta regresiva/);
  assert.equal(roomProgress(s),null);
  for(let now=s.rush.startAt;now<=s.deadline;now+=100)tick(r,now)
  s=snapshot(r,'a',s.deadline+10);
  assert.equal(s.phase,'results',mode);assert.equal(s.rush.finished,true,mode);assert.ok(Array.isArray(s.rush.winners));
  const row=roomProgress(s);assert.ok(row?.completed,mode);assert.equal(row.mode,mode);assert.equal(row.total,1);assert.ok(Number.isFinite(row.score));
  assert.throws(()=>gameAction(r,r.players[0],{type:'rush',roundId:s.rush.roundId,input:{}},at+90000),/no está activa/);
  let time=s.rush.endAt;await applyAction(r,r.players[0],{type:'replay'},{clock:()=>time,id:()=>String(time),limited:()=>false,remove:()=>{},randomSeed:()=>124,bank:async()=>[]});
  assert.equal(r.phase,'lobby');assert.equal(r.rush,null);assert.equal(r.players[0].score,0);
  begin(r,time+1000);assert.notEqual(snapshot(r,'a',time+1000).rush.roundId,s.rush.roundId)
 }
})
test('todos los modos admiten salas reales; dos jugadores comparten tiempo, partida y resultados',()=>{
 for(const mode of RUSH_IDS){
  const r=roomFor(mode,false),a=snapshot(r,'a',at),b=snapshot(r,'b',at);
  assert.equal(a.rush.roundId,b.rush.roundId);assert.equal(a.rush.startAt,b.rush.startAt);assert.equal(a.deadline,b.deadline);
  assert.throws(()=>gameAction(r,r.players[1],{type:'rush',roundId:'stale',input:{}},a.startedAt+100),/no está activa/);
  for(let n=a.startedAt;n<=a.deadline;n+=100)tick(r,n)
  assert.equal(r.phase,'results',mode);const r1=snapshot(r,'a',a.deadline),r2=snapshot(r,'b',a.deadline);
  assert.deepEqual(r1.rush.ranking,r2.rush.ranking);assert.deepEqual(r1.rush.winners,r2.rush.winners);
 }
})
test('límites de participantes y abandono de la sala sin dejar rivales fantasma',()=>{
 const r=createMatch({code:'ABCDE',settings:{mode:'bomb'},seed:7});
 for(let i=0;i<rushLimit('bomb');i++)addPlayer(r,{id:String(i),name:'Jugador '+i},at);
 assert.throws(()=>addPlayer(r,{id:'extra',name:'Extra'},at),/hasta 10 jugadores/);
 begin(r,at);r.players.splice(1);playerLeft(r,at+4000);assert.equal(r.phase,'results');assert.deepEqual(r.rush.winners,['0'])
})
test('Node: sala exprés completa con revancha y controles de anfitrión',async t=>{
 let now=at;
 const game=createGameServer({clock:()=>now});await new Promise(res=>game.server.listen(0,'127.0.0.1',res));t.after(()=>game.close());
 const base='http://127.0.0.1:'+game.server.address().port+'/api/';
 const post=async(path,body,token,expected=200)=>{const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const d=await r.json();assert.equal(r.status,expected,d.error);return d;};
 const h=await post('create',{name:'Express A',settings:{mode:'odd'}},null,201),b=await post('join',{name:'Express B',code:h.state.code});
 await post('action',{type:'ready',ready:true},b.token);
 const start=await post('action',{type:'start'},h.token);
 assert.equal(start.state.phase,'rush');assert.equal(start.state.rush.startAt,now+3000);
 now=start.state.rush.startAt+100;
 const st=await (await fetch(base+'state',{headers:{authorization:'Bearer '+b.token}})).json();
 assert.equal(st.state.rush.roundId,start.state.rush.roundId);
 await post('action',{type:'rush',roundId:'fake',input:{kind:'pick',board:0,index:0}},b.token,400);
 now=start.state.rush.endAt+100;
 await new Promise(r=>setTimeout(r,250));
 const done=await (await fetch(base+'state',{headers:{authorization:'Bearer '+h.token}})).json();assert.equal(done.state.phase,'results');
 await post('action',{type:'replay'},b.token,403);const lobby=await post('action',{type:'replay'},h.token);assert.equal(lobby.state.phase,'lobby');
});
