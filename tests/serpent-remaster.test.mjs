import test from 'node:test';
import assert from 'node:assert/strict';
import {SERPENT_MAPS,SERPENT_SPEEDS,createSerpentMatch,advanceSerpent,queueSerpent,serpentDelay,serpentScore,createSerpentOnline,tickSerpentOnline,inputSerpentOnline,publicSerpent,forfeitSerpent,mirroredSerpentDirection} from '../arcade/serpent-modern.mjs';
import {serpentInterpolatedCell,paintSerpentFloor,paintSerpentBoard} from '../arcade/serpent-art.mjs';
import {createMatch,addPlayer,begin,snapshot,gameAction,tick,playerLeft,validSettings} from '../arcade/engine.mjs';
import {roomProgress} from '../arcade/progress.mjs';
import {normalizeSerpentStats,serpentAchievementMedals} from '../arcade/serpent-progress.mjs';
import {progressGameMedals,gameMedals} from '../arcade/levels.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
const seats=[{id:'a',name:'Azul'},{id:'b',name:'Rojo'}],at=1000,end=121000;
const duel=(theme='neon',speed='normal')=>createSerpentOnline('snake-online',seats,42,at,end,{theme,speed});
const bytes=g=>JSON.stringify(g);
const cells=m=>m.board.snakes.flatMap(s=>s.body);
const invariant=m=>{
 const b=m.board,wall=b.snakes[0].walls;assert.deepEqual(wall,b.snakes[1].walls);
 assert.ok(wall.length<=48&&new Set(wall).size===wall.length);assert.ok(wall.every(k=>k>=0&&k<384));
 assert.ok(b.fruits.length<=6&&new Set(b.fruits).size===b.fruits.length);assert.ok(b.fruits.every(k=>k>=0&&k<384&&!wall.includes(k)&&!cells(m).includes(k)));
 assert.ok(wall.every(k=>wall.includes(383-k)));assert.ok(cells(m).every(k=>k>=0&&k<384));assert.ok(m.lives.every(n=>n>=0&&n<=3));
 assert.equal(m.gold.reduce((a,b)=>a+b,0)<=m.food.reduce((a,b)=>a+b,0),true);
};
test('three maps, three speed presets; initial six fruits and every wall are centrally symmetric',()=>{
 assert.equal(Object.keys(SERPENT_MAPS).length,3);assert.equal(Object.keys(SERPENT_SPEEDS).length,3);
 for(const theme of Object.keys(SERPENT_MAPS))for(const speed of Object.keys(SERPENT_SPEEDS)){
  const m=createSerpentMatch(2,theme,speed);invariant(m);assert.equal(m.board.fruits.length,6);assert.ok(m.board.fruits.every(x=>m.board.fruits.includes(383-x)));
  assert.deepEqual(m.lives,[3,3]);assert.deepEqual(m.food,[0,0]);assert.equal(m.board.snakes[0].mode,SERPENT_MAPS[theme].wrap?'wrap':'classic');
  assert.equal(serpentDelay(m),SERPENT_SPEEDS[speed].delay);
 }
 assert.deepEqual(validSettings({mode:'snake-online',snakeMap:'ruins',snakeSpeed:'turbo'}),{snakeMap:'ruins',snakeSpeed:'turbo',mode:'snake-online'});
 assert.deepEqual(validSettings({mode:'snake-online',snakeMap:'<x>',snakeSpeed:99}),{mode:'snake-online'});
});
test('server sequence and life epoch reject stale and replayed turns, prevent reverse and bound queue',()=>{
 const g=duel();tickSerpentOnline(g,at);
 const send=(dir,seq=g.match.turnSeq[0],epoch=g.match.epoch)=>inputSerpentOnline(g,'a',{kind:'turn',dir,seq,epoch,step:g.match.steps},at+100);
 assert.equal(send(3),false);assert.equal(send(1),false);assert.equal(g.match.turnSeq[0],0);
 assert.equal(send(0),true);assert.throws(()=>send(1,0,0),/antiguo/);assert.equal(send(3),true);
 assert.equal(send(2),false);assert.equal(g.match.board.snakes[0].queue.length,2);
 assert.throws(()=>send(0,2,99),/antiguo/);
 assert.throws(()=>inputSerpentOnline(g,'b',{kind:'turn',dir:0},at+100),/Actualiza/);
 assert.throws(()=>inputSerpentOnline(g,'stranger',{kind:'turn',dir:0,seq:0,epoch:0,step:0},at+100),/participas/);
 assert.throws(()=>send(1.1),/Dirección/);
 tickSerpentOnline(g,g.next);assert.equal(g.match.board.snakes[0].dir,0);assert.equal(g.match.board.snakes[0].queue.length,1);
 const publicA=publicSerpent(g,'a'),publicB=publicSerpent(g,'b');
 assert.equal(publicA.my.seq,2);assert.equal(publicB.my.seq,0);assert.equal(publicB.my.dir,3);assert.doesNotMatch(JSON.stringify(publicB),/"rng"|"queue"|"turnSeq"/);
});
test('simultaneous head-to-head, head swaps, tails move unless eating; surviving same-step fruit is credited',()=>{
 let m=createSerpentMatch(42),s=m.board.snakes;
 s[0].body=[100,99,98,97];s[0].dir=1;s[1].body=[102,103,104,105];s[1].dir=3;
 advanceSerpent(m);assert.deepEqual(m.hit,[0,1]);assert.deepEqual(m.lives,[2,2]);assert.equal(m.epoch,1);
 m=createSerpentMatch(42);s=m.board.snakes;s[0].body=[100,99];s[0].dir=1;s[1].body=[101,102];s[1].dir=3;advanceSerpent(m);assert.deepEqual(m.hit,[0,1]);
 m=createSerpentMatch(42);s=m.board.snakes;s[0].body=[23,22,21,20];s[0].dir=1;s[1].body=[100,101,102,103];s[1].dir=3;m.board.fruits=[99,57,326,182,201,155];m.board.fruitKinds={99:'gold'};
 advanceSerpent(m);assert.deepEqual(m.hit,[0]);assert.deepEqual(m.food,[0,1]);assert.deepEqual(m.gold,[0,1]);assert.equal(serpentScore(m,1),130);assert.equal(m.longest[1],5);invariant(m);
 m=createSerpentMatch(42);s=m.board.snakes;s[0].body=[100,99];s[0].dir=1;s[1].body=[77,78,101];s[1].dir=0;m.board.fruits=[155,228,57,326,182,201];advanceSerpent(m);assert.deepEqual(m.hit,[]);assert.equal(m.board.snakes[0].body[0],101);
});
test('wrap crosses boundary, classic collides; gold threshold cannot skip when both eat simultaneously',()=>{
 for(const [theme,wrap] of [['neon',false],['oasis',true]]){
  const m=createSerpentMatch(8,theme),s=m.board.snakes;s[0].body=[23,22,21];s[0].dir=1;s[1].body=[234,235,236];s[1].dir=3;advanceSerpent(m);
  assert.equal(m.hit.includes(0),!wrap);if(wrap)assert.equal(s[0].body[0],0);
 }
 const m=createSerpentMatch(42);m.totalFruits=4;m.food=[2,2];m.fruitPoints=[20,20];
 m.board.snakes[0].body=[149,148,147,146];m.board.snakes[1].body=[234,235,236,237];m.board.fruits=[150,233,57,326,182,201];m.board.fruitKinds={};
 advanceSerpent(m);assert.equal(m.totalFruits,6);assert.equal(m.board.fruits.length,6);assert.equal(Object.values(m.board.fruitKinds).filter(x=>x==='gold').length,1);assert.equal(m.goldSpawnedAt,5);invariant(m);
});
test('warning gives three moves notice, cannot spawn over a fruit, snake or start lane; mirrored rocks persist life reset',()=>{
 const m=createSerpentMatch(9,'oasis');
 for(let i=0;i<18;i++)advanceSerpent(m);
 assert.ok(m.warning);assert.equal(m.warning.atStep,m.steps+3);const spots=[...m.warning.cells];assert.equal(spots[1],383-spots[0]);assert.ok(spots.every(x=>!m.board.snakes[0].walls.includes(x)));
 // Occupy one telegraphed cell with a fruit, so it must cancel instead of crushing anyone.
 m.board.fruits[0]=spots[0];m.board.fruitKinds[spots[0]]='normal';
 for(let i=0;i<3;i++)advanceSerpent(m);assert.ok(spots.every(k=>!m.board.snakes[0].walls.includes(k)));assert.ok(m.events.some(e=>e.type==='wall-cancel')||m.hit.length);
 const n=createSerpentMatch(12,'oasis');for(let i=0;i<24;i++)advanceSerpent(n);assert.ok(n.landedObstacles>=0);
 const walls=[...n.board.snakes[0].walls];n.board.snakes[0].body=[100,99];n.board.snakes[1].body=[102,103];n.board.snakes[0].dir=1;n.board.snakes[1].dir=3;
 advanceSerpent(n);assert.deepEqual(n.board.snakes[0].walls,walls);invariant(n);
});
test('three collisions, second chance countdown, exact 120 second finish and no fabricated victory',()=>{
 const g=duel();tickSerpentOnline(g,at);assert.equal(g.match.steps,0);
 while(!g.finished)tickSerpentOnline(g,g.next);
 assert.deepEqual(g.match.lives,[0,0]);assert.deepEqual(g.winners,['a','b']);assert.equal(g.endReason,'vidas');assert.ok(g.endedAt<g.endAt);
 const h=duel('oasis');h.endAt=at+50;h.match.fruitPoints=[20,10];tickSerpentOnline(h,h.endAt);assert.equal(h.endReason,'tiempo');assert.deepEqual(h.winners,['a']);assert.equal(h.endedAt,h.endAt);
 const f=duel();forfeitSerpent(f,at+300);assert.equal(f.endReason,'abandono');assert.deepEqual(f.winners,[]);assert.equal(f.match.ended,true);
});
test('state reserialization preserves exact deterministic RNG, timings, moves and hazards under different poll cadences',()=>{
 const a=duel('oasis'),b=duel('oasis');let c=JSON.parse(bytes(a));
 for(let i=1;i<140;i++){const t=at+i*175;tickSerpentOnline(a,t);if(i%5===0){tickSerpentOnline(b,t);c=JSON.parse(bytes(c));tickSerpentOnline(c,t);assert.equal(bytes(a),bytes(b));assert.equal(bytes(a),bytes(c));}}
 assert.equal(a.match.rng,b.match.rng);
});
test('modern engine uses map/speed, private metrics and interrupted no-win, old rush behavior maintained',()=>{
 const room=createMatch({code:'ABCDE',seed:1,settings:{mode:'snake-online',snakeMap:'oasis',snakeSpeed:'turbo'}});
 for(const p of seats)addPlayer(room,p,at);begin(room,at);const start=room.rush.startAt;
 tick(room,start+300);const st=snapshot(room,'a',start+300);assert.equal(st.rush.serpentRules,2);assert.equal(st.rush.match.theme,'oasis');assert.equal(st.rush.match.speed,'turbo');
 gameAction(room,room.players[0],{type:'rush',roundId:st.rush.roundId,input:{kind:'turn',dir:0,epoch:st.rush.my.epoch,seq:st.rush.my.seq,step:st.rush.match.steps}},start+301);
 room.players.splice(1);playerLeft(room,start+350);
 const done=snapshot(room,'a',start+350),progress=roomProgress(done,start+350);assert.equal(done.phase,'results');assert.deepEqual(done.rush.winners,[]);assert.equal(done.rush.endReason,'abandono');assert.equal(progress.completed,false);assert.equal(progress.serpentStats.forfeit,true);assert.equal(progress.win,null);
});
test('structured progress/medals merge safely, publish aggregate only and never award for interrupted duel',()=>{
 const seed={mode:'snake-online',id:'one',date:1000,kind:'online',completed:true,final:true,score:350,win:true,total:1,serpentStats:{rules:2,theme:'neon',speed:'normal',food:14,gold:3,lives:3,length:18,steps:80,walls:6,forfeit:false,privateBallot:'hidden'}};
 const rows=[seed,{...seed,id:'two',serpentStats:{...seed.serpentStats,theme:'ruins'}},{...seed,id:'three',serpentStats:{...seed.serpentStats,theme:'oasis'}},{...seed,id:'four',completed:false,serpentStats:{...seed.serpentStats,food:999,forfeit:true}}];
 const merged=mergeProfileRows([],rows,2000),g=profileSummary(merged,true).bestGames[0];assert.equal(g.serpentBestFood,14);assert.equal(g.serpentGold,9);assert.equal(g.serpentMapCount,3);assert.equal(g.serpentFlawless,true);assert.ok(!Object.hasOwn(g,'serpentMaps'));assert.doesNotMatch(JSON.stringify(g),/hidden|privateBallot/);
 assert.equal(serpentAchievementMedals(progressGameMedals(merged)[0]).length,4);assert.ok(gameMedals(g).some(p=>p.name.includes('Escamas')));
 const old={...seed};delete old.serpentStats;assert.deepEqual(mergeCloudRows([old],merged).find(x=>x.id==='one').serpentStats,normalizeSerpentStats(seed.serpentStats));
});
test('art draws safe bounded interpolation, wrap snaps instead of crossing screen and every arena can render',()=>{
 assert.deepEqual(serpentInterpolatedCell(100,101,.5,false),[4.5,4]);assert.deepEqual(serpentInterpolatedCell(23,0,.4,true),[0,0]);assert.deepEqual(serpentInterpolatedCell(100,300,.5,false),[12,12]);
 const ops=[],c=new Proxy({}, {get:(t,k)=>t[k]??((...args)=>{assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)));ops.push(k)}),set:(t,k,v)=>{t[k]=v;return true}});
 for(const theme of Object.keys(SERPENT_MAPS)){let m=createSerpentMatch(42,theme);paintSerpentFloor(c,theme);const prior=JSON.parse(bytes(m));advanceSerpent(m);paintSerpentBoard(c,m,{previous:prior,alpha:.4,phase:.7});paintSerpentBoard(c,m,{reduced:true});}
 assert.ok(ops.includes('arc')&&ops.includes('rotate')&&ops.includes('strokeRect'));
});

