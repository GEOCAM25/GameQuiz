import test from 'node:test';
import assert from 'node:assert/strict';
import {CROSS_ROUTES,CROSS_PACES,CROSS_ROUTE_IDS,CROSS_V3_HOP,CROSS_V3_STEP,chooseCrossRoute,crossCourseV3,crossObstaclesV3,crossLandingSafe,crossPreview,createCrossV3,tickCrossV3,actionCrossV3,publicCrossV3,compareCrossRank,crossRaceRank,crossScore,finishCrossV3Early,crossPollInterval} from '../arcade/cross-modern.mjs';
import {createMatch,addPlayer,begin,snapshot,tick,gameAction,playerLeft,validSettings} from '../arcade/engine.mjs';
import {crossCourse,crossObstacles,createCross,tickCross,actionCross,publicCross} from '../arcade/rush-cross.mjs';
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs';
import {roomProgress} from '../arcade/progress.mjs';
import {normalizeCrossStats,crossAchievementMedals} from '../arcade/cross-progress.mjs';
import {progressGameMedals,gameMedals} from '../arcade/levels.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
const at=10000,end=at+60000,players=Array.from({length:30},(_,i)=>({id:'p'+i,name:'Corredor '+i,look:{character:'c'+i}}));
const game=(seed=9,route='boulevard',pace='normal',n=2)=>createCrossV3('cross',players.slice(0,n),seed,at,end,false,{route,pace});
const hop=(g,id,dir,now,seq=g.players.find(p=>p.id===id)?.moveSeq??0)=>actionCrossV3(g,id,{kind:'move',dir,seq},now);
function find(g,y,fn){for(let i=0;i<180;i++){const x=.25+i*.047;if(x>8.75)break;if(fn(x))return x}return null}
test('three routes and speeds: deterministic, 24 tramos, 3-4 lane hazards between refuges, distinct vehicles and no impossible gaps',()=>{
 assert.equal(CROSS_ROUTE_IDS.length,3);assert.equal(Object.keys(CROSS_PACES).length,3);
 const vehicle=new Set(),random=new Set();
 for(let seed=1;seed<=100;seed++){random.add(chooseCrossRoute(seed,'random'));for(const route of CROSS_ROUTE_IDS){
  const normal=crossCourseV3(seed,route,'normal'),slow=crossCourseV3(seed,route,'relax'),fast=crossCourseV3(seed,route,'turbo');assert.deepEqual(normal,crossCourseV3(seed,route,'normal'));assert.equal(normal.length,25);assert.equal(normal[0].type,'park');assert.equal(normal[24].type,'finish');
  let gaps=0;for(const [i,l] of normal.entries()){if(l.type==='park'||l.type==='finish')gaps=0;else{gaps++;assert.ok(gaps<=3);assert.ok(l.spacing-l.length>1.3);assert.ok(fast[i].speed>l.speed&&l.speed>slow[i].speed);assert.ok(Math.abs(l.dir)===1);vehicle.add(l.vehicle);assert.ok(crossObstaclesV3(l,10000).every(o=>o.x<=9&&o.x+o.len>=0));}}
 }}
 assert.equal(random.size,3);assert.ok(['car','taxi','truck','bus','log','raft','ferry'].every(v=>vehicle.has(v)));
 assert.deepEqual(validSettings({mode:'cross',crossRoute:'lagoon',crossPace:'turbo'}),{crossRoute:'lagoon',crossPace:'turbo',mode:'cross'});
});
test('jump starts without points and only lands at exact 220 ms, independent of intermediate poll times',()=>{
 const g=game(),p=g.players[0],q=g.players[1];assert.equal(p.x,q.x);
 const x=find(g,1,x=>!crossLandingSafe(g,1,x,at)&&crossLandingSafe(g,1,x,at+CROSS_V3_HOP));assert.notEqual(x,null);p.x=x;p.checkpointX=x;
 assert.equal(hop(g,'p0','up',at),true);assert.equal(p.lane,0);assert.equal(p.score,0);assert.equal(p.hop.landAt,at+220);assert.equal(p.moveSeq,1);
 tickCrossV3(g,at+219);assert.equal(p.lane,0);assert.equal(p.safeLandings,0);
 tickCrossV3(g,at+220);assert.equal(p.lane,1);assert.equal(p.best,1);assert.equal(p.safeLandings,1);assert.equal(p.misses,0);assert.equal(p.lastEvent.at,at+220);assert.ok(p.score>100);assert.equal(q.lane,0);
});
test('a tile safe at liftoff can be unsafe at landing; crash has no score and exact return to refuge',()=>{
 const g=game(),p=g.players[0],x=find(g,1,x=>crossLandingSafe(g,1,x,at)&&!crossLandingSafe(g,1,x,at+220));assert.notEqual(x,null);p.x=x;p.checkpointX=4.5;
 hop(g,'p0','up',at);tickCrossV3(g,at+220);assert.equal(p.lastEvent.kind,'crash');assert.equal(p.misses,1);assert.equal(p.best,0);assert.equal(p.score,0);
 assert.equal(p.respawnAt,at+1050);assert.equal(hop(g,'p0','right',at+250),false);
 tickCrossV3(g,at+1049);assert.ok(p.respawnAt);tickCrossV3(g,at+1050);assert.equal(p.respawnAt,0);assert.equal(p.x,4.5);assert.equal(p.lane,0);
});
test('airborne racer is not hit by traffic behind them, river current drift deterministic and splash only on gap',()=>{
 const g=game(),p=g.players[0],x=find(g,1,x=>crossLandingSafe(g,1,x,at)&&!crossLandingSafe(g,1,x,at+150)&&crossLandingSafe(g,2,x,at+220));assert.notEqual(x,null);p.lane=1;p.x=x;
 hop(g,'p0','up',at);tickCrossV3(g,at+220);assert.equal(p.misses,0);assert.equal(p.lane,2);
 const h=game(),r=h.players[0],lane=h.lanes.find(l=>l.type==='river'),o=crossObstaclesV3(lane,0).find(o=>o.x>.5&&o.x+o.len<8.5);assert.ok(o);
 r.lane=lane.y;r.x=o.x+o.len/2;r.checkpoint=3;r.checkpointX=4.5;const from=r.x;
 tickCrossV3(h,at+600);assert.ok(Math.abs(r.x-(from+lane.dir*lane.speed*.6))<1e-8);assert.equal(r.misses,0);
 const k=game(),z=k.players[0],river=k.lanes.find(l=>l.type==='river');z.lane=river.y-1;z.x=find(k,river.y,x=>!crossLandingSafe(k,river.y,x,at+220));z.checkpoint=3;
 assert.ok(hop(k,'p0','up',at));tickCrossV3(k,at+220);assert.equal(z.lastEvent.kind,'splash');assert.equal(z.misses,1);
});
test('input seq, cooldown, boundary, client isolation and no backdated moves',()=>{
 const g=game(),p=g.players[0];
 assert.equal(hop(g,'p0','right',at),true);assert.equal(hop(g,'p0','left',at+100),false);
 assert.throws(()=>hop(g,'p0','right',at+100,0),/antiguo/);assert.throws(()=>actionCrossV3(g,'p0',{kind:'move',dir:'up'},at+100),/Actualiza/);
 assert.throws(()=>hop(g,'p0','warp',at+101),/inválido/);
 const mine=publicCrossV3(g,'p0'),other=publicCrossV3(g,'p1');assert.equal(mine.players[0].moveSeq,1);assert.ok(!Object.hasOwn(other.players[0],'moveSeq'));assert.ok(!Object.hasOwn(other.players[0],'nextMoveAt'));
 assert.ok(!Object.hasOwn(mine,'seed'));tickCrossV3(g,at+220);assert.equal(p.x,5.5);assert.equal(p.safeLandings,1);
 p.x=8.5;p.lane=0;assert.equal(hop(g,'p0','right',at+230),false);
 tickCrossV3(g,at+500);assert.throws(()=>hop(g,'p0','left',at+450),/avanzó/);
});
test('three bots and all course events produce identical state across polling cadence including partial landing',()=>{
 for(const route of CROSS_ROUTE_IDS){
  const a=createCrossV3('cross',players.slice(0,1),33,at,end,true,{route,pace:'normal'}),b=JSON.parse(JSON.stringify(a));
  for(let now=at;now<end;now+=137)tickCrossV3(a,now);tickCrossV3(a,end);tickCrossV3(b,end);
  assert.deepEqual(a.players,b.players);assert.deepEqual(a.winners,b.winners);
 }
});
test('30 ghost racers have equal spawn and independent positions, same safe finish shares rank',()=>{
 const g=game(9,'boulevard','normal',30);assert.ok(g.players.every(p=>p.x===4.5));
 for(let i=0;i<30;i++)hop(g,players[i].id,i%2?'left':'right',at);
 tickCrossV3(g,at+220);assert.ok(g.players.every((p,i)=>p.x===(i%2?3.5:5.5)&&p.safeLandings===1));
 for(const p of g.players){p.lane=23;p.best=23;p.x=4.5;p.groundAt=at+220;p.nextMoveAt=at+220; p.checkpoint=20}
 // Construct valid final hops directly after a safe park to compare same landing bucket.
 g.lanes[23]={type:'park',y:23};for(const p of g.players)hop(g,p.id,'up',at+250);
 tickCrossV3(g,at+470);assert.ok(g.finished);assert.equal(g.winners.length,30);assert.ok(g.players.every(p=>p.finishAt===at+470));assert.equal(crossRaceRank(g.players,'p19',g.startAt),1);
 const out=publicCrossV3(g,'p0');assert.ok(JSON.stringify(out).length<25000);assert.equal(out.players.filter(p=>Object.hasOwn(p,'moveSeq')).length,1);
});
test('rank favours finish time then distance and fewer crashes, never phantom victory at zero points',()=>{
 const a={finishAt:at+1210,best:24,misses:8},b={finishAt:at+1280,best:24,misses:0},c={finishAt:null,best:23,misses:0},d={finishAt:null,best:22,misses:0},e={finishAt:null,best:23,misses:2};
 assert.ok(compareCrossRank(a,b,at)<0&&compareCrossRank(b,c,at)<0&&compareCrossRank(c,d,at)<0&&compareCrossRank(c,e,at)<0);
 assert.equal(compareCrossRank({...a,finishAt:at+1201},{...a,finishAt:at+1240},at),0);
 const g=game();tickCrossV3(g,end);assert.deepEqual(g.winners,[]);assert.equal(g.finished,true);
 const h=game();h.players[0].best=10;h.players[0].misses=20;h.players[0].score=crossScore(h,h.players[0]);h.players[1].best=9;h.players[1].misses=0;h.players[1].score=crossScore(h,h.players[1]);tickCrossV3(h,end);assert.deepEqual(h.winners,['p0']);
});
test('modern challenge URL carries actual seeded route/pace; legacy 1/2 links unchanged; never exposes session',()=>{
 const r=createMatch({code:'SOLO',seed:42,settings:{mode:'cross',crossRoute:'lagoon',crossPace:'turbo'}});addPlayer(r,players[0],at);begin(r,at);
 const url=challengeURL('https://game.local/?room=ABC&token=SECRET','cross',r,1234),p=parseChallenge(url);assert.equal(p.config.rushVersion,4);assert.equal(p.config.crossRoute,'lagoon');assert.equal(p.config.crossPace,'turbo');assert.equal(p.config.challengeSeed,42);assert.ok(!url.includes('SECRET')&&!url.includes('ABC'));
 const other=createMatch({code:'SOLO',seed:p.config.challengeSeed,settings:p.config});addPlayer(other,players[0],at);begin(other,at);assert.deepEqual(other.rush.lanes,r.rush.lanes);
 for(const version of [1,2]){const old=parseChallenge('https://game.local/?juego=cross&serie=42&marca=500&reglas='+version);assert.equal(old.config.rushVersion,version);const q=createMatch({code:'SOLO',seed:42,settings:old.config});addPlayer(q,players[0],at);begin(q,at);assert.equal(q.rush.crossRules,undefined);assert.deepEqual(q.rush.lanes,crossCourse(42,version));}
});
test('profile participation private metrics and four awards, no idle XP or forfeit victory',()=>{
 const r=createMatch({code:'ABCDE',seed:5,settings:{mode:'cross'}});for(const p of players.slice(0,2))addPlayer(r,p,at);begin(r,at);const t=r.rush.startAt;tick(r,t);
 let s=snapshot(r,'p0',t);gameAction(r,r.players[0],{type:'rush',roundId:s.rush.roundId,input:{kind:'move',dir:'right',seq:0}},t+1);tick(r,t+221);r.players.splice(1);playerLeft(r,t+250);const done=snapshot(r,'p0',t+250),row=roomProgress(done);assert.equal(done.rush.forfeit,true);assert.equal(row.completed,false);assert.equal(row.win,null);assert.equal(row.crossStats.safe,1);
 const good={...row,id:'a',completed:true,win:true,score:4400,crossStats:{rules:3,route:'lagoon',pace:'normal',best:24,misses:0,safe:28,road:12,river:8,near:2,checkpoint:20,clean:28,finishMs:25000,forfeit:false,private:'coordinates'}};
 const rows=[good,{...good,id:'b',crossStats:{...good.crossStats,route:'boulevard'}},{...good,id:'c',crossStats:{...good.crossStats,route:'festival'}}];
 const merged=mergeProfileRows([],rows,Date.now()),g=profileSummary(merged,true).bestGames[0];assert.equal(g.crossRouteCount,3);assert.equal(g.crossFastestMs,25000);assert.equal(g.crossFlawless,true);assert.equal(g.crossBest,24);assert.ok(!Object.hasOwn(g,'crossRoutes'));assert.equal(crossAchievementMedals(progressGameMedals(merged)[0]).length,4);assert.ok(gameMedals(g).some(x=>x.name.includes('Intacto')));
 const previous={...good};delete previous.crossStats;assert.deepEqual(mergeCloudRows([previous],merged).find(x=>x.id==='a').crossStats,normalizeCrossStats(good.crossStats));
});

