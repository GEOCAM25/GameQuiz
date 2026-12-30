// Offline deterministic balance audit. The timing-jitter policies are
// simulations, not human performance or a guarantee of difficulty.
import {createSkill,tickSkill,actionSkill,towerPosition,towerWidthPercent} from '../arcade/rush-skill.mjs';
const count=Math.max(1,Math.min(1000,Number(process.argv[2])||300));
function rng(s){return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
for(const v of [1,2])for(const [policy,jitter] of [['random',null],['casual',130],['careful',45],['expert',12]]){
 const rows=[];
 for(let seed=0;seed<count;seed++){
  const g=createSkill('tower',[{id:'p',name:'P'}],seed,100000,145000,true,v),l=g.lanes.p,random=rng(seed+947);
  while(!g.finished&&!l.done){let t=l.moveAt+80;
   if(jitter===null)t+=Math.round(200+random()*1600);
   else{while(t<g.endAt&&Math.abs(towerPosition(l,t).x-l.center)>.00035)t++;if(t>=g.endAt)break;t=Math.max(l.moveAt+80,t+Math.round((random()*2-1)*jitter));}
   if(t>=g.endAt)break;actionSkill(g,'p',{op:'drop',floor:l.floor,...(v===2?{stamp:t}:{})},t);
  }
  if(!g.finished)tickSkill(g,g.endAt);
  rows.push({floors:l.floor-1,perfect:l.perfect,width:towerWidthPercent(l),score:g.players[0].score,done:l.done,duration:(g.endedAt-g.startAt)/1000})
 }
 const avg=k=>+(rows.reduce((n,r)=>n+Number(r[k]),0)/rows.length).toFixed(2),sorted=rows.map(x=>x.floors).sort((a,b)=>a-b);
 console.log(JSON.stringify({version:v,policy,seeds:count,floors:avg('floors'),perfect:avg('perfect'),width:avg('width'),score:avg('score'),failed:avg('done'),duration:avg('duration'),p10:sorted[Math.floor(count*.1)],p90:sorted[Math.floor(count*.9)]}))
}
