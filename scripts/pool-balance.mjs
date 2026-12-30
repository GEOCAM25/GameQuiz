// Deterministic simulated opponent matches with shared solver; not predictions of human skill.
import {createMatch,addPlayer,begin,gameAction,tick} from '../arcade/engine.mjs';
import {modernPoolBot} from '../arcade/pool-modern.mjs';
import {performance} from 'node:perf_hooks';
const count=Math.max(1,Math.min(100,Number(process.argv[2])||10));
for(const variant of ['normal','quick','nine'])for(const difficulty of ['easy','normal','hard']){
 let wins=0,ties=0,finished=0,shots=0,fouls=0,legal=0,timings=[];
 for(let i=0;i<count;i++){
  const r=createMatch({code:'ABCDE',seed:i+19,settings:{mode:'pool',poolRules:2,poolVariant:variant,poolCPU:difficulty,poolSeries:1,poolClock:30}});addPlayer(r,{id:'a',name:'QA A'},1000);addPlayer(r,{id:'b',name:'QA B'},1000);begin(r,1000);const g=r.pool;g.turn=i%2;
  for(let n=0;n<130&&r.phase==='pool';n++){
   const id=g.ids[g.turn],p=r.players.find(x=>x.id===id),old=g.settings.poolCPU;g.settings.poolCPU=id==='a'?difficulty:'normal';let at=g.readyAt+1,t=performance.now(),cmd=modernPoolBot(g,r.seed);timings.push(performance.now()-t);g.settings.poolCPU=old;
   if(cmd.place&&g.ballInHand)gameAction(r,p,{type:'pool',kind:'place',seq:g.seq,...cmd.place},at);
   gameAction(r,p,{type:'pool',kind:'shoot',seq:g.seq,...cmd},at+1);tick(r,g.readyAt+1);
  }
  shots+=g.shots;fouls+=g.stats[0].fouls;legal+=g.stats[0].legal;if(g.finished){finished++;if(g.winner===0)wins++;if(g.winner===-1)ties++}
 }
 timings.sort((a,b)=>a-b);console.log(JSON.stringify({variant,difficulty,count,wins,ties,finished,averageShots:Math.round(shots/count*10)/10,fouls,legal,p95ms:+timings[Math.floor(timings.length*.95)].toFixed(2),maxms:+timings.at(-1).toFixed(2)}));
}
