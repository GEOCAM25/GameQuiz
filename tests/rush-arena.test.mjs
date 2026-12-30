import test from 'node:test'
import assert from 'node:assert/strict'
import {createArena,tickArena,actionArena,publicArena,leaveArena} from '../arcade/rush-arena.mjs'
const players=[{id:'a',name:'Ana',look:{character:'c0'}},{id:'b',name:'Beto',look:{character:'c1'}},{id:'c',name:'Cami',look:{character:'c2'}}];
const make=(mode,solo=false)=>createArena(mode,solo?[players[0]]:players,42,3000,mode==='crown'?93000:63000,solo);
test('express arenas share countdown, input validation, bounded field and deterministic updates',()=>{
 const a=make('bomb'),b=make('bomb');assert.equal(actionArena(a,'a',{kind:'move',dx:1,dy:0},2990),false)
 assert.throws(()=>actionArena(a,'ghost',{kind:'move',dx:1,dy:0},3000),/habilitado/)
 assert.throws(()=>actionArena(a,'a',{kind:'move',dx:Infinity,dy:0},3000),/inválido/)
 assert.throws(()=>actionArena(a,'a',{kind:'move',dx:100,dy:0},3000),/inválido/)
 for(const g of [a,b]){
   for(let i=3000;i<7000;i+=100){if(i%300===0)actionArena(g,'a',{kind:'move',dx:1,dy:1},i);tickArena(g,i);}
 }
 assert.deepEqual(a,b);assert.ok(a.players.every(p=>p.x>=.35&&p.x<=a.size-.35&&p.y>=.35&&p.y<=a.size-.35))
 assert.ok(a.seq>0);assert.equal(actionArena(a,'a',{kind:'move',dx:0,dy:0},7000),true);tickArena(a,7400);assert.equal(a.players[0].vx,0)
});
test('hot potato passes and does not reset shared fuse; explosion eliminates exactly one player',()=>{
 const g=make('bomb'),owner=g.players.find(p=>p.id===g.holder),receiver=g.players.find(p=>p!==owner),fuse=g.fuseAt;
 owner.x=5;owner.y=5;receiver.x=5.5;receiver.y=5;
 tickArena(g,g.transferAt+100);
 assert.equal(g.holder,receiver.id);assert.equal(g.fuseAt,fuse);assert.equal(owner.passes,1);
 // Separate both so it can't immediately pass back.
 receiver.x=1;receiver.y=1;owner.x=9;owner.y=9;
 tickArena(g,fuse);
 assert.equal(receiver.eliminated,true);assert.equal(g.players.filter(p=>p.eliminated).length,1);
 assert.notEqual(g.holder,receiver.id);assert.equal(g.event.kind,'boom');
});
test('crown awards points only for actual carry time and can be stolen',()=>{
 const g=make('crown'),owner=g.players.find(p=>p.id===g.holder),other=g.players.find(p=>p!==owner);
 owner.x=5;owner.y=5;other.x=5.5;other.y=5;
 tickArena(g,g.transferAt+100);assert.equal(g.holder,other.id);assert.ok(owner.score>0)
 owner.x=1;owner.y=1;other.x=8;other.y=8;
 tickArena(g,g.stepAt+1000);assert.ok(other.score>=10)
 tickArena(g,93000);assert.equal(g.finished,true);assert.ok(g.winners.length);assert.ok(g.players.reduce((sum,p)=>sum+p.carryMs,0)<=90000)
});
test('floor warnings, holes, and jumping are resolved on authoritative board',()=>{
 const g=make('floor'),a=g.players[0];a.x=4.5;a.y=4.5;
 tickArena(g,3100);const index=4*g.size+4,deadline=g.tiles[index];
 assert.ok(deadline>3100);assert.equal(a.touched,1);
 actionArena(g,'a',{kind:'special'},deadline-200);tickArena(g,deadline+50);assert.equal(g.tiles[index],-1);assert.equal(a.eliminated,false)
 actionArena(g,'a',{kind:'move',dx:1,dy:0},deadline+100);tickArena(g,deadline+400);assert.equal(a.eliminated,false)
 const b=g.players.find(p=>p.id==='b');assert.equal(b.eliminated,true)
});
test('all three solo games have real deterministic opponents, finish under their deadline and publish winner IDs',()=>{
 for(const mode of ['bomb','crown','floor']){
   const g=make(mode,true);assert.ok(g.players.length>=5);assert.ok(g.players.some(x=>x.bot));
   for(let t=3000;t<=g.endAt+100&&!g.finished;t+=100){
     if(t%300===0)actionArena(g,'a',{kind:'move',dx:Math.sin(t/1000),dy:Math.cos(t/1300)},t)
     if(t%1800===0)actionArena(g,'a',{kind:'special'},t);
     tickArena(g,t)
   }
   assert.ok(g.finished,mode);assert.ok(g.winners.length);assert.ok(g.finishedAt<=g.endAt)
   const view=JSON.parse(JSON.stringify(publicArena(g,'a',g.endAt)));
   assert.ok(view.players.every(p=>Number.isFinite(p.score)&&!Object.hasOwn(p,'inputUntil')))
   assert.ok(view.winners.every(id=>view.players.some(p=>p.id===id)))
 }
});
test('players who leave cannot keep or win an objective; held bomb/crown transfers safely',()=>{
 for(const mode of ['bomb','crown']){
   const g=make(mode),owner=g.players.find(p=>p.id===g.holder);owner.left=true;tickArena(g,3100);
   assert.ok(owner.eliminated);assert.notEqual(owner.id,g.holder);
   tickArena(g,g.endAt);assert.ok(!g.winners.includes(owner.id));
 }
 const floor=make('floor');leaveArena(floor,'a',3100);assert.equal(floor.players[0].eliminated,true)
});
test('shared turbo stations recharge authoritatively and never reset possession or fuse',()=>{
 for(const mode of ['bomb','crown']){
   const g=make(mode),p=g.players[0],pad=g.pads[0],holder=g.holder,fuse=g.fuseAt;
   p.x=pad.x-.3;p.y=pad.y;
   actionArena(g,p.id,{kind:'move',dx:1,dy:0},3000);
   tickArena(g,3100);
   assert.equal(pad.readyAt,9100);
   assert.equal(p.boostUntil,4000);
   assert.equal(g.holder,holder);assert.equal(g.fuseAt,fuse);
   const q=g.players[1];q.x=pad.x-.3;q.y=pad.y;
   actionArena(g,q.id,{kind:'move',dx:1,dy:0},3100);
   tickArena(g,3200);assert.equal(q.boostUntil,0);
   const snap=publicArena(g,p.id,3200);
   assert.deepEqual(snap.pads,g.pads);snap.pads[0].readyAt=0;assert.equal(pad.readyAt,9100);
   // Re-enter after cooldown with the same participant.
   tickArena(g,8950);p.x=pad.x-.3;p.y=pad.y;
   actionArena(g,p.id,{kind:'move',dx:1,dy:0},9050);
   tickArena(g,9200);assert.ok(pad.readyAt>=15100);
 }
 assert.deepEqual(publicArena(make('floor'),'a',3000).pads,[]);
});
