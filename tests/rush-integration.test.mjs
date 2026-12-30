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
  const row=roomProgress(s);if(mode==='cross')assert.equal(row,null,'no XP without a hop');else{assert.ok(row,mode);assert.equal(row.completed,mode!=='vote',mode);assert.equal(row.mode,mode);assert.equal(row.total,mode==='vote'?4:1);assert.ok(Number.isFinite(row.score));}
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

test('bomb ranks survivors above eliminated score farmers and syncs departure',()=>{
 const room=createMatch({code:'ABCDE',seed:8,settings:validSettings({mode:'bomb'})});
 for(let i=0;i<4;i++)addPlayer(room,{id:String(i),name:'Jugador '+i},at);
 begin(room,at);
 const g=room.rush,first=g.players[0],h=g.players.find(p=>p.id===g.holder),out=g.players.find(p=>p!==h);
 out.eliminated=true;out.eliminatedAt=g.startAt;out.score=9999;
 assert.equal(snapshot(room,first.id,at).rush.ranking.at(-1).id,out.id);
 room.players.splice(room.players.findIndex(p=>p.id===h.id),1);playerLeft(room,g.startAt+100);
 assert.notEqual(g.holder,h.id);assert.ok(h.left);assert.ok(h.eliminated);
 assert.equal(snapshot(room,first.id,g.startAt+100).rush.ranking.some(p=>p.id===h.id),false);
});

test('Node bomb: three clients share authoritative passes, reconnect and departure',async t=>{
 let now=at;
 const game=createGameServer({clock:()=>now});await new Promise(res=>game.server.listen(0,'127.0.0.1',res));t.after(()=>game.close());
 const base='http://127.0.0.1:'+game.server.address().port+'/api/';
 const post=async(path,body,token,expected=200)=>{const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const d=await r.json();assert.equal(r.status,expected,d.error);return d};
 const read=async(token,expected=200)=>{const r=await fetch(base+'state',{headers:{authorization:'Bearer '+token}});assert.equal(r.status,expected);return (await r.json()).state};
 const host=await post('create',{name:'QA host',settings:{mode:'bomb'}},null,201);
 const guest=await post('join',{name:'QA 2',code:host.state.code});
 const guest2=await post('join',{name:'QA 3',code:host.state.code});
 for(const p of [guest,guest2])await post('action',{type:'ready',ready:true},p.token);
 const started=await post('action',{type:'start'},host.token),round=started.state.rush.roundId,room=game.rooms.get(host.state.code),g=room.rush;
 const clients=[host,guest,guest2],client=id=>clients.find(p=>p.state.me===id);
 const holder=g.players.find(p=>p.id===g.holder),target=g.players.find(p=>p!==holder),other=g.players.find(p=>p!==holder&&p!==target);
 holder.x=4;holder.y=4;target.x=5.4;target.y=4;other.x=9;other.y=9;
 now=g.startAt+600;const fuse=g.fuseAt;
 await post('action',{type:'rush',roundId:round,input:{kind:'move',dx:2,dy:0}},client(holder.id).token,400);
 await post('action',{type:'rush',roundId:round,input:{kind:'special'}},client(holder.id).token);
 for(const p of clients){const state=await read(p.token);assert.equal(state.rush.holder,target.id);assert.equal(state.rush.fuseAt,fuse);assert.equal(state.rush.recentEvents.at(-1).kind,'pass')}
 const targetSeat=room.players.find(p=>p.id===target.id);targetSeat.connected=false;
 const reconnect=await read(client(target.id).token);assert.ok(targetSeat.connected);assert.equal(reconnect.rush.holder,target.id);
 now+=100;await post('action',{type:'leave'},client(target.id).token);
 await read(client(target.id).token,401);
 for(const p of clients.filter(p=>p.state.me!==target.id)){const state=await read(p.token);assert.notEqual(state.rush.holder,target.id);assert.equal(state.rush.fuseAt,fuse);assert.ok(!state.rush.ranking.some(x=>x.id===target.id))}
});