import {createGameServer} from '../server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';
import {onlinePair,pairTick,pairInput,pairPublic} from '../arcade/serpent.mjs';
const input=(state,dir)=>({type:'rush',roundId:state.roundId,input:{kind:'turn',dir,seq:state.my.seq,epoch:state.my.epoch,step:state.match.steps}});
async function roomDuel(call,theme='oasis',speed='normal'){
 const a=await call('create',{name:'Azul QA',settings:{mode:'snake-online',snakeMap:theme,snakeSpeed:speed}},null,201),b=await call('join',{name:'Rojo QA',code:a.state.code});
 await call('join',{name:'Tercero',code:a.state.code},null,400);
 await call('action',{type:'ready',ready:true},b.token);const start=(await call('action',{type:'start'},a.token)).state;return {a,b,start};
}
async function runTransport(call,set){
 const {a,b,start}=await roomDuel(call),at=start.rush.startAt;
 assert.equal(start.rush.serpentRules,2);assert.equal(start.rush.match.theme,'oasis');assert.equal(start.rush.endAt-at,120000);
 await call('action',input(start.rush,0),a.token,400);
 await set(at+80);
 let sa=(await call('state',null,a.token)).state.rush,sb=(await call('state',null,b.token)).state.rush;
 const [ra,rb]=await Promise.all([call('action',input(sa,0),a.token),call('action',input(sb,2),b.token)]);
 assert.equal(ra.state.rush.my.seq,1);assert.equal(rb.state.rush.my.seq,1);
 await call('action',input(sa,0),a.token,400);
 await set(at+310);sa=(await call('state',null,a.token)).state.rush;sb=(await call('state',null,b.token)).state.rush;
 assert.deepEqual(sa.match.board.snakes.map(s=>[s.body[0],s.dir]),sb.match.board.snakes.map(s=>[s.body[0],s.dir]));
 assert.equal(sa.match.board.snakes[0].dir,0);assert.equal(sb.match.board.snakes[1].dir,2);
 assert.equal(sa.my.queued,0);assert.equal(sb.my.queued,0);assert.doesNotMatch(bytes(sa),/"rng"|"queue"|"turnSeq"/);
 // Reconnection state retains direction, epoch and last accepted sequence.
 let resumed=(await call('state',null,a.token)).state.rush;assert.deepEqual(resumed.my,sa.my);
 await call('action',input(sa,1),a.token);
 await set(at+1800);
 sa=(await call('state',null,a.token)).state.rush;sb=(await call('state',null,b.token)).state.rush;
 assert.deepEqual(sa.match.board,sb.match.board);assert.equal(sa.seq,sb.seq);
 await call('action',{type:'leave'},b.token);const final=(await call('state',null,a.token)).state;
 assert.equal(final.phase,'results');assert.equal(final.rush.endReason,'abandono');assert.deepEqual(final.rush.winners,[]);assert.equal(roomProgress(final).completed,false);
 await call('action',{type:'replay'},a.token);assert.equal((await call('state',null,a.token)).state.phase,'lobby');
}
test('Node real HTTP: two players, independent turns, stale rejects, same board, reconnect, forfeit and replay',async t=>{
 let now=100000;const app=createGameServer({clock:()=>now});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.server.address().port+'/api/';
 async function call(path,body,token,status=200){const res=await fetch(base+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 await runTransport(call,async v=>{now=v;await new Promise(r=>setTimeout(r,240))});
});
function d1(){
 const sql=new DatabaseSync(':memory:');
 for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
 let now=100000,clash=false,retries=0,delay=0;
 const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>{if(clash&&query.startsWith('UPDATE game_rooms SET revision')){clash=false;retries++;now+=delay;return {meta:{changes:0}}}return {meta:st.run(...args)}}}}}}};
 const ip='192.0.2.'+(Math.floor(Math.random()*90)+100);
 async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip,...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 return {sql,call,set:v=>now=v,force:ms=>{clash=true;delay=ms},retries:()=>retries};
}
test('D1 SQLite semantics: same deterministic state for both clients and concurrent turns',async()=>{
 const d=d1();try{await runTransport(d.call,d.set)}finally{d.sql.close()}
});
test('D1 forced CAS retry does not duplicate turn or random effects; persisted legacy active room keeps previous shape',async()=>{
 const d=d1(),{sql,call}=d;
 try{
 const {a,b,start}=await roomDuel(call,'neon','normal'),code=a.state.code,at=start.rush.startAt;
 d.set(at+50);const s=(await call('state',null,a.token)).state.rush;d.force(30);
 const reply=await call('action',input(s,0),a.token);assert.equal(d.retries(),1);assert.equal(reply.state.rush.my.seq,1);
 const stored=JSON.parse(sql.prepare('SELECT payload FROM game_rooms WHERE code=?').get(code).payload);assert.equal(stored.rush.match.board.snakes[0].queue.length,1);
 const old=onlinePair('snake-online',stored.players,stored.seed,stored.rush.startAt,stored.rush.endAt);old.roundId=stored.rush.roundId;stored.rush=old;
 sql.prepare('UPDATE game_rooms SET payload=? WHERE code=?').run(JSON.stringify(stored),code);
 d.set(at+350);const legacy=(await call('state',null,a.token)).state.rush;assert.notEqual(legacy.serpentRules,2);assert.equal(legacy.my,undefined);
 await call('action',{type:'rush',roundId:legacy.roundId,input:{kind:'turn',dir:0}},a.token);
 d.set(at+120001);const done=(await call('state',null,a.token)).state;assert.equal(done.phase,'results');
 await call('action',{type:'replay'},a.token);await call('action',{type:'ready',ready:true},b.token);
 const next=(await call('action',{type:'start'},a.token)).state;assert.equal(next.rush.serpentRules,2);assert.equal(next.rush.my.seq,0);
 }finally{sql.close()}
});
test('2000 malformed or stale directions leave state, RNG and score intact',()=>{
 const g=duel(),before=bytes(g);for(let i=0;i<2000;i++){
  const payload=[{kind:'turn',dir:99,seq:0,epoch:0,step:0},{kind:'turn',dir:'0',seq:0,epoch:0,step:0},{kind:'turn',dir:0,seq:i+1,epoch:0,step:0},{kind:'turn',dir:0,seq:0,epoch:i+1,step:0},{kind:'other',dir:0,seq:0,epoch:0,step:0},{kind:'turn',dir:0,seq:0,epoch:0,step:i+1}][i%6];
  assert.throws(()=>inputSerpentOnline(g,'a',payload,at+100))
 }
 assert.equal(bytes(g),before);
});

