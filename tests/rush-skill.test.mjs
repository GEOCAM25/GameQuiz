import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkill,tickSkill,actionSkill,publicSkill,orchard,fruitPosition,towerPosition,fruitStage,fruitKeySlot,fruitComboRemaining,towerStage,towerAlignment} from '../arcade/rush-skill.mjs';
const players=[{id:'a',name:'A',look:{character:'c0'}},{id:'b',name:'B',look:{character:'c1'}}];
const start=10000;
test('fruit orchard seeded, visible parabolic motion and escalating waves, same course for all participants',()=>{
 const i=orchard(21,start,start+30000),j=orchard(21,start,start+30000);
 assert.deepEqual(i,j);assert.notDeepEqual(i,orchard(22,start,start+30000));
 assert.ok(i.length>50&&i.some(x=>x.kind==='bomb'));
 assert.equal(new Set(i.map(x=>x.id)).size,i.length);
 for(const f of i){assert.ok(f.at>=start&&f.at<start+30000);assert.equal(fruitPosition(f,f.at).y,1.12);assert.ok(Math.abs(fruitPosition(f,f.at+f.duration/2).y-f.peak)<.000001);}
 const g=createSkill('fruit',players,21,start,start+30000);
 assert.deepEqual(publicSkill(g,'a').items,publicSkill(g,'b').items);
});
test('fruit score authoritatively computed, combo bonuses, bombs, expiry, duplicate and future cuts',()=>{
 const g=createSkill('fruit',players,2,start,start+30000);
 const f=g.items[0],f2=g.items[1],bomb=g.items.find(i=>i.kind==='bomb');
 assert.throws(()=>actionSkill(g,'a',{op:'slice',target:f.id},start-1));
 assert.equal(actionSkill(g,'a',{op:'slice',target:bomb.id},start+300),false);
 assert.equal(actionSkill(g,'a',{op:'slice',target:f.id,score:999999},f.at+400),true);
 assert.equal(actionSkill(g,'a',{op:'slice',target:f.id},f.at+800),false);
 actionSkill(g,'a',{op:'slice',targets:[f2.id,f2.id]},f2.at+450);
 assert.equal(g.players[0].score,110);assert.equal(g.lanes.a.combo,2);assert.equal(g.players[1].score,0);
 actionSkill(g,'a',{op:'slice',target:bomb.id},bomb.at+800);
 assert.equal(g.players[0].score,35);assert.equal(g.lanes.a.combo,0);assert.equal(g.lanes.a.bombs,1);
 assert.equal(actionSkill(g,'b',{op:'slice',target:f.id},f.at+f.duration+451),false);
 assert.throws(()=>actionSkill(g,'unknown',{op:'slice',target:f.id},f.at+500));
 const pub=publicSkill(g,'a');assert.equal(pub.lane.cuts.length,3);assert.ok(!Object.hasOwn(pub,'lanes'));
 tickSkill(g,start+30000);assert.equal(g.finished,true);assert.deepEqual(g.winners,['a']);
 assert.throws(()=>actionSkill(g,'a',{op:'slice',target:f.id},start+30001));
});
test('fruit supports a thirty-seat room with isolated scores, covers disconnection and tie',()=>{
 const many=Array.from({length:30},(_,i)=>({id:'p'+i,name:'P'+i}));
 const g=createSkill('fruit',many,12,start,start+30000);
 const f=g.items[0];for(const p of many)actionSkill(g,p.id,{op:'slice',target:f.id},f.at+500);
 g.players[0].left=true;assert.throws(()=>actionSkill(g,'p0',{op:'slice',target:f.id},f.at+600));
 tickSkill(g,start+30000);assert.equal(g.winners.length,29);assert.ok(!g.winners.includes('p0'));assert.equal(publicSkill(g,'p29').players.length,30);
});
function align(lane,target){
 for(let t=lane.moveAt+100;t<lane.moveAt+12000;t+=1){if(Math.abs(towerPosition(lane,t).x-target)<.0004)return t}
 throw Error('alignment impossible');
}
test('tower server aligns exact blocks, awards perfect streak, shrinks partial overlap and eliminates misses',()=>{
 const g=createSkill('tower',players,5,start,start+45000);
 const a=g.lanes.a,b=g.lanes.b;
 const t1=align(a,.5);actionSkill(g,'a',{op:'drop',floor:1,x:99},t1);
 assert.equal(a.floor,2);assert.equal(a.width,.56);assert.equal(a.perfect,1);assert.equal(g.players[0].score,150);
 assert.throws(()=>actionSkill(g,'a',{op:'drop',floor:1},t1+10));
 const t2=align(a,.5);actionSkill(g,'a',{op:'drop',floor:2},t2);
 assert.equal(a.width,.56);assert.equal(a.streak,2);assert.equal(g.players[0].score,320);
 const t3=align(a,.71);actionSkill(g,'a',{op:'drop',floor:3},t3);
 assert.ok(a.width<.36&&a.width>.33);assert.ok(a.feedback.removed.width>0);assert.equal(a.streak,0);
 const miss=align(a,.14);actionSkill(g,'a',{op:'drop',floor:4},miss);
 assert.equal(a.done,true);assert.equal(g.finished,false);
 assert.throws(()=>actionSkill(g,'a',{op:'drop',floor:4},miss+500));
 assert.ok(!publicSkill(g,'b').lane.done);assert.equal(b.floor,1);
 g.players[1].left=true;tickSkill(g,miss+1000);assert.equal(g.finished,true);assert.deepEqual(g.winners,['a']);
});
test('tower handles long idle, exact deadline, JSON-safe state and missing player',()=>{
 const g=createSkill('tower',[players[0]],'seed',start,start+45000,true);
 const k=publicSkill(g,'not-a-player');assert.equal(k.lane,null);
 assert.ok(JSON.stringify(g).length<2000);
 assert.equal(towerPosition(g.lanes.a,start).x,.14);
 tickSkill(g,start+45001);assert.equal(g.finished,true);
 assert.equal(g.endedAt,start+45000);
});


