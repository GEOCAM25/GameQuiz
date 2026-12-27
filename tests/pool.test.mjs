import test from 'node:test'
import assert from 'node:assert/strict'
import {rackPool,simulatePool,legalCue} from '../arcade/pool.mjs'
import {createMatch,addPlayer,begin,gameAction,tick,snapshot} from '../arcade/engine.mjs'
const b=(id,x,y)=>({id,x,y,down:false})
function room(variant='normal',solo=false){
 const r=createMatch({code:solo?'SOLO':'ABCDE',settings:{mode:'pool',poolVariant:variant}});
 addPlayer(r,{id:'a',name:'Uno'},100);if(!solo)addPlayer(r,{id:'b',name:'Dos'},100);
 begin(r,100);return r
}
const hit=(r,a,angle,power,now=100)=>gameAction(r,a,{type:'pool',kind:'shoot',angle,power,seq:r.pool.seq},now)
const settle=r=>tick(r,r.pool.readyAt+1)
test('Pool: normal and rapid racks, deterministic break and legal placement',()=>{
 for(const kind of ['normal','quick']){
   const rack=rackPool(kind);assert.equal(rack.length,kind==='normal'?16:8);
   const shot=simulatePool(rack,0,1);assert.equal(shot.first,1);assert.deepEqual(shot,simulatePool(rack,0,1));
   assert.ok(shot.frames.length>2&&shot.frames.length<=182);
   assert.ok(shot.balls.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)));
 }
 assert.equal(legalCue(rackPool(),690,250),false);assert.equal(legalCue(rackPool(),300,100),true)
})
test('Pool: six pockets, first-contact and scratch detection',()=>{
 const r=simulatePool([b(0,500,220),b(1,500,90)],-Math.PI/2,.50);
 assert.equal(r.first,1);assert.ok(r.potted.includes(1));
 const scratch=simulatePool([b(0,500,100),b(1,300,300)],-Math.PI/2,.4);
 assert.ok(scratch.potted.includes(0));assert.equal(scratch.first,null)
})
test('Pool: two-player turn, no duplicate shots, foul gives ball in hand',()=>{
 const r=room();assert.throws(()=>hit(r,r.players[1],0,1),/turno/);
 r.pool.balls=[b(0,500,100),b(1,800,300),b(8,700,200)];
 hit(r,r.players[0],-Math.PI/2,.4);assert.throws(()=>hit(r,r.players[0],0,.5),/turno/);
 settle(r);assert.equal(r.pool.turn,1);assert.equal(r.pool.ballInHand,true);
 assert.throws(()=>gameAction(r,r.players[1],{type:'pool',kind:'place',seq:r.pool.seq,x:800,y:300},r.pool.readyAt+2),/espacio/);
 gameAction(r,r.players[1],{type:'pool',kind:'place',seq:r.pool.seq,x:300,y:200},r.pool.readyAt+2);
 assert.equal(snapshot(r,'b').pool.balls[0].x,300)
})
test('Pool: normal assigns groups, correct black wins, early black loses',()=>{
 const r=room();r.pool.shots=1;r.pool.balls=[b(0,500,220),b(1,500,90),b(8,800,300),b(9,750,250)];
 hit(r,r.players[0],-Math.PI/2,.5);settle(r);
 assert.equal(r.pool.groups[0],'solids');assert.equal(r.pool.turn,0);
 const t=r.pool.readyAt+2;r.pool.balls=[b(0,500,220),{...b(1,100,100),down:true},b(8,500,90),b(9,750,250)];
 hit(r,r.players[0],-Math.PI/2,.5,t);settle(r);assert.equal(r.pool.winner,0);assert.equal(r.phase,'results')
 const bad=room();bad.pool.shots=1;bad.pool.groups=['solids','stripes'];bad.pool.balls=[b(0,500,220),b(1,200,200),b(8,500,90),b(9,750,250)];
 hit(bad,bad.players[0],-Math.PI/2,.5);settle(bad);assert.equal(bad.pool.winner,1)
})
test('Pool: quick mode and solo machine',()=>{
 const r=room('quick');r.pool.points[0]=3;r.pool.balls=[b(0,500,220),b(1,500,90),b(2,750,250)];
 hit(r,r.players[0],-Math.PI/2,.5);settle(r);assert.equal(r.pool.winner,0);
 const solo=room('normal',true);solo.pool.turn=1;solo.pool.botAt=101;tick(solo,102);assert.ok(solo.pool.shot?.frames.length>2)
})
