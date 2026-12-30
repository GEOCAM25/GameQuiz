// Course QA solver (not part of player controls): explore bounded candidate shots
// and verify a navigable route for each course and difficulty.
import {modernGolfRoute,simulateModernGolf} from '../arcade/golf-modern.mjs';
import {performance} from 'node:perf_hooks';
const choose=(c,b)=>Math.hypot(c.hole[0]-b.x,c.hole[1]-b.y)+(c.portals.length&&b.x<380?-180:0);
export function solveGolf(c){
 let beam=[{x:c.start[0],y:c.start[1],strokes:0,shots:[]}];
 const seen=new Set();let tries=0;
 for(let turn=0;turn<c.maxStrokes;turn++){
  const next=[];
  for(const b of beam){
   const targets=[c.hole,...c.portals.flat(),...c.walls.flatMap(([x,y,w,h])=>[[x-23,y-23],[x+w+23,y-23],[x-23,y+h+23],[x+w+23,y+h+23]])];
   const angles=[...Array.from({length:32},(_,i)=>i*Math.PI/16),...targets.map(t=>Math.atan2(t[1]-b.y,t[0]-b.x))];
   for(const a of angles)for(const p of [.18,.35,.52,.7,.85,1]){
    const shot=simulateModernGolf(c,b,a,p);tries++;
    const route=[...b.shots,{a,p}];if(shot.sunk)return {shots:route,tries};
    if(shot.penalty||shot.strokes>=c.maxStrokes)continue;
    const key=[Math.round(shot.x/15),Math.round(shot.y/15)].join(':');if(seen.has(key))continue;seen.add(key);
    next.push({x:shot.x,y:shot.y,strokes:shot.strokes,shots:route});
   }
  }
  beam=next.sort((a,b)=>choose(c,a)-choose(c,b)).slice(0,25);
  if(!beam.length)break;
 }
 return {shots:null,tries};
}
if(process.argv[1]?.endsWith('golf-solve.mjs'))for(const difficulty of ['easy','normal','hard'])for(const c of modernGolfRoute({golfHoles:12,golfDifficulty:difficulty})){const t=performance.now(),r=solveGolf(c);console.log(c.id,difficulty,r.shots?.length??'FAIL',r.tries,Math.round(performance.now()-t)+'ms',JSON.stringify(r.shots))}
