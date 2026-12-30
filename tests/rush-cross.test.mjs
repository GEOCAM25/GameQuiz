import test from 'node:test'
import assert from 'node:assert/strict'
import {createCross,tickCross,actionCross,publicCross,crossCourse,crossObstacles,CROSS_WIDTH,CROSS_FINISH,CROSS_DISTRICTS,crossDistrict} from '../arcade/rush-cross.mjs'
const START=10000,END=START+60000
const players=[{id:'a',name:'Alba',look:{character:'c3'}},{id:'b',name:'Beto',look:{character:'c2'}}]
const create=(seed=9,solo=false)=>createCross('cross',solo?players.slice(0,1):players,seed,START,END,solo)
test('Cruza el caos generates a deterministic, increasingly fast road and river course',()=>{
 const a=crossCourse(81),b=crossCourse(82);
 assert.deepEqual(a,crossCourse(81));
 assert.notDeepEqual(a,b);
 assert.equal(a.length,CROSS_FINISH+1);
 assert.equal(a[0].type,'park');assert.equal(a.at(-1).type,'finish');
 assert.ok(a.filter(x=>x.type==='road').length>=8);
 assert.ok(a.filter(x=>x.type==='river').length>=7);
 for(const l of a.filter(x=>x.type==='road'||x.type==='river')){
  assert.ok(l.spacing>l.length);assert.ok(Math.abs(l.dir)===1);
  assert.notDeepEqual(crossObstacles(l,0),crossObstacles(l,1000));
  assert.ok(crossObstacles(l,5000).every(o=>o.x<=CROSS_WIDTH&&o.x+o.len>=0));
 }
 assert.ok(a[22].speed>a[1].speed)
})
test('server validates legal directional input, clocks, cooldown, and independent positions',()=>{
 const g=create();
 assert.throws(()=>actionCross(g,'a',{kind:'move',dir:'teleport'},START),/inválido/);
 assert.throws(()=>actionCross(g,'a',{kind:'move',dir:'right'},START-1),/activa/);
 assert.equal(actionCross(g,'stranger',{kind:'move',dir:'right'},START),false);
 assert.equal(actionCross(g,'a',{kind:'move',dir:'right'},START),true);
 assert.equal(g.players[0].x,5.5);assert.equal(g.players[1].x,3.5);
 assert.equal(actionCross(g,'a',{kind:'move',dir:'right'},START+100),false);
 assert.equal(actionCross(g,'a',{kind:'move',dir:'left'},START+250),true);
 assert.equal(g.players[0].x,4.5);assert.equal(g.players[1].x,3.5);
 assert.ok(g.seq>0);
})
test('car crash restores last refuge after a short respawn and does not score unsafe landings',()=>{
 const g=create();
 const car=crossObstacles(g.lanes[1],0).find(o=>o.x>.3&&o.x+o.len<CROSS_WIDTH-.3);
 assert.ok(car);
 const p=g.players[0];p.x=car.x+car.len/2;p.checkpointX=4.5;
 assert.equal(actionCross(g,p.id,{kind:'move',dir:'up'},START),true);
 assert.equal(p.lastEvent.kind,'crash');assert.equal(p.misses,1);assert.equal(p.score,0);
 assert.equal(actionCross(g,p.id,{kind:'move',dir:'left'},START+300),false);
 tickCross(g,START+1000);
 assert.equal(p.lane,0);assert.equal(p.x,4.5);assert.equal(p.respawnAt,0)
})
test('river platforms carry riders with deterministic drift; gaps cause splash',()=>{
 const g=create();const p=g.players[0],lane=g.lanes[4],log=crossObstacles(lane,0).find(o=>o.x>.5&&o.x+o.len<CROSS_WIDTH-.5);
 assert.ok(log);
 p.x=log.x+log.len/2;p.lane=4;p.checkpoint=3;p.checkpointX=4.5;
 const from=p.x;tickCross(g,START+600);
 assert.ok(Math.abs(p.x-(from+lane.dir*lane.speed*.6))<1e-8);assert.equal(p.misses,0);
 const h=create();const rider=h.players[0],logs=crossObstacles(h.lanes[4],0);
 const gap=Array.from({length:17},(_,i)=>.5+i*.5).find(x=>logs.every(o=>x<o.x-.15||x>o.x+o.len+.15));
 assert.ok(gap);rider.x=gap;rider.lane=3;rider.checkpoint=3;rider.checkpointX=gap;
 assert.equal(actionCross(h,'a',{kind:'move',dir:'up'},START),true);
 assert.equal(rider.lastEvent.kind,'splash');assert.equal(rider.misses,1);assert.equal(rider.best,0);
})
test('reaching goal scores more than progress, departure excluded; identical snapshot across clients',()=>{
 const g=create();const p=g.players[0];p.lane=CROSS_FINISH-1;p.best=CROSS_FINISH-1;
 const l=g.lanes[p.lane],log=crossObstacles(l,0).find(o=>o.x>.5&&o.x+o.len<CROSS_WIDTH-.5);
 p.x=log.x+log.len/2;
 g.players[1].left=true;g.players[1].score=99999;
 actionCross(g,p.id,{kind:'move',dir:'up'},START);
 assert.ok(g.finished);assert.deepEqual(g.winners,['a']);assert.ok(p.score>2400);
 assert.deepEqual(publicCross(g,'a',START),publicCross(g,'b',START));
 assert.doesNotThrow(()=>JSON.stringify(publicCross(g,'a',START)));
})
test('solo bots play actual obstacle simulation and deadline closes the round, even without input',()=>{
 const g=create(2,true);
 assert.equal(g.players.length,4);
 assert.ok(g.players.slice(1).every(p=>p.bot));
 tickCross(g,END);
 assert.equal(g.finished,true);assert.ok(g.winners.every(id=>g.players.find(p=>p.id===id)));
 assert.ok(g.players.some(p=>p.bot&&p.finishAt!==null));
 assert.ok(g.players[0].score===0);
 assert.throws(()=>actionCross(g,'a',{kind:'move',dir:'up'},END+1),/activa/)
})
test('fixed-step solo room produces identical gameplay state independent of tick polling',()=>{
 const a=create(3,true),b=create(3,true);
 for(let now=START;now<END;now+=137)tickCross(a,now);
 tickCross(a,END);tickCross(b,END);
 assert.deepEqual(a.players,b.players);
 assert.deepEqual(a.winners,b.winners)
})
test('30 player online snapshots maintain independent positions and bounded serialized state',()=>{
 const seats=Array.from({length:30},(_,i)=>({id:'p'+i,name:'Player '+i,look:{character:'c'+i}}));
 const g=createCross('cross',seats,7,START,END,false);
 for(let i=0;i<30;i++)actionCross(g,'p'+i,{kind:'move',dir:i%2?'left':'right'},START);
 const view=publicCross(g,'p0',START+400);
 assert.equal(view.players.length,30);assert.ok(JSON.stringify(view).length<23000);
 assert.equal(view.players[0].x,5.5);assert.equal(view.players[1].x,2.5);
 assert.throws(()=>actionCross(g,'p0',{kind:'move',dir:'warp',lane:24},START+500));
 assert.equal(view.lanes.length,CROSS_FINISH+1)
})

