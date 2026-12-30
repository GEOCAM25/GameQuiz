import {tracks,circuit,clamp} from '../arcade/formula.mjs';
import {createGP,driveGP,gpPosition,gpFinishResults,GP_STEP} from '../arcade/formula-modern.mjs';
const quantile=(a,q)=>a.sort((a,b)=>a-b)[Math.min(a.length-1,Math.floor(a.length*q))];
const mode=process.argv[2]==='standard'?'standard':'endurance',laps=mode==='standard'?3:5;
let totalSteps=0,totalRuns=0;
for(const difficulty of ['rookie','normal','pro']){
 const results=[];
 for(const [index,spec] of tracks.entries())for(const seed of [11,53,91])for(const policy of ['assist','guided','manual']){
  const tr=circuit(spec),g=createGP(tr,{difficulty,mode,seed:seed+100*index});
  let steps=0,maxX=0,backwards=0;
  while(!g.finish&&steps<54000){
    const steer=policy==='assist'?0:clamp((tr.at(g.d+g.v*.07).curve-.011*g.x-.225*g.yaw)*Math.max(.007*g.v*g.v,13.34),-1,1),old=g.d;
    driveGP(tr,g,{gas:true,assist:policy!=='manual',steer,boost:policy==='guided'&&Math.abs(tr.at(g.d).curve)<.003},GP_STEP);
    maxX=Math.max(maxX,Math.abs(g.x));if(g.d<old-1e-9)backwards++;steps++;
  }
  totalSteps+=steps;totalRuns++;
  const list=gpFinishResults(g),covered=g.sectorHistory.reduce((sum,s)=>sum+s.seconds,0);
  if(!g.finish||g.laps.length!==laps||g.sectorHistory.length!==laps*3||list.length!==6||list.some((v,i)=>v.time==null||(i>0&&v.time<list[i-1].time))||Math.abs(covered-g.time)>1e-7||maxX>8.25||backwards)throw Error(JSON.stringify({difficulty,policy,index,seed,steps,backwards,maxX,laps:g.laps.length,covered,time:g.time,results:list}));
  results.push({policy,win:gpPosition(g)===1,time:g.time,contacts:g.contacts,clean:g.cleanLaps});
 }
 for(const policy of ['assist','guided','manual']){
  const a=results.filter(r=>r.policy===policy);console.log(JSON.stringify({difficulty,policy,runs:a.length,wins:a.filter(r=>r.win).length,medianSeconds:+quantile(a.map(r=>r.time),.5).toFixed(2),p95Seconds:+quantile(a.map(r=>r.time),.95).toFixed(2),medianContacts:quantile(a.map(r=>r.contacts),.5),cleanLaps:a.reduce((s,v)=>s+v.clean,0)}));
 }
}
console.log(JSON.stringify({mode,totalRuns,totalSteps,verified:'finish order, all '+laps*3+' sectors, no backwards travel, bounds'}));
