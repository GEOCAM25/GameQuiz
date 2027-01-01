// Synthetic guided controls; not measured player skill. Exercise current
// fairness, slower pace and seeded routes without changing their physics.
import assert from 'node:assert/strict';
import {CROSS_ROUTE_IDS,CROSS_PACES,createCrossV3,tickCrossV3,actionCrossV3,crossPreview,crossLandingSafe,crossRaceRank} from '../arcade/cross-modern.mjs';
const n=Number(process.argv[2])||200,start=10000,end=start+60000;
const totals={sessions:0,actions:0,finished:0,wins:0,falls:0,failures:0};
function random(seed){let x=(seed^0x99893)>>>0;return()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)}
for(const pace of Object.keys(CROSS_PACES))for(const route of CROSS_ROUTE_IDS){
 const stats={pace,route,races:0,finished:0,wins:0,avgBest:0,falls:0,fastestCPU:null,actions:0};
 for(let seed=0;seed<n;seed++){
  const g=createCrossV3('cross',[{id:'p',name:'QA'}],seed,start,end,true,{route,pace,fair:true}),p=g.players[0],r=random(seed);let ready=start;
  const pre=g.players.map(x=>[x.lane,x.hops]);tickCrossV3(g,start-1);assert.deepEqual(g.players.map(x=>[x.lane,x.hops]),pre);assert.ok(pre.every(x=>x[0]===0&&x[1]===0));
  for(let t=start;t<end&&!g.finished;t+=50){
   tickCrossV3(g,t);if(g.finished||p.finishAt!=null||p.respawnAt||p.hop||t<p.nextMoveAt||t<ready)continue;
   let dir=null;const up=crossPreview(g,p,'up',t);if(up?.safe)dir='up';else{
    const here=g.lanes[p.lane],sides=r()<.5?['left','right']:['right','left'];for(const side of sides){const c=crossPreview(g,p,side,t);if(c?.safe&&crossLandingSafe(g,p.lane+1,c.x,c.at+260)){dir=side;break}}
    if(!dir&&here.type==='river'&&(p.x<.7||p.x>8.3)){for(const side of p.x<.7?['right','down']:['left','down'])if(crossPreview(g,p,side,t)?.safe){dir=side;break}}
   }
   ready=t+(dir?250+Math.floor(r()*160):100);if(dir&&actionCrossV3(g,'p',{kind:'move',dir,seq:p.moveSeq},t))stats.actions++;
  }
  tickCrossV3(g,end);assert.ok(g.finished);assert.ok(p.best>=0&&p.best<=24);assert.ok(p.safeLandings<=p.hops);assert.ok(p.score>=0&&p.misses>=0);assert.ok(g.players.every(x=>x.best>=0&&x.best<=24));
  stats.races++;stats.avgBest+=p.best;stats.falls+=p.misses;if(p.finishAt!=null)stats.finished++;if(g.winners.includes('p'))stats.wins++;for(const b of g.players.slice(1))if(b.finishAt!=null){const t=b.finishAt-start;stats.fastestCPU=stats.fastestCPU==null?t:Math.min(t,stats.fastestCPU)}assert.ok(crossRaceRank(g.players,'p',start)>=1);
 }
 stats.avgBest=Math.round(stats.avgBest/n*100)/100;for(const k of ['finished','wins','falls','actions'])totals[k]+=stats[k];totals.sessions+=stats.races;console.log(JSON.stringify(stats));
}
console.log(JSON.stringify(totals));