test('four seeded districts provide cars, longer trucks, taxis, logs and rafts without unfair overlap',()=>{
 const laneSets=Array.from({length:12},(_,i)=>crossCourse(i+80));
 assert.equal(CROSS_DISTRICTS.length,4);
 assert.deepEqual(laneSets[0].filter(l=>[0,6,12,18].includes(l.y)).map(l=>l.district),[0,1,2,3]);
 assert.equal(crossDistrict(24),3);
 const variants=new Set(laneSets.flatMap(lanes=>lanes.map(l=>l.vehicle).filter(Boolean)));
 assert.deepEqual(variants,new Set(['car','taxi','truck','log','raft']));
 for(const lanes of laneSets)for(const lane of lanes.filter(l=>l.vehicle)){
  assert.ok(lane.spacing-lane.length>1);
  if(lane.vehicle==='truck')assert.ok(lane.length>1.92);
  if(lane.type==='river')assert.equal(lane.trafficWave,0)
 }
})
test('later traffic speeds up and slows down continuously while river drift remains constant',()=>{
 const road=crossCourse(81)[21],river=crossCourse(81)[18];
 const position=(lane,t)=>crossObstacles(lane,t).find(o=>o.x>=0&&o.x<lane.spacing)?.x;
 assert.ok(road.trafficWave>0);
 const velocity=(lane,t)=>{
  const wrap=(n,m)=>((n%m)+m)%m;
  const a=position(lane,t),b=position(lane,t+60);
  return wrap((b-a)*lane.dir,lane.spacing)/.06;
 };
 const velocities=Array.from({length:55},(_,i)=>velocity(road,i*90));
 assert.ok(velocities.every(v=>v>0&&v<road.speed+.5))
 assert.ok(Math.max(...velocities)-Math.min(...velocities)>.4);
 const riverSpeeds=Array.from({length:18},(_,i)=>velocity(river,i*120));
 assert.ok(riverSpeeds.every(v=>Math.abs(v-river.speed)<1e-8));
})
test('solo course remains realistically beatable across many different seeded traffic patterns',()=>{
 let beatable=0;
 for(let seed=1;seed<=40;seed++){const g=create(seed,true);tickCross(g,END);if(g.players.some(p=>p.bot&&p.finishAt!==null))beatable++;}
 assert.ok(beatable>=38,'bots reached the finish in '+beatable+' courses');
})