test('rush lobby advertises bomb capacity and readiness accurately',async()=>{
 const {rushLobbyInfo}=await import('../arcade/rush-meta.mjs');
 const host={id:'host',connected:true},guest={id:'guest',ready:false,connected:true};
 const solo=rushLobbyInfo('bomb',[host],'host');
 assert.equal(solo.limit,10);assert.equal(solo.available,9);assert.equal(solo.canStart,false);
 const waiting=rushLobbyInfo('bomb',[host,guest],'host');
 assert.equal(waiting.ready,1);assert.equal(waiting.canStart,false);assert.match(waiting.duration,/60 s · 2–10/);
 assert.equal(rushLobbyInfo('bomb',[host,{...guest,ready:true}],'host').canStart,true);
 assert.equal(rushLobbyInfo('bomb',[host,{...guest,ready:true,connected:false}],'host').canStart,false);
 assert.equal(rushLobbyInfo('snake-online',[host,guest],'host').limit,2);
 assert.equal(rushLobbyInfo('odd',[host],'host').canStart,true);
});

test('bomb final stats survive in player record and profile history',()=>{
 const room=roomFor('bomb',true),g=room.rush,p=g.players.find(x=>x.id==='a');
 const pad=g.pads[0];p.x=pad.x-.3;p.y=pad.y;
 gameAction(room,room.players[0],{type:'rush',roundId:room.rounds[0].id,input:{kind:'move',dx:1,dy:0}},g.startAt);
 tick(room,g.startAt+100);assert.equal(p.padsUsed,1);
 for(let t=g.startAt+200;t<=g.endAt;t+=100)tick(room,t);
 const shot=snapshot(room,'a',g.endAt),row=roomProgress(shot);
 assert.ok(row.completed);assert.match(row.detail,/pases · \d+ s · 1 turbo/);
 assert.equal(shot.rush.players.find(x=>x.id==='a').padsUsed,1);
});

test('bomb abandonment during countdown cannot farm records; in-play forfeit is not a ranked victory',()=>{
 const early=roomFor('bomb',false);early.players.splice(1);playerLeft(early,at+100);
 const pre=snapshot(early,'a',at+100);assert.equal(pre.phase,'results');assert.deepEqual(pre.rush.winners,['a']);assert.equal(roomProgress(pre),null);
 const active=roomFor('bomb',false);tick(active,active.rush.startAt+2000);
 active.players.splice(1);playerLeft(active,active.rush.startAt+2200);const result=snapshot(active,'a',active.rush.startAt+2200);
 assert.deepEqual(result.rush.winners,['a']);assert.equal(result.rush.ranking.length,1);
 const row=roomProgress(result);assert.equal(row.win,null);assert.match(row.detail,/abandono/);assert.ok(row.score<100);
});

test('crown holder departure preserves possession accrued before roster update',()=>{
 const room=createMatch({code:'ABCDE',seed:8,settings:validSettings({mode:'crown'})});
 for(let i=0;i<3;i++)addPlayer(room,{id:String(i),name:'Jugador '+i},at);
 begin(room,at);const g=room.rush,old=g.players.find(p=>p.id===g.holder);old.x=1;old.y=1;
 for(const p of g.players.filter(p=>p!==old)){p.x=8;p.y=8}
 room.players.splice(room.players.findIndex(p=>p.id===old.id),1);
 playerLeft(room,g.startAt+5000);
 assert.equal(old.carryMs,5000);assert.ok(old.left);assert.notEqual(g.holder,old.id);
 const next=g.players.find(p=>p.id===g.holder);assert.equal(next.carryMs,0);assert.equal(next.steals,0);
 tick(room,g.startAt+5500);assert.equal(next.carryMs,500);
});