test('CAS delay crossing an already-resolved step rejects the stale turn without backdating the snake',async()=>{
 const d=d1();try{
  const {a,start}=await roomDuel(d.call,'neon','normal'),at=start.rush.startAt;
  d.set(at+50);const s=(await d.call('state',null,a.token)).state.rush;
  assert.equal(s.match.steps,0);d.force(350);
  await d.call('action',input(s,0),a.token,400);
  const fresh=(await d.call('state',null,a.token)).state.rush;
  assert.equal(d.retries(),1);assert.equal(fresh.match.steps,1);assert.equal(fresh.my.dir,1);assert.equal(fresh.my.seq,0);
  const retry=await d.call('action',input(fresh,0),a.token);assert.equal(retry.state.rush.my.seq,1);
 }finally{d.sql.close()}
});
test('local portrait mirror is 180 degrees only for red; PC and landscape arrows keep world directions',()=>{
 for(let d=0;d<4;d++){assert.equal(mirroredSerpentDirection(d,0,true),d);assert.equal(mirroredSerpentDirection(d,1,true),(d+2)%4);assert.equal(mirroredSerpentDirection(d,1,false),d)}
});

import {createHash} from 'node:crypto';
import {matchSnake,movePair} from '../arcade/serpent.mjs';
import {turnSnake} from '../arcade/snake.mjs';
test('v55 golden digest: 600 old match sequences across classic/wrap/maze are unchanged',()=>{
 const hash=createHash('sha256');
 function random(seed){let x=seed>>>0;return()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)}
 for(const mode of ['classic','wrap','maze'])for(let i=0;i<200;i++){const r=random(i+1),m=matchSnake(mode);for(let j=0;j<60&&!m.ended;j++){for(const s of m.board.snakes)if(r()<.35)turnSnake(s,Math.floor(r()*4));movePair(m,r);hash.update(bytes(m));}}
 assert.equal(hash.digest('hex'),'df8d754370f239927e995eadd53a703342752ddc10d0a2abe331e3200f37cc1a');
});
test('online payload bounded, no RNG/private queue, board never exposed outside 384 cells',()=>{
 const g=duel('oasis','turbo');let max=0;while(!g.finished){tickSerpentOnline(g,Math.min(g.next,g.endAt));const p=publicSerpent(g,'a');max=Math.max(max,bytes(p).length);assert.ok(p.match.events.length<=10);assert.ok(p.match.board.snakes.every(s=>s.body.length<=384));assert.doesNotMatch(bytes(p),/"rng"|"queue"|"turnSeq"/)}
 assert.ok(max<14000);assert.ok(bytes(g).length<16000);
});

