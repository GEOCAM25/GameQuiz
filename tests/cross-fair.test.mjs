import test from 'node:test';
import assert from 'node:assert/strict';
import {createCrossV3,crossCourseV3,crossObstaclesV3,crossLandingSafe,tickCrossV3,actionCrossV3,publicCrossV3,CROSS_ROUTES,CROSS_PACES,CROSS_ROAD_KINDS,CROSS_RIVER_KINDS} from '../arcade/cross-modern.mjs';
import {createMatch,addPlayer,begin,snapshot,tick} from '../arcade/engine.mjs';
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs';
import {crossObstacleArt,CROSS_OBSTACLE_LABELS} from '../arcade/cross-obstacle-art.mjs';
const start=10000,end=start+60000, roster=[{id:'human',name:'Ricardo'}];
const game=(seed=5,route='boulevard',pace='normal')=>createCrossV3('cross',roster,seed,start,end,true,{route,pace,fair:true});
test('New courses contain 13 distinct object kinds, road danger/river support, and slower readable traffic',()=>{
 const all=new Set();
 for(const route of Object.keys(CROSS_ROUTES))for(const pace of Object.keys(CROSS_PACES))for(let seed=0;seed<40;seed++){
  const a=crossCourseV3(seed,route,pace,true),old=crossCourseV3(seed,route,pace);assert.deepEqual(a,crossCourseV3(seed,route,pace,true));
  const roads=new Set(),rivers=new Set();
  for(const l of a){if(!l.vehicle)continue;all.add(l.vehicle);assert.ok(CROSS_OBSTACLE_LABELS[l.vehicle]);assert.ok(l.speed<old[l.y].speed);(l.type==='road'?roads:rivers).add(l.vehicle);assert.ok(l.spacing-l.length>1.3);const ob=crossObstaclesV3(l,0).find(o=>o.x>.25&&o.x+o.len<8.75);if(ob)assert.equal(crossLandingSafe({lanes:a,startAt:start},l.y,ob.x+ob.len/2,start),l.type==='river');}
  assert.ok(roads.size>=6);assert.ok(rivers.size>=5);
 }
 assert.deepEqual([...all].sort(),[...CROSS_ROAD_KINDS,...CROSS_RIVER_KINDS].sort());
});
test('All contestants at start, countdown blocks everyone, CPU has reaction delay, human can move at GO',()=>{
 const g=game();assert.equal(g.players.length,4);const before=JSON.stringify(g.players);
 for(let t=start-3000;t<start;t+=50)assert.equal(tickCrossV3(g,t),false);
 assert.equal(JSON.stringify(g.players),before);assert.throws(()=>actionCrossV3(g,'human',{kind:'move',dir:'up',seq:0},start-1),/activa/);
 tickCrossV3(g,start);assert.ok(g.players.every(p=>p.lane===0&&p.best===0&&p.hops===0));assert.equal(actionCrossV3(g,'human',{kind:'move',dir:'right',seq:0},start),true);tickCrossV3(g,start+219);assert.ok(g.players.slice(1).every(p=>p.hops===0));tickCrossV3(g,start+220);assert.equal(g.players[0].x,5.5);tickCrossV3(g,start+600);assert.ok(g.players.slice(1).every(p=>p.hops===0));
});
test('900 seeded fair races: CPUs take time and often lose, without omniscient perfect play',()=>{
 let cpuWins=0,fastest=Infinity,misses=0,advanced=0;
 for(const route of Object.keys(CROSS_ROUTES))for(const pace of Object.keys(CROSS_PACES))for(let seed=0;seed<100;seed++){
  const g=game(seed,route,pace);let last=g.players.slice(1).map(()=>0);
  for(let t=start;t<=end;t+=500){tickCrossV3(g,t);const bots=g.players.slice(1);bots.forEach((b,i)=>{assert.ok(b.hops-last[i]<=1);last[i]=b.hops});}
  const bots=g.players.slice(1);assert.ok(g.finished);if(bots.some(b=>b.finishAt!=null))cpuWins++;for(const b of bots){if(b.finishAt!=null)fastest=Math.min(fastest,b.finishAt-start);misses+=b.misses;advanced+=b.best;}
 }
 assert.ok(cpuWins>200&&cpuWins<650);assert.ok(fastest>=30000);assert.ok(misses>1000);assert.ok(advanced/2700>10);
});
test('Fair bots deterministic across delayed and frequent polling',()=>{
 for(const route of Object.keys(CROSS_ROUTES)){const a=game(33,route),b=structuredClone(a);for(let t=start;t<end;t+=137)tickCrossV3(a,t);tickCrossV3(a,end);tickCrossV3(b,end);assert.deepEqual(a.players,b.players);}
});
test('GameQuiz/Pulso use new rules by default and share countdown; explicit historical link preserves original v3 course',()=>{
 for(const code of ['SOLO','ABCDE']){const r=createMatch({code,seed:94,settings:{mode:'cross'}});addPlayer(r,roster[0],start);if(code!=='SOLO')addPlayer(r,{id:'friend',name:'Amigo'},start);begin(r,start);const initial=snapshot(r,'human',start);assert.equal(initial.rush.startAt,start+3000);assert.equal(initial.rush.crossFair,true);assert.ok(initial.rush.players.every(p=>p.best===0));tick(r,start+2999);assert.ok(r.rush.players.every(p=>p.hops===0));}
 const old=createMatch({code:'SOLO',seed:94,settings:{mode:'cross',rushVersion:3}});addPlayer(old,roster[0],start);begin(old,start);assert.equal(old.rush.crossFair,undefined);assert.deepEqual(old.rush.lanes,crossCourseV3(94,old.rush.route,old.rush.pace));
 const parsed=parseChallenge(challengeURL('https://game.local','cross',old,20));assert.equal(parsed.config.rushVersion,3);
});
test('Every illustrated kind renders on canvas, both directions, without invalid geometry and with readable label',()=>{
 for(const [type,list] of [['road',CROSS_ROAD_KINDS],['river',CROSS_RIVER_KINDS]])for(const vehicle of list)for(const dir of [-1,1]){
  const letters=[],noop=()=>{},ctx=new Proxy({measureText:s=>({width:s.length*7}),fillText:s=>letters.push(s),roundRect:(x,y,w,h,r)=>{assert.ok([x,y,w,h,r].every(Number.isFinite));assert.ok(w>0&&h>0&&r>=0);},ellipse:(x,y,rx,ry)=>assert.ok(rx>0&&ry>0)}, {get:(v,k)=>v[k]??noop});
  crossObstacleArt(ctx,{type,vehicle,dir},25,100,vehicle==='motorbike'?78:vehicle==='car'||vehicle==='taxi'?118:230);assert.deepEqual(letters,[CROSS_OBSTACLE_LABELS[vehicle]]);
 }
});