test('crown result history records actual reign and steals without forfeit inflation',()=>{
 const room=roomFor('crown',true),g=room.rush;
 for(let t=g.startAt;t<=g.endAt;t+=100)tick(room,t);
 const final=snapshot(room,'a',g.endAt),row=roomProgress(final),seat=final.rush.players.find(p=>p.id==='a');
 assert.ok(row.completed);assert.match(row.detail,/s con corona · \d+ robos? · reinado/);assert.equal(row.score,seat.score);assert.ok(seat.longestHoldMs<=seat.carryMs);
 const pre=roomFor('crown',false);pre.players.splice(1);playerLeft(pre,at+200);assert.equal(roomProgress(snapshot(pre,'a',at+200)),null);
 const playing=roomFor('crown',false);playing.players.splice(1);playerLeft(playing,playing.rush.startAt+1500);const outcome=roomProgress(snapshot(playing,'a',playing.rush.startAt+1500));assert.equal(outcome.win,null);assert.match(outcome.detail,/abandono/);
});

test('Node crown: ten real clients, simultaneous steal, reconnect, departure and shared results',async t=>{
 let now=at;
 const game=createGameServer({clock:()=>now});await new Promise(res=>game.server.listen(0,'127.0.0.1',res));t.after(()=>game.close());
 const base='http://127.0.0.1:'+game.server.address().port+'/api/';
 const post=async(route,data,token,expected=200)=>{const res=await fetch(base+route,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(data)}),d=await res.json();assert.equal(res.status,expected,d.error);return d};
 const read=async(token,expected=200)=>{const res=await fetch(base+'state',{headers:{authorization:'Bearer '+token}});assert.equal(res.status,expected);return (await res.json()).state};
 const host=await post('create',{name:'Corona A',settings:{mode:'crown'}},null,201),clients=[host];
 for(let i=1;i<10;i++)clients.push(await post('join',{name:'Corona '+i,code:host.state.code}));
 await post('join',{name:'Corona extra',code:host.state.code},null,400);
 for(const p of clients.slice(1))await post('action',{type:'ready',ready:true},p.token);
 const start=await post('action',{type:'start'},host.token),round=start.state.rush.roundId,room=game.rooms.get(host.state.code),g=room.rush;
 const client=id=>clients.find(p=>p.state.me===id);
 const initial=await Promise.all(clients.map(p=>read(p.token)));
 assert.ok(initial.every(s=>s.rush.arenaTheme===g.arenaTheme&&s.rush.startAt===g.startAt&&s.rush.players.length===10&&s.rush.holder===g.holder));
 const old=g.players.find(p=>p.id===g.holder),[a,b]=g.players.filter(p=>p!==old);
 old.x=5;old.y=5;a.x=6.4;a.y=5;b.x=5;b.y=6.4;
 for(const [i,p] of g.players.filter(p=>p!==old&&p!==a&&p!==b).entries()){p.x=8+(i%3)*.7;p.y=1+(i%3)*.7}
 now=g.startAt+1300;
 await Promise.all([a,b].map(p=>post('action',{type:'rush',roundId:round,input:{kind:'special'}},client(p.id).token)));
 assert.equal(g.crownChanges,1);assert.ok([a.id,b.id].includes(g.holder));assert.equal(a.steals+b.steals,1);
 const winner=g.players.find(p=>p.id===g.holder),before=winner.carryMs;
 now+=1100;await post('action',{type:'rush',roundId:round,input:{kind:'move',dx:0,dy:0}},client(winner.id).token);
 assert.ok(winner.carryMs>=before+1000);assert.equal(g.holder,winner.id);
 const resume=clients.find(p=>p.state.me!==winner.id&&p.state.me!==host.state.me);
 room.players.find(p=>p.id===resume.state.me).connected=false;
 const recovered=await read(resume.token);assert.equal(recovered.rush.holder,winner.id);assert.equal(recovered.rush.roundId,round);
 await post('action',{type:'rush',roundId:'stale',input:{kind:'move',dx:1,dy:0}},resume.token,400);
 now+=200;await post('action',{type:'leave'},client(winner.id).token);await read(client(winner.id).token,401);
 const others=clients.filter(p=>p.state.me!==winner.id),snapshots=await Promise.all(others.map(p=>read(p.token)));
 assert.ok(snapshots.every(s=>s.rush.holder===g.holder&&s.rush.holder!==winner.id&&s.rush.ranking.length===9));
 now=g.endAt+100;await new Promise(r=>setTimeout(r,250));
 const results=await Promise.all(others.map(p=>read(p.token)));
 assert.ok(results.every(s=>s.phase==='results'&&JSON.stringify(s.rush.ranking)===JSON.stringify(results[0].rush.ranking)));
 assert.ok(results[0].rush.winners.every(id=>id!==winner.id));assert.ok(g.players.reduce((sum,p)=>sum+p.carryMs,0)<=90000);
 for(const result of results)assert.ok(roomProgress(result).completed);
});