import {createGameServer} from '../server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';
const moveRequest=(s,id,dir)=>({type:'rush',roundId:s.roundId,input:{kind:'move',dir,seq:s.players.find(p=>p.id===id).moveSeq}});
async function group(call,n=30){
 const a=await call('create',{name:'Cross A',settings:{mode:'cross',crossRoute:'lagoon',crossPace:'relax'}},null,201),list=[a];
 for(let i=1;i<n;i++)list.push(await call('join',{name:'Cross '+i,code:a.state.code}));
 if(n===30)await call('join',{name:'Extra',code:a.state.code},null,400);
 for(const p of list.slice(1))await call('action',{type:'ready',ready:true},p.token);
 const first=(await call('action',{type:'start'},a.token)).state;return {a,list,first}
}
async function thirty(call,set){
 const {a,list,first}=await group(call);assert.equal(first.rush.crossRules,3);assert.equal(first.rush.route,'lagoon');assert.equal(first.rush.pace,'relax');const t=first.rush.startAt;
 await call('action',moveRequest(first.rush,a.state.me,'right'),a.token,400);
 await set(t+5);
 const views=await Promise.all(list.map(p=>call('state',null,p.token)));
 const out=await Promise.all(list.map((p,i)=>call('action',moveRequest(views[i].state.rush,p.state.me,i%2?'left':'right'),p.token)));
 assert.ok(out.every((r,i)=>r.state.rush.players.find(p=>p.id===r.state.me).moveSeq===1&&r.state.rush.players.find(p=>p.id===r.state.me).lane===0));
 await call('action',moveRequest(views[0].state.rush,a.state.me,'right'),a.token,400);
 await set(t+250);
 const after=await Promise.all(list.map(p=>call('state',null,p.token)));
 assert.ok(after.every(x=>x.state.rush.players.length===30));assert.deepEqual(after[0].state.rush.lanes,after[20].state.rush.lanes);
 assert.ok(after[0].state.rush.players.every((p,i)=>p.x===(i%2?3.5:5.5)&&p.safeLandings===1));
 assert.equal(after[20].state.rush.players.find(p=>p.id===after[20].state.me).moveSeq,1);assert.ok(!('moveSeq'in after[20].state.rush.players[0]));
 await call('action',{type:'leave'},list[29].token);await call('state',null,list[29].token,401);
 await set(first.rush.endAt+1);const final=await Promise.all([call('state',null,a.token),call('state',null,list[21].token)]);
 assert.ok(final.every(x=>x.state.phase==='results'));assert.deepEqual(final[0].state.rush.winners,[]);assert.deepEqual(final[0].state.rush.ranking,final[1].state.rush.ranking);assert.equal(roomProgress(final[0].state).completed,true);
 await call('action',{type:'replay'},a.token);assert.equal((await call('state',null,a.token)).state.phase,'lobby');
}
test('30 real Node HTTP clients: shared route, same start, 30 independent jumps and no false zero winner',async t=>{
 let now=100000;const app=createGameServer({clock:()=>now});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.server.address().port+'/api/';
 async function call(path,body,token,status=200){const res=await fetch(base+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 await thirty(call,async v=>{now=v;await new Promise(r=>setTimeout(r,230))});
});
function d1(){
 const sql=new DatabaseSync(':memory:');
 for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
 let now=100000,force=false,delay=0,retries=0;
 const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>{if(force&&query.startsWith('UPDATE game_rooms SET revision')){force=false;retries++;now+=delay;return {meta:{changes:0}}}return {meta:st.run(...args)}}}}}}};
 const ip='192.0.2.'+(Math.floor(Math.random()*90)+100);
 async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip,...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 return {sql,call,set:v=>now=v,force:ms=>{force=true;delay=ms},retries:()=>retries};
}
test('D1 SQLite semantics: 30 concurrent jumps, all clients share path and can replay',async()=>{const d=d1();try{await thirty(d.call,d.set)}finally{d.sql.close()}});
test('D1 CAS receipt within step accepted exactly once; if resolved step crossed reject and allow new input',async()=>{
 const d=d1();try{
 const {a,list,first}=await group(d.call,2),b=list[1],t=first.rush.startAt;
 d.set(t+5);let s=(await d.call('state',null,a.token)).state.rush;
 d.force(20);const accepted=await d.call('action',moveRequest(s,a.state.me,'right'),a.token);assert.equal(d.retries(),1);
 const own=accepted.state.rush.players.find(p=>p.id===a.state.me);assert.equal(own.hop.at,t+5);assert.equal(own.moveSeq,1);
 d.set(t+60);s=(await d.call('state',null,b.token)).state.rush;
 d.force(110);await d.call('action',moveRequest(s,b.state.me,'left'),b.token,400);assert.equal(d.retries(),2);
 const fresh=(await d.call('state',null,b.token)).state.rush;assert.equal(fresh.players.find(p=>p.id===b.state.me).moveSeq,0);
 await d.call('action',moveRequest(fresh,b.state.me,'left'),b.token);
 }finally{d.sql.close()}
});
test('persisted v2 active cross room retains geometry/request shape and replay upgrades to v3',async()=>{
 const d=d1(),{sql,call}=d;try{
 const {a,list,first}=await group(call,2),b=list[1],code=a.state.code;
 const stored=JSON.parse(sql.prepare('SELECT payload FROM game_rooms WHERE code=?').get(code).payload);
 const old=createCross('cross',stored.players,stored.seed,stored.rush.startAt,stored.rush.endAt,false,2);old.roundId=stored.rush.roundId;stored.rush=old;
 sql.prepare('UPDATE game_rooms SET payload=? WHERE code=?').run(JSON.stringify(stored),code);
 d.set(first.rush.startAt+100);const s=(await call('state',null,a.token)).state.rush;assert.equal(s.crossRules,undefined);assert.deepEqual(s.lanes,crossCourse(stored.seed,2));await call('action',{type:'rush',roundId:s.roundId,input:{kind:'move',dir:'right'}},a.token);
 d.set(first.rush.endAt+10);assert.equal((await call('state',null,a.token)).state.phase,'results');await call('action',{type:'replay'},a.token);await call('action',{type:'ready',ready:true},b.token);assert.equal((await call('action',{type:'start'},a.token)).state.rush.crossRules,3);
 }finally{sql.close()}
});
test('900 seeded solo courses: at least one actual bot finishes >=99% of each route/pace set',()=>{
 for(const route of CROSS_ROUTE_IDS)for(const pace of Object.keys(CROSS_PACES)){let successes=0;for(let i=0;i<100;i++){const g=createCrossV3('cross',players.slice(0,1),i,at,end,true,{route,pace});tickCrossV3(g,end);assert.ok(g.finished);if(g.players.some(p=>p.bot&&p.finishAt!==null))successes++}assert.ok(successes>=99,route+' '+pace+' '+successes)}
});
test('2000 malformed or duplicated inputs cannot award score or advance a player',()=>{
 const g=game(),p=g.players[0];for(let i=0;i<2000;i++){const input=[{kind:'move',dir:'warp',seq:0},{kind:'move',dir:'up'},{kind:'other',dir:'up',seq:0},{kind:'move',dir:'up',seq:i+1},{kind:'move',dir:'up',seq:null}][i%5];assert.throws(()=>actionCrossV3(g,'p0',input,at))}
 assert.equal(p.moveSeq,0);assert.equal(p.score,0);assert.equal(p.lane,0);assert.equal(p.hop,null);
});

