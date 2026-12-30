import test from 'node:test'
import assert from 'node:assert/strict'
import {createArena,tickArena,actionArena,crownCanSteal} from '../arcade/rush-arena.mjs'

test('crown solo stays beatable across the three arenas without idle wins or frantic ping-pong',()=>{
 let wins=0,idleWins=0,changes=0;
 const maps=new Set();
 for(let seed=1;seed<=120;seed++){
  for(const idle of [false,true]){
   const g=createArena('crown',[{id:'human',name:'QA'}],seed,3000,93000,true),p=g.players[0];maps.add(g.arenaTheme);
   for(let t=g.startAt;t<=g.endAt&&!g.finished;t+=100){
    if(!idle&&t%200===0){
     const h=g.players.find(q=>q.id===g.holder),others=g.players.filter(q=>q!==p&&!q.left);
     const target=h===p?others.sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0]:h;
     let dx=target.x+target.vx*.15-p.x,dy=target.y+target.vy*.15-p.y;
     if(h===p){dx=-dx;dy=-dy;if(p.x<1&&dx<0||p.x>g.size-1&&dx>0)dx=(g.size/2-p.x)*.5;if(p.y<1&&dy<0||p.y>g.size-1&&dy>0)dy=(g.size/2-p.y)*.5}
     const n=Math.max(1,Math.hypot(dx,dy));actionArena(g,p.id,{kind:'move',dx:dx/n,dy:dy/n},t);
     if(t-p.specialAt>=2600||crownCanSteal(g,p,t)&&Math.hypot(h.x-p.x,h.y-p.y)<1.55)actionArena(g,p.id,{kind:'special'},t);
    }
    tickArena(g,t);
   }
   assert.ok(g.finished);assert.ok(g.crownChanges<=42);
   if(idle){if(g.winners.includes(p.id))idleWins++}
   else {changes+=g.crownChanges;if(g.winners.includes(p.id))wins++}
  }
 }
 assert.equal(maps.size,3);assert.equal(idleWins,0);assert.ok(wins>=10&&wins<=60,{wins});assert.ok(changes/120<39);
});
