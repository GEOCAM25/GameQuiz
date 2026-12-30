// Synthetic (not human) control policies using only known course and input.
import assert from 'node:assert/strict';
import {CROSS_ROUTE_IDS,CROSS_PACES,createCrossV3,tickCrossV3,actionCrossV3,crossPreview,crossLandingSafe} from '../arcade/cross-modern.mjs';
const seeds=Number(process.argv[2])||100,start=1000,end=61000;
function rng(seed){let x=seed>>>0;return()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)}
for(const route of CROSS_ROUTE_IDS)for(const pace of Object.keys(CROSS_PACES))for(const policy of ['azar','guiado']){
 let sum={finish:0,progress:0,misses:0,safe:0,time:0,near:0};
 for(let seed=0;seed<seeds;seed++){
  const g=createCrossV3('cross',[{id:'p',name:'QA'}],seed,start,end,false,{route,pace}),r=rng(seed+404),p=g.players[0];let ready=start;
  for(let t=start;t<end&&!g.finished;t+=50){
   tickCrossV3(g,t);if(g.finished||p.respawnAt||p.hop||t<p.nextMoveAt||t<ready)continue;
   let dir=null;
   if(policy==='azar'){const a=r();dir=a<.7?'up':a<.85?'left':'right';ready=t+400+Math.floor(r()*150)}
   else{
    let up=crossPreview(g,p,'up',t);if(up?.safe)dir='up';else{
     for(const side of r()<.5?['left','right']:['right','left']){let c=crossPreview(g,p,side,t);if(c?.safe&&crossLandingSafe(g,p.lane+1,c.x,c.at+270)){dir=side;break}}
     if(!dir&&g.lanes[p.lane].type==='river'&&p.x<.6||!dir&&g.lanes[p.lane].type==='river'&&p.x>8.4){let back=crossPreview(g,p,'down',t);if(back?.safe)dir='down'}
    }
    ready=t+(dir?280+Math.floor(r()*140):100);
   }
   if(dir)actionCrossV3(g,'p',{kind:'move',dir,seq:p.moveSeq},t);
  }
  tickCrossV3(g,end);
  assert.ok(p.best>=0&&p.best<=24&&p.score>=0&&p.misses>=0);assert.ok(p.safeLandings<=p.hops);assert.ok(g.finished);
  sum.progress+=p.best;sum.misses+=p.misses;sum.safe+=p.safeLandings;sum.near+=p.nearMisses;if(p.finishAt!=null){sum.finish++;sum.time+=p.finishAt-start}
 }
 console.log(JSON.stringify({route,pace,policy,seeds,...sum,avgProgress:Math.round(sum.progress/seeds*100)/100,avgMisses:Math.round(sum.misses/seeds*100)/100,avgFinishSeconds:sum.finish?Math.round(sum.time/sum.finish/100)/10:null}));
}