import {createHash} from 'node:crypto';
test('v56 golden digests preserve 120 legacy seeds each of rules v1 and v2',()=>{
 function digest(version){const h=createHash('sha256');for(let seed=1;seed<=120;seed++){const g=createCross('cross',[{id:'p',name:'QA'}],seed,1000,61000,true,version);for(let now=1000,i=0;now<61000;now+=370,i++){tickCross(g,now);if(!g.finished)actionCross(g,'p',{kind:'move',dir:['up','right','up','left','down','up'][(seed+i)%6]},now);h.update(JSON.stringify(publicCross(g,'p',now)));}tickCross(g,61000);h.update(JSON.stringify(publicCross(g,'p',61000)))}return h.digest('hex')}
 assert.equal(digest(1),'a30c80a20727501c1c8eb2eb667459aacb70dc51acbcfaaa24e2e8f9f9230e0c');assert.equal(digest(2),'c53646f1d2132b92ce625fd21248e674ba4e657d57f3d8cfd3ae94be0a2a2070');
});

test('adaptive passive polling preserves small rooms, slows crowds and spectators without changing simulation',()=>{
 const a=game(2,'festival','turbo',2),b=game(2,'festival','turbo',10),c=game(2,'festival','turbo',30);
 assert.equal(crossPollInterval(a,'p0'),155);assert.equal(crossPollInterval(b,'p0'),250);assert.equal(crossPollInterval(c,'p0'),360);c.players[0].finishAt=at+1000;assert.equal(crossPollInterval(c,'p0'),500);
 assert.equal(crossPollInterval(c,'p1'),360);for(const p of c.players.slice(6))p.left=true;assert.equal(crossPollInterval(c,'p1'),155);
 assert.ok(360/155>2);assert.equal(a.seq,0);assert.equal(b.seq,0);assert.equal(c.seq,0);
});

test('river preview projects drift to receipt time and matches confirmed destination; rejects unsafe source',()=>{
 const g=game(9,'lagoon','normal'),p=g.players[0],lane=g.lanes.find(l=>l.type==='river'),o=crossObstaclesV3(lane,0).find(o=>o.x>.5&&o.x+o.len<8.5);assert.ok(o);p.lane=lane.y;p.x=o.x+o.len/2;p.groundAt=at;const now=at+137;
 const preview=crossPreview(g,p,'up',now);assert.ok(preview);assert.ok(Math.abs(preview.x-(p.x+lane.dir*lane.speed*.137))<1e-8);assert.equal(hop(g,'p0','up',now),true);assert.ok(Math.abs(p.hop.x-preview.x)<1e-8);assert.equal(p.hop.landAt,preview.at);
 const other=publicCrossV3(g,'p1');assert.ok(!Object.hasOwn(other.players[0],'groundAt'));assert.equal(publicCrossV3(g,'p0').players[0].groundAt,now);
 const h=game(9),q=h.players[0];q.lane=1;q.x=find(h,1,x=>!crossLandingSafe(h,1,x,at));const warning=crossPreview(h,q,'up',at);assert.equal(warning.safe,false);assert.equal(warning.sourceUnsafe,true);
});
