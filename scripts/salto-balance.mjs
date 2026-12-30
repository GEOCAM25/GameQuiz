// Balance reproducible for a simulated player with input sampled every 3 frames
// and an occasional neutral input. Not an estimate of actual human win rates.
import {modernTrack,modernRunner,modernStep,modernPilot,modernBotFinish} from '../arcade/race-modern.mjs'
import {seeded} from '../arcade/engine.mjs'
for(const difficulty of ['easy','normal','hard']){
 let finished=0,qualified=0,times=0,falls=0,all=0
 for(let track=0;track<10;track++)for(let seed=1;seed<=24;seed++){
  const rng=seeded(seed*741+track),p=modernRunner(),q=modernTrack(track,difficulty),bot=['bot0','bot1','bot2'].map(b=>modernBotFinish(q,b)).sort((a,b)=>a-b);let k=1
  while(p.f<2250&&!p.finish){if(p.f%3===0)k=modernPilot(p,q);if(rng()<.018)k=1;modernStep(p,q,k)}
  all++;if(p.finish){finished++;times+=p.finish;falls+=p.miss;if(p.finish<bot[2])qualified++}
 }
 console.log(difficulty,{all,finished,qualified,meanTime:+(times/finished/30).toFixed(2),meanFalls:+(falls/finished).toFixed(2)})
}
