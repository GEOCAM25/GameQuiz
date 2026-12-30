import {modernBowlSettings,modernBowlLane,modernBotShot,simulateModernBowl,settleModernBowlLane,modernBowlScore} from '../arcade/bowling-modern.mjs'
for(const level of ['easy','normal','hard']){
 let games=0,score=0,strikes=0,perfect=0
 for(const oil of ['house','dry','sport'])for(const ball of ['light','medium','heavy'])for(let seed=1;seed<=30;seed++){
  const cfg=modernBowlSettings({bowlingVariant:'quick',bowlingOil:oil,bowlingBall:ball,bowlingDifficulty:level}),lane=modernBowlLane(0,3,cfg)
  while(!lane.done){const control=modernBotShot(lane,cfg,seed,0),shot=simulateModernBowl(lane.standing,control,cfg,false,lane.positions);settleModernBowlLane(lane,shot,0,cfg)}
  const n=modernBowlScore(lane.frames,3).score;games++;score+=n;strikes+=lane.stats.strikes;perfect+=Number(n===90)
 }
 console.log(level,{games,meanScore:+(score/games).toFixed(1),strikesPerGame:+(strikes/games).toFixed(2),perfect})
}