test('golden fruit appears at a balanced distance and survives a life reset if nobody collects it',()=>{
 const dist=(a,b,wrap)=>{let x=Math.abs(a%24-b%24),y=Math.abs(Math.floor(a/24)-Math.floor(b/24));if(wrap){x=Math.min(x,24-x);y=Math.min(y,16-y)}return x+y};
 for(let i=0;i<300;i++){
  const m=createSerpentMatch(i,'neon');m.totalFruits=4;m.food=[2,2];m.fruitPoints=[20,20];
  m.board.fruits=[150,233,57,326,182,201];m.board.fruitKinds={};advanceSerpent(m);
  let gold=m.board.fruits.find(k=>m.board.fruitKinds[k]==='gold');assert.ok(Number.isInteger(gold));const [a,b]=m.board.snakes.map(s=>s.body[0]);
  assert.ok(Math.abs(dist(gold,a,false)-dist(gold,b,false))<=2);
  m.board.snakes[0].body=[100,99];m.board.snakes[1].body=[102,103];m.board.snakes[0].dir=1;m.board.snakes[1].dir=3;advanceSerpent(m);
  assert.equal(m.epoch,1);gold=m.board.fruits.find(k=>m.board.fruitKinds[k]==='gold');assert.ok(Number.isInteger(gold));assert.equal(m.board.fruits.length,6);invariant(m);
 }
});

