import test from 'node:test'
import assert from 'node:assert/strict'
import {ALL_PINS,bowlingScore,newBowlingLane,settleBowlLane,simulateBowl} from '../arcade/bowling.mjs'
import {createMatch,addPlayer,begin,gameAction,tick,snapshot} from '../arcade/engine.mjs'
test('Bowling: official tenpin totals, strikes, spares and open frames',()=>{
 const perfect=Array.from({length:10},(_,i)=>i===9?[10,10,10]:[10])
 assert.equal(bowlingScore(perfect).score,300)
 assert.equal(bowlingScore(Array.from({length:10},(_,i)=>i===9?[5,5,5]:[5,5])).score,150)
 assert.equal(bowlingScore(Array.from({length:10},()=>[9,0])).score,90)
 assert.deepEqual(bowlingScore([[10],[7,3],[6,2]],3).values,[20,36,44]);
 assert.equal(bowlingScore([[10],[]],2).values[0],null)
})
test('Bowling: tenth frame bonus resets correctly',()=>{
 const l=newBowlingLane(0,10);l.index=9;
 settleBowlLane(l,{knocked:10,standing:0},1);assert.equal(l.standing,ALL_PINS);assert.equal(l.done,false)
 settleBowlLane(l,{knocked:7,standing:7},2);assert.equal(l.standing,7);assert.equal(l.done,false)
 settleBowlLane(l,{knocked:3,standing:0},3);assert.equal(l.done,true);assert.deepEqual(l.frames[9],[10,7,3])
 const s=newBowlingLane(0,3);s.index=2;settleBowlLane(s,{knocked:7,standing:7},1);settleBowlLane(s,{knocked:3,standing:0},2);assert.equal(s.standing,ALL_PINS);assert.equal(s.done,false);settleBowlLane(s,{knocked:10,standing:0},3);assert.equal(s.done,true)
})
test('Bowling: pocket strikes, head-on split, gutter, deterministic collisions',()=>{
 const shot=(x,angle=0,power=.85,spin=0,mask=ALL_PINS)=>simulateBowl(mask,{x,angle,power,spin})
 const r=shot(8);assert.equal(r.knocked,10);assert.deepEqual(r,shot(8))
 assert.ok(shot(0).knocked<10);assert.equal(shot(38,.12).gutter,true);assert.equal(shot(38,.12).knocked,0)
 assert.equal(shot(8,0,.85,0,1).knocked,1)
 assert.ok(r.frames.length>12&&r.frames.length<120)
 assert.throws(()=>shot(500),/Ajusta/)
})
test('Bowling: simultaneous lanes, private animation, rejected duplicate and full rapid result',()=>{
 const r=createMatch({code:'ABCDE',settings:{mode:'bowling',bowlingVariant:'quick'}})
 for(const id of ['A','B'])addPlayer(r,{id,name:id},0);begin(r,0)
 let t=100
 for(let i=0;i<5;i++){
   for(const p of r.players){
     const l=r.bowling.lanes[p.id]
     const a={type:'bowling',seq:l.seq,x:8,angle:0,power:.85,spin:0};
     gameAction(r,p,a,t);assert.throws(()=>gameAction(r,p,a,t),/Espera/)
     assert.equal(snapshot(r,p.id).bowling.lane.shot.knocked,10)
     assert.equal(snapshot(r,p.id).bowling.lanes,undefined)
   }
   t=Math.max(...Object.values(r.bowling.lanes).map(l=>l.shot.readyAt))+1;tick(r,t)
 }
 assert.equal(r.phase,'results')
 assert.equal(r.players[0].score,90);assert.equal(r.players[1].score,90)
})