test('crown map selection defaults random, rejects unknown IDs and is shared on start',()=>{
 assert.equal(validSettings({mode:'crown',crownMap:'__proto__'}).crownMap,undefined);
 for(const chosen of ['palace','garden','moon']){
  const room=createMatch({code:'ABCDE',seed:123,settings:validSettings({mode:'crown',crownMap:chosen})});
  addPlayer(room,{id:'a',name:'A'},at);addPlayer(room,{id:'b',name:'B'},at);begin(room,at);
  assert.equal(room.rush.arenaTheme,chosen);assert.equal(snapshot(room,'a',at).rush.arenaTheme,snapshot(room,'b',at).rush.arenaTheme);
 }
});

test('crown host alone can choose a map before start; invalid changes and live settings cannot desynchronize guests',async t=>{
 let now=at;const game=createGameServer({clock:()=>now});await new Promise(res=>game.server.listen(0,'127.0.0.1',res));t.after(()=>game.close());
 const base='http://127.0.0.1:'+game.server.address().port+'/api/';
 const post=async(route,data,token,status=200)=>{const res=await fetch(base+route,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(data)}),out=await res.json();assert.equal(res.status,status,out.error);return out};
 const get=async token=>(await (await fetch(base+'state',{headers:{authorization:'Bearer '+token}})).json()).state;
 const host=await post('create',{name:'QA anfitrión',settings:{mode:'crown',crownMap:'garden'}},null,201);
 const guest=await post('join',{name:'QA invitado',code:host.state.code});
 await post('action',{type:'settings',settings:{mode:'crown',crownMap:'palace'}},guest.token,403);
 assert.equal((await get(host.token)).settings.crownMap,'garden');
 await post('action',{type:'settings',settings:{mode:'crown',crownMap:'__proto__'}},host.token);
 assert.equal((await get(guest.token)).settings.crownMap,'garden');
 await post('action',{type:'settings',settings:{mode:'crown',crownMap:'moon'}},host.token);
 assert.equal((await get(guest.token)).settings.crownMap,'moon');
 await post('action',{type:'start'},host.token,400);
 await post('action',{type:'ready',ready:true},guest.token);
 const started=await post('action',{type:'start',settings:{mode:'crown',crownMap:'palace'}},host.token);
 assert.equal(started.state.rush.arenaTheme,'palace');assert.equal((await get(guest.token)).rush.arenaTheme,'palace');
 await post('action',{type:'settings',settings:{mode:'crown',crownMap:'garden'}},host.token,400);
 assert.equal((await get(guest.token)).rush.arenaTheme,'palace');
 now=started.state.rush.endAt+100;await new Promise(r=>setTimeout(r,250));
 const a=await get(host.token),b=await get(guest.token);
 assert.equal(a.phase,'results');assert.deepEqual(a.rush.ranking,b.rush.ranking);
 assert.equal(a.rush.players.reduce((n,p)=>n+p.carryMs,0),90000);
});

