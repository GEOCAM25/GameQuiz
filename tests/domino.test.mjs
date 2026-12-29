import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,existsSync} from 'node:fs'
import {createMatch,addPlayer,begin,snapshot,gameAction,tick,validSettings,playerLeft} from '../arcade/engine.mjs'
import {dominoTiles,dominoDealSize,startDomino,dominoBotChoice,dominoLegal,DOMINO_TURN_MS} from '../arcade/domino.mjs'
import {roomProgress} from '../arcade/progress.mjs'

function match(max=6,count=4,solo=false){
 const room=createMatch({code:solo?'SOLO':'ABCDE',seed:9,settings:{mode:'domino',dominoMax:max,dominoSeats:count}});
 for(let i=0;i<(solo?1:count);i++)addPlayer(room,{id:i===0&&solo?'local':'p'+i,name:'Jugador '+i});
 return room;
}
function play(room,id,move,now=100){gameAction(room,room.players.find(p=>p.id===id),{type:'domino',seq:room.domino.seq,...move},now)}
test('doble 6, 9 y 10 contienen 28, 55 y 66 fichas únicas, con reparto, pozo y salida válidos',()=>{
 for(const max of [6,9,10]){
  const expected=(max+1)*(max+2)/2;assert.equal(dominoTiles(max).length,expected);
  for(const count of [2,3,4]){
   const room=match(max,count);startDomino(room,100,()=>.51);const g=room.domino;
   assert.equal(g.stock.length,expected-dominoDealSize(max)*count);
   assert.equal(new Set([...Object.values(g.hands).flat(),...g.stock].map(t=>t.id)).size,expected);
   const opening=Object.values(g.hands).flat().find(t=>t.id===g.opening);assert.ok(opening);
   const doubles=Object.values(g.hands).flat().filter(t=>t.a===t.b);
   assert.equal(opening.a+opening.b,doubles.length?2*Math.max(...doubles.map(t=>t.a)):Math.max(...Object.values(g.hands).flat().map(t=>t.a+t.b)));
   assert.equal(dominoLegal(g,g.turn).length,1);
   const s=snapshot(room,'p0',100).domino;
   assert.equal('hands'in s,false);assert.equal('stock'in s,false);
   assert.deepEqual(s.hand,g.hands.p0);assert.ok(s.seats.every(x=>!('pips'in x)));
  }
 }
 assert.deepEqual(validSettings({mode:'domino',dominoMax:'10',dominoSeats:'4'}),{mode:'domino',dominoMax:10,dominoSeats:4});
 assert.equal(validSettings({dominoMax:12}).dominoMax,undefined);
});
test('servidor solo acepta ficha propia, extremo válido, secuencia y turno correctos',()=>{
 const room=match(10,2);startDomino(room,100,()=>.51);const g=room.domino,first=g.turn,other=g.seats.find(s=>s.id!==first).id;
 assert.throws(()=>play(room,other,{kind:'play',tile:g.opening,side:'right'}),/turno/);
 assert.throws(()=>play(room,first,{kind:'draw'}),/jugar/);
 assert.throws(()=>play(room,first,{kind:'play',tile:g.opening,side:'left'}),/encaja/);
 assert.throws(()=>play(room,first,{kind:'play',tile:g.hands[other][0].id,side:'right'}),/encaja/);
 const seq=g.seq;play(room,first,{kind:'play',tile:g.opening,side:'right'});
 assert.equal(g.chain.length,1);assert.equal(g.turn,other);
 assert.throws(()=>gameAction(room,room.players.find(p=>p.id===other),{type:'domino',kind:'draw',seq},100),/turno/);
 assert.throws(()=>play(room,other,{kind:'pass'}),/jugar|robar/);
});
test('18 partidas completas contra estrategia CPU verifican orientación, bloqueos, final y progreso',()=>{
 for(const max of [6,9,10])for(const count of [2,3,4])for(const solo of [false,true]){
  const room=match(max,count,solo);let now=100;begin(room,now);const g=room.domino,me=room.players[0].id;
  for(let i=0;i<250&&room.phase==='domino';i++){
   const id=g.turn,seat=g.seats.find(s=>s.id===id),move=dominoBotChoice(g,id);
   if(seat.bot){now=Math.max(now+800,g.botAt);tick(room,now)}
   else play(room,id,move,++now);
   for(let j=1;j<g.chain.length;j++)assert.equal(g.chain[j-1].b,g.chain[j].a);
   const all=[...g.chain,...Object.values(g.hands).flat(),...g.stock].map(t=>t.id);
   assert.equal(new Set(all).size,dominoTiles(max).length);
  }
  assert.equal(room.phase,'results');assert.ok(g.finished&&g.reason);assert.ok(g.winner===null||g.seats.some(s=>s.id===g.winner));
  const progress=roomProgress(snapshot(room,me,now),now);
  assert.equal(progress.mode,'domino');assert.equal(progress.completed,true);assert.equal(progress.win,g.winner===null?null:g.winner===me);
 }
});
test('robo obligatorio y bloqueo con empate si todos pasan con los mismos puntos',()=>{
 const room=match(6,2);startDomino(room,100,()=>.51);const g=room.domino;
 g.turn='p0';g.chain=[{id:'3-3',a:3,b:3,by:'p1'}];g.hands={p0:[{id:'0-2',a:0,b:2}],p1:[{id:'1-1',a:1,b:1}]};g.stock=[{id:'0-0',a:0,b:0}];g.opening=null;
 assert.throws(()=>play(room,'p0',{kind:'pass'}),/robar/);play(room,'p0',{kind:'draw'});assert.equal(g.turn,'p0');assert.equal(g.stock.length,0);
 play(room,'p0',{kind:'pass'});play(room,'p1',{kind:'pass'});assert.equal(room.phase,'results');assert.equal(g.winner,null);assert.match(g.reason,/empate/);
});
test('tiempo agotado avanza con una jugada legal; si un rival sale el restante gana',()=>{
 const room=match(6,2);begin(room,100);const g=room.domino,seq=g.seq,turn=g.turn;tick(room,100+DOMINO_TURN_MS);assert.ok(g.seq>seq&&g.chain.length===1&&g.turn!==turn);
 room.players=room.players.filter(p=>p.id===turn);playerLeft(room,100+DOMINO_TURN_MS);assert.equal(room.phase,'results');assert.equal(g.winner,turn);
});
test('D1: cuatro jugadores, manos distintas y privadas, turno concurrente y revancha reales',{skip:!existsSync('hosting/rooms.mjs')||!existsSync('drizzle/0002_profile_names.sql')},async()=>{
 const {roomAPI}=await import('../hosting/rooms.mjs');
 const sql=new DatabaseSync(':memory:');for(const file of ['0000_game_rooms','0001_game_profiles','0002_profile_names'])sql.exec(readFileSync('drizzle/'+file+'.sql','utf8'));
 const db={prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}};
 let now=1000;
 async function api(path,body,auth,status=200){const res=await roomAPI(new Request('https://local.test/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.89',...(auth?{Authorization:'Bearer '+auth}:{})},body:body?JSON.stringify(body):undefined}),db,async()=>[],()=>now);const data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 const h=await api('create',{name:'Ana',settings:{mode:'domino',dominoMax:10}},null,201),code=h.state.code,users=[h];
 for(const name of ['Beto','Caro','Dani'])users.push(await api('join',{name,code}));
 await api('join',{name:'Extra',code},null,400);
 for(const p of users.slice(1))await api('action',{type:'ready',ready:true},p.token);
 const live=await api('action',{type:'start'},h.token);assert.equal(live.state.phase,'domino');
 const byId=new Map(users.map(x=>[x.state.me,x]));
 const initial=await Promise.all(users.map(x=>api('state',null,x.token)));assert.equal(new Set(initial.flatMap(x=>x.state.domino.hand.map(t=>t.id))).size,40);
 for(const x of initial){assert.equal(x.state.domino.hand.length,10);assert.equal(x.state.domino.stockCount,26);assert.equal(x.state.domino.hands,undefined);assert.equal(x.state.domino.stock,undefined)}
 const turn=live.state.domino.turn,token=byId.get(turn).token,first=(await api('state',null,token)).state.domino,opening=first.legal[0];assert.ok(opening);
 await api('action',{type:'domino',kind:'play',seq:first.seq,tile:opening.id,side:'right'},token);
 await api('action',{type:'domino',kind:'play',seq:first.seq,tile:opening.id,side:'right'},token,400);
 for(let i=0;i<240;i++){
  const st=(await api('state',null,h.token)).state;if(st.phase==='results')break;
  const turn=st.domino.turn,owner=byId.get(turn),p=(await api('state',null,owner.token)).state.domino,move=p.legal[0],action=move?{kind:'play',tile:move.id,side:move.sides[0]}:{kind:p.stockCount?'draw':'pass'};
  await api('action',{type:'domino',seq:p.seq,...action},owner.token);
 }
 assert.equal((await api('state',null,h.token)).state.phase,'results');const replay=await api('action',{type:'replay'},h.token);assert.equal(replay.state.domino,null);
});