test('fruit stage and stable numbered keyboard targets remain unambiguous throughout a seeded run',()=>{
 const i=orchard('share-series',start,start+30000);
 assert.deepEqual([0,8999,9000,19999,20000,30000].map(t=>fruitStage(t).index),[1,1,2,2,3,3]);
 // Every flight-start and flight-end event (and arbitrary time between) is
 // checked: no overlapping flight can claim the same visible key.
 const boundaries=i.flatMap(f=>[f.at,f.at+f.duration]);
 for(const t of boundaries){
  const active=i.filter(f=>t>=f.at&&t<=f.at+f.duration);
  const slots=active.map(fruitKeySlot);
  assert.ok(slots.every(x=>x>=1&&x<=9));
  assert.equal(new Set(slots).size,slots.length);
 }
 for(const f of i)assert.equal(fruitKeySlot(f),fruitKeySlot({...f}));
 const g=createSkill('fruit',players,'share-series',start,start+30000);
 const at=i[0].at+800;
 assert.equal(fruitComboRemaining(g.lanes.a,at),0);
 actionSkill(g,'a',{op:'slice',target:i[0].id},at);
 assert.equal(fruitComboRemaining(g.lanes.a,at),1);
 assert.equal(fruitComboRemaining(g.lanes.a,at+650),.5);
 assert.equal(fruitComboRemaining(g.lanes.a,at+1300),0);
 assert.equal(g.players[0].score,50);
});

test('tower alignment coach agrees exactly with scoring windows and progression changes no rules',()=>{
 assert.deepEqual([1,5,6,10,11,20,21].map(n=>towerStage(n).index),[1,1,2,2,3,3,4]);
 const g=createSkill('tower',players,'share-series',start,start+45000);
 const a=g.lanes.a;
 const t=align(a,.5),cue=towerAlignment(a,t);
 assert.equal(cue.perfect,true);assert.ok(cue.ratio>.999);assert.equal(cue.miss,false);
 actionSkill(g,'a',{op:'drop',floor:1},t);
 assert.equal(g.players[0].score,150);
 const t2=align(a,.78),cue2=towerAlignment(a,t2);
 assert.equal(cue2.perfect,false);assert.ok(cue2.ratio>.49&&cue2.ratio<.51);
 actionSkill(g,'a',{op:'drop',floor:2},t2);
 assert.equal(g.players[0].score,250);
});