test('floor Node: ten clients share board, jump across hole, simultaneous falls, reconnect, no departed winner',async t=>{
 let now=at;const game=createGameServer({clock:()=>now});await new Promise(res=>game.server.listen(0,'127.0.0.1',res));t.after(()=>game.close());
 const base='http://127.0.0.1:'+game.server.address().port+'/api/';
 const post=async(route,data,token,status=200)=>{const res=await fetch(base+route,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(data)}),out=await res.json();assert.equal(res.status,status,out.error);return out};
 const read=async(token,status=200)=>{const res=await fetch(base+'state',{headers:{authorization:'Bearer '+token}});assert.equal(res.status,status);return (await res.json()).state};
 const host=await post('create',{name:'Piso host',settings:{mode:'floor',floorMap:'lava'}},null,201),clients=[host];
 for(let i=1;i<10;i++)clients.push(await post('join',{name:'Piso '+i,code:host.state.code}));
 await post('join',{name:'Extra',code:host.state.code},null,400);
 await Promise.all(clients.slice(1).map(c=>post('action',{type:'ready',ready:true},c.token)));
 const start=(await post('action',{type:'start'},host.token)).state,room=game.rooms.get(host.state.code),g=room.rush,round=start.rush.roundId;
 assert.equal(g.size,19);assert.equal(g.arenaTheme,'lava');
 const a=g.players[0],b=g.players[1],c=g.players[2];a.x=5.5;a.y=5.5;
 // Place two other players at distinct holes to verify same-tick falls.
 b.x=1.5;b.y=1.5;c.x=3.5;c.y=3.5;g.tiles[5*g.size+6]=-1;
 now=g.startAt;
 await post('action',{type:'rush',roundId:round,input:{kind:'move',dx:1,dy:0}},host.token);
 await post('action',{type:'rush',roundId:round,input:{kind:'special'}},host.token);
 g.tiles[g.size+1]=-1;g.tiles[3*g.size+3]=-1;
 now+=600;await post('action',{type:'rush',roundId:round,input:{kind:'move',dx:0,dy:0}},host.token);
 assert.ok(a.x>7&&a.safeLandings===1&&!a.eliminated);assert.ok(b.eliminated&&c.eliminated);
 assert.equal(b.eliminatedAt,c.eliminatedAt);assert.ok(g.recentEvents.filter(e=>e.kind==='fall').length>=2);
 const d=clients[3];room.players.find(p=>p.id===d.state.me).connected=false;
 const recovered=await read(d.token);assert.equal(recovered.rush.roundId,round);assert.equal(recovered.rush.arenaTheme,'lava');
 await post('action',{type:'rush',roundId:'stale',input:{kind:'move',dx:1,dy:0}},d.token,400);
 await post('action',{type:'settings',settings:{mode:'floor',floorMap:'galaxy'}},host.token,400);
 await post('action',{type:'leave'},host.token);await read(host.token,401);
 const guests=clients.slice(1),shots=await Promise.all(guests.map(q=>read(q.token)));
 assert.ok(shots.every(s=>s.rush.arenaTheme==='lava'&&JSON.stringify(s.rush.tiles)===JSON.stringify(shots[0].rush.tiles)));
 now=g.endAt+100;await new Promise(r=>setTimeout(r,250));
 const results=await Promise.all(guests.map(q=>read(q.token)));
 assert.ok(results.every(s=>s.phase==='results'&&JSON.stringify(s.rush.ranking)===JSON.stringify(results[0].rush.ranking)));
 assert.ok(results[0].rush.winners.every(id=>id!==a.id));assert.ok(results[0].rush.ranking.every(p=>p.id!==a.id));
 for(const result of results)assert.ok(roomProgress(result)?.completed);
});

test('floor forfeit and history do not award manufactured victories',()=>{
 const early=roomFor('floor',false);early.players.splice(1);playerLeft(early,at+200);
 assert.equal(roomProgress(snapshot(early,'a',at+200)),null);
 const active=roomFor('floor',false),t=active.rush.startAt+1600;active.players.splice(1);playerLeft(active,t);
 const row=roomProgress(snapshot(active,'a',t));assert.ok(row);assert.equal(row.win,null);assert.match(row.detail,/abandono/);
 const solo=roomFor('floor',true),g=solo.rush;for(let t=g.startAt;t<=g.endAt&&!g.finished;t+=100)tick(solo,t);
 const final=roomProgress(snapshot(solo,'a',g.finishedAt));assert.ok(final.completed);assert.match(final.detail,/s en pie · \d+ losetas? · \d+ aterrizajes?/);
});
