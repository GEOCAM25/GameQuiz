import test from 'node:test'
import assert from 'node:assert/strict'
import {modernTracks,modernTrack,modernRoute,modernSpawn,modernRunner,modernStep,modernPilot,modernBotFinish,modernHazard,modernRaceOrder,modernRaceStats,raceSettings} from '../arcade/race-modern.mjs'
import {createMatch,addPlayer,begin,tick,gameAction,snapshot,seeded,validSettings} from '../arcade/engine.mjs'
import {verifyRun,raceQuota} from '../arcade/race.mjs'
import {normalizeSaltoRound,normalizeSaltoStats,saltoStatsOf,accumulateSaltoStats,saltoAchievementMedals} from '../arcade/salto-progress.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {mergeCloudRows} from '../arcade/cloud-profile.mjs'
const make=(n=4,settings={},code='AAAAA')=>{const r=createMatch({code,seed:32,settings:{mode:'race',raceRules:2,raceSeries:3,...settings}});for(let i=0;i<n;i++)addPlayer(r,{id:'p'+i,name:'Runner '+i},0);begin(r,0);tick(r,r.startedAt);return r}
const play=(r,id,limit=2250)=>{const q=r.rounds[r.index],track=modernTrack(q.track,q.raceDifficulty),p=modernSpawn(r.raceTourney.active,id,r.code==='SOLO');let keys='';while(!p.finish&&p.f<limit){const k=modernPilot(p,track);keys+=k;modernStep(p,track,k)}return {p,keys}}
const send=(r,i,type,keys,at)=>gameAction(r,r.players[i],{type,roundId:r.rounds[r.index].id,keys},at)
test('ten distinct designed courses preserve five worlds and safe checkpoints',()=>{
 assert.equal(modernTracks.length,10);assert.equal(new Set(modernTracks.map(t=>t.name)).size,10)
 for(const t of modernTracks){assert.ok(t.length>170&&t.length<300);assert.ok(t.checkpoints.length>=10);assert.ok(t.obstacles.every((o,i)=>i===0||o[1]>t.obstacles[i-1][1]));for(const c of t.checkpoints)assert.ok(!t.gaps.some(([a,b])=>c>a-2&&c<b+2))}
})
test('three cups, lengths and seeded selection preserve progression',()=>{
 assert.deepEqual(modernRoute({raceSeries:3,raceVariant:'alternate'}),[5,7,9]);assert.deepEqual(modernRoute({raceSeries:5}),[0,1,2,3,4])
 for(let i=0;i<100;i++){const route=modernRoute({raceSeries:5,raceVariant:'mixed'},seeded(i));assert.deepEqual(route.map(n=>n%5),[0,1,2,3,4])}
 assert.equal(raceSettings({raceSeries:25,raceDifficulty:'impossible'}).raceSeries,5)
 assert.equal(validSettings({mode:'race',raceRules:2,raceSeries:3,raceVariant:'mixed',raceDifficulty:'hard'}).raceRules,2)
})
for(const difficulty of ['easy','normal','hard'])test('30 deterministic CPU finishes in '+difficulty,()=>{
 for(let i=0;i<10;i++)for(const id of ['bot0','bot1','bot2']){const level=modernTrack(i,difficulty),f=modernBotFinish(level,id);assert.ok(f&&f<2250,level.name+id);assert.equal(f,modernBotFinish(level,id))}
})
test('jump uses edge, landing, recovery and bounded lateral velocity',()=>{
 const p=modernRunner(),t=modernTrack(0);for(let i=0;i<18;i++)modernStep(p,t,4);assert.equal(p.jumps,1);assert.ok(p.y>=0);for(let i=0;i<25;i++)modernStep(p,t,1);assert.ok(p.grounded);assert.equal(p.landings,1);modernStep(p,t,4);assert.equal(p.jumps,2);for(let i=0;i<80;i++)modernStep(p,t,2);assert.ok(Math.abs(p.x)<=5.5);assert.ok(Number.isFinite(p.vx))
})
test('miss and checkpoint recovery are reproducible; dynamic obstacles move',()=>{
 const p=modernRunner(),t=modernTrack(0);for(let i=0;i<180;i++)modernStep(p,t,1);assert.ok(p.miss>0);assert.ok(p.saves>0);assert.ok(t.checkpoints.includes(p.checkpoint)||p.checkpoint===0)
 for(const kind of ['gateMove','pendulum','spin','slide'])assert.notEqual(modernHazard(kind,22,0,0,t),modernHazard(kind,22,40,0,t))
})
test('legacy race remains on original five tracks',()=>{const r=make(2,{raceRules:1,raceSeries:3});assert.equal(r.rounds.length,5);assert.ok(r.rounds.every(q=>q.raceRules!==2))})
test('all ten server replay proofs reproduce modern physics',()=>{
 for(let i=0;i<10;i++){const r=make(4);r.rounds[0].track=i;const q=r.rounds[0],{p,keys}=play(r,'p0');assert.ok(p.finish);const data={roundId:q.id,keys};assert.deepEqual(verifyRun(r,r.players[0],data,r.startedAt+Math.ceil(p.f*1000/30)),p);assert.throws(()=>verifyRun(r,r.players[0],{...data,keys:keys+'x'},r.startedAt+Math.ceil(p.f*1000/30)+100),/sincronización/)}
})
test('progress private, stale shorter proof ignored, early future proof rejected',()=>{
 const r=make(),a=play(r,'p0',170),b=play(r,'p0',100),at=r.startedAt+6000
 send(r,0,'raceProgress',a.keys,at);send(r,0,'raceProgress',b.keys,at)
 assert.equal(snapshot(r,'p0',at).race.myProgress.frames,170);assert.equal(snapshot(r,'p1',at).race.myProgress,null)
 assert.throws(()=>send(r,0,'raceProgress',play(r,'p0',800).keys,at),/sincronización/);assert.throws(()=>gameAction(r,r.players[0],{type:'raceProgress',roundId:'old',keys:a.keys},at),/cerrada/)
})
test('30 players: receipt order does not determine qualifying places',()=>{
 const r=make(30),runs=r.players.map(p=>play(r,p.id)),at=r.startedAt+Math.ceil(Math.max(...runs.map(x=>x.p.f))*1000/30)+20
 for(const [i,run] of runs.entries())assert.ok(run.p.finish,i)
 for(let i=29;i>=0;i--)send(r,i,'race',runs[i].keys,at)
 assert.equal(snapshot(r,'p0',at).race.status,'checking')
 tick(r,at+419);assert.equal(r.raceTourney.finished.length,0);tick(r,at+420)
 assert.equal(r.phase,'reveal');assert.equal(r.raceTourney.finished.length,23);assert.equal(Object.keys(r.raceTourney.eliminated).length,7)
 const expected=runs.map((x,i)=>({id:'p'+i,frame:x.p.f})).sort((a,b)=>a.frame-b.frame||r.raceTourney.tieOrder.indexOf(a.id)-r.raceTourney.tieOrder.indexOf(b.id)).slice(0,23)
 assert.deepEqual(r.raceTourney.finished.map(({id,frame})=>({id,frame})),expected)
 const s=snapshot(r,'p0',at+420);assert.equal(s.race.records.length,1);assert.ok(!JSON.stringify(s.race).includes('"keys"'));assert.equal(s.race.records[0].me.proof.frames,runs[0].p.f)
})
test('eliminated partial statistics are retained but AFK does not gain progress',()=>{
 const r=make(4),partial=play(r,'p3',150);send(r,3,'raceProgress',partial.keys,r.startedAt+6000)
 const runs=[0,1,2].map(i=>play(r,'p'+i)),at=r.startedAt+Math.ceil(Math.max(...runs.map(x=>x.p.f))*1000/30)+20
 runs.forEach((x,i)=>send(r,i,'race',x.keys,at));tick(r,at+420)
 const s=snapshot(r,'p3',at+420),stats=saltoStatsOf(s);assert.ok(stats.ended);assert.equal(stats.qualified,0);assert.equal(roomProgress(s).score,0);assert.equal(roomProgress(s).completed,true)
 const afk={...s,race:{...s.race,records:s.race.records.map(x=>({...x,me:{...x.me,proof:null}}))}};assert.equal(roomProgress(afk),null)
})
test('progress normalized, tampered statistics rejected, medals and merge',()=>{
 const r=make(4),runs=r.players.map(p=>play(r,p.id)),at=r.startedAt+Math.ceil(Math.max(...runs.map(x=>x.p.f))*1000/30)+20
 runs.forEach((x,i)=>send(r,i,'race',x.keys,at));tick(r,at+420)
 const winner=r.raceTourney.finished[0].id,s=snapshot(r,winner,at+420),row=roomProgress(s)
 assert.equal(row.correct,1);assert.equal(row.score,1880);assert.equal(normalizeSaltoStats(row.saltoStats).points,1880);assert.equal(normalizeSaltoRound({...row.saltoStats.rounds[0],proof:{...row.saltoStats.rounds[0].proof,passes:9999}}),null);assert.ok(saltoAchievementMedals(accumulateSaltoStats({},row)).some(m=>m.name==='Primera meta'));assert.equal(mergeCloudRows([row],[row]).length,1)
})
test('fresh telemetry position explicitly distinguishes missing rivals',()=>{const p=modernRunner();p.f=100;p.z=35;const past=Array(101).fill(35),live=new Map([['b',{z:40,f:99,receivedAt:1500,finish:0}]]);assert.deepEqual(modernRaceOrder(p,live,past,['a','b','c'],'a',2000),{place:2,known:false,fresh:1,total:3});assert.equal(modernRaceOrder(p,live,past,['a','b'],'a',4000).place,1)})
test('qualification counts scale and final admits a single champion',()=>{assert.equal(raceQuota(30,0,5),23);assert.equal(raceQuota(23,1,5),14);assert.equal(raceQuota(14,2,5),7);assert.equal(raceQuota(7,3,5),4);assert.equal(raceQuota(4,4,5),1);assert.equal(raceQuota(2,2,3),1)})
test('four original Blender obstacle meshes provide finite normals, indices and compact LOD',async()=>{
 const {SALTO_MESHES}=await import('../arcade/salto-obstacle-models.mjs');assert.equal(Object.keys(SALTO_MESHES).length,4)
 for(const [name,obj] of Object.entries(SALTO_MESHES)){assert.ok(obj.high.index.length>obj.low.index.length*2,name);for(const mesh of [obj.high,obj.low]){assert.equal(mesh.position.length,mesh.normal.length);assert.ok(mesh.position.every(Number.isFinite));assert.ok(mesh.normal.every(Number.isFinite));assert.ok(mesh.index.every(i=>Number.isInteger(i)&&i>=0&&i<mesh.position.length/3));assert.equal(mesh.index.length%3,0)}}
})
test('solo rivals obey chosen difficulty and verified server times',()=>{
 for(const d of ['easy','normal','hard']){const r=make(1,{raceDifficulty:d},'SOLO'),q=r.rounds[0],t=modernTrack(q.track,d);for(const [id,f] of Object.entries(r.raceTourney.botTimes)){const p=modernSpawn(r.raceTourney.active,id,true,d),i=['bot0','bot1','bot2'].indexOf(id);while(!p.finish&&p.f<2250)modernStep(p,t,modernPilot(p,t,i));assert.equal(p.finish,f)}}
 assert.ok(modernRunner(1,'easy').pace<modernRunner(1,'normal').pace);assert.ok(modernRunner(1,'normal').pace<modernRunner(1,'hard').pace)
})
test('complete online cup, synchronized progression, winner and replay stats',()=>{
 const r=make(4);let at=r.startedAt
 for(let j=0;j<3;j++){
  const active=r.players.filter(p=>r.raceTourney.active.includes(p.id)),runs=active.map(p=>({who:p.id,...play(r,p.id)}));at=r.startedAt+Math.ceil(Math.max(...runs.map(x=>x.p.f))*1000/30)+20
  for(const x of runs)gameAction(r,r.players.find(p=>p.id===x.who),{type:'race',roundId:r.rounds[r.index].id,keys:x.keys},at)
  tick(r,at+420);assert.equal(r.phase,'reveal');tick(r,at+6000);if(j<2){assert.equal(r.phase,'countdown');tick(r,r.startedAt)}
 }
 assert.equal(r.phase,'results');const s=snapshot(r,r.raceTourney.champion,at+6000),stats=saltoStatsOf(s);assert.equal(stats.qualified,3);assert.equal(stats.win,true);assert.equal(roomProgress(s).win,true);assert.equal(r.raceTourney.records.length,3)
})
test('neutral AFK inputs cannot finish or earn experience even if telemetry is saved',()=>{
 for(const d of ['easy','normal','hard'])for(let i=0;i<10;i++){const p=modernRunner(),q=modernTrack(i,d);while(!p.finish&&p.f<2250)modernStep(p,q,1);assert.equal(p.finish,0);assert.equal(p.inputs,0)}
 const r=make(4),neutral='1'.repeat(150);send(r,3,'raceProgress',neutral,r.startedAt+6000)
 const runs=[0,1,2].map(i=>play(r,'p'+i)),at=r.startedAt+Math.ceil(Math.max(...runs.map(x=>x.p.f))*1000/30)+20;runs.forEach((x,i)=>send(r,i,'race',x.keys,at));tick(r,at+420);assert.equal(roomProgress(snapshot(r,'p3',at+420)),null)
})