test('obstacles never disconnect even one free cell; 120 seeded runs across all arenas',()=>{
 function reachable(walls,wrap){const blocked=new Set(walls),q=[149],seen=new Set(q);for(let pos=0;pos<q.length;pos++){const k=q[pos],x=k%24,y=Math.floor(k/24);for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){let a=x+dx,b=y+dy;if(wrap){a=(a+24)%24;b=(b+16)%16}if(a<0||a>=24||b<0||b>=16)continue;const n=b*24+a;if(!blocked.has(n)&&!seen.has(n)){seen.add(n);q.push(n)}}}return seen.size===384-blocked.size}
 let hazards=0;
 for(const map of Object.keys(SERPENT_MAPS))for(let i=0;i<40;i++){
  const m=createSerpentMatch(i,map);let checked=-1;for(let step=0;step<140&&!m.ended;step++){const before=m.steps;advanceSerpent(m);assert.ok(m.steps>before);if(m.landedObstacles!==checked){checked=m.landedObstacles;assert.ok(reachable(m.board.snakes[0].walls,SERPENT_MAPS[map].wrap));}}
  hazards+=m.landedObstacles;
 }
 assert.ok(hazards>100);
});
test('tail occupied by an eating opponent is not incorrectly considered safe',()=>{
 const m=createSerpentMatch(42),s=m.board.snakes;
 s[0].body=[100,99];s[0].dir=1;s[1].body=[77,78,101];s[1].dir=0;m.board.fruits=[53,155,228,57,326,182];m.board.fruitKinds={};
 advanceSerpent(m);assert.deepEqual(m.hit,[0]);assert.equal(m.food[1],1);assert.equal(m.lives[0],2);assert.equal(m.lives[1],3);
});
test('actual last-life victor ranks first even when defeated player collected more points',()=>{
 const r=createMatch({code:'ABCDE',seed:1,settings:{mode:'snake-online'}});for(const p of seats)addPlayer(r,p,at);begin(r,at);const g=r.rush;
 g.match.lives=[1,1];g.match.fruitPoints=[220,10];g.match.food=[22,1];
 g.match.board.snakes[0].body=[23,22,21,20];g.match.board.snakes[0].dir=1;
 g.match.board.snakes[1].body=[234,235,236,237];g.match.board.snakes[1].dir=3;
 tick(r,g.next);const a=snapshot(r,'a',g.next),b=snapshot(r,'b',g.next);
 assert.equal(a.phase,'results');assert.deepEqual(a.rush.winners,['b']);assert.ok(a.players.find(p=>p.id==='a').score>b.players.find(p=>p.id==='b').score);
 assert.equal(a.rush.ranking[0].id,'b');assert.deepEqual(a.rush.ranking,b.rush.ranking);assert.equal(roomProgress(b).win,true);assert.equal(roomProgress(a).win,false);
});
