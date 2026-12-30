import {createHockey,stepHockey,hockeyTarget,hockeyIntercept,HOCKEY_SKILLS} from '../arcade/hockey-core.mjs';
const N=100,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
for(const skill of Object.keys(HOCKEY_SKILLS))for(const policy of ['quieto','azar','guiado']){
 let goals=[0,0],wins=[0,0],ties=0,zero=0,stalls=0,max=0,rally=0;
 for(let seed=1;seed<=N;seed++){const g=createHockey({solo:true,skill,mode:'quick'},seed);let n=seed,t=0;
  for(let i=0;i<13000&&g.phase!=='done';i++){
   if(g.phase==='play'&&i%13===0&&policy!=='quieto'){const p=g.puck,m=g.paddles[1];n=(Math.imul(n,1664525)+1013904223)>>>0;
   if(policy==='azar')hockeyTarget(g,1,((n%1000)/999-.5)*77,15+((n>>>16)%1000)/999*47);
   else if(p.y>4&&p.y<m.y+7&&Math.abs(p.x-m.x)<34){hockeyTarget(g,1,clamp(p.x+(p.x*.18),-39,39),Math.max(11,p.y-7));}
   else if(p.vy>6)hockeyTarget(g,1,hockeyIntercept(p,54),54);
   else if(p.y>8)hockeyTarget(g,1,p.x,Math.min(64,p.y+8));
   else hockeyTarget(g,1,clamp(p.x*.28,-18,18),54);}
   stepHockey(g);if(g.event?.seq!==t){t=g.event?.seq;if(g.events.some(e=>e.kind==='stall'&&e.seq===t-1))stalls++;}max=Math.max(max,Math.hypot(g.puck.vx,g.puck.vy));}
  goals[0]+=g.score[0];goals[1]+=g.score[1];if(g.winner==null)ties++;else wins[g.winner]++;if(g.score[0]+g.score[1]===0)zero++;rally+=g.stats[1].longestRally;
 }
 console.log(JSON.stringify({skill,policy,seeds:N,goals,wins,ties,zero,stalls,maxSpeed:+max.toFixed(1),avgRally:+(rally/N).toFixed(1)}))
}
