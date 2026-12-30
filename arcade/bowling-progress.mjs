import {BOWL_FORMATS,BOWL_OIL,BOWL_BALLS,BOWL_THEMES,BOWL_CPU,bowlFrames,bowlSplit,bowlRollType,modernBowlScore} from './bowling-modern.mjs'
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
const count=m=>{let n=0;for(let i=0;i<10;i++)if(m&(1<<i))n++;return n}
export function normalizeBowlingStats(v){
 if(v?.rules!==2||!Object.hasOwn(BOWL_FORMATS,v.format)||!Object.hasOwn(BOWL_OIL,v.oil)||!Object.hasOwn(BOWL_BALLS,v.ball)||!Object.hasOwn(BOWL_THEMES,v.theme)||!Object.hasOwn(BOWL_CPU,v.difficulty)||typeof v.solo!=='boolean'||typeof v.bumpers!=='boolean'||typeof v.ended!=='boolean'||typeof v.completed!=='boolean'||![true,false,null].includes(v.win)||!Array.isArray(v.records)||v.records.length<1||v.records.length>21)return null
 const total=bowlFrames({bowlingVariant:v.format}),frames=Array.from({length:total},()=>[]),records=[],stats={manual:0,rolls:0,strikes:0,spares:0,knocked:0,splits:0,splitMade:0,gutters:0,bounces:0,timeouts:0,maxSpeed:0}
 let idx=0,before=1023,splitPending=false,done=false
 for(const r of v.records){
  if(done||!r||r.frame!==idx||r.roll!==frames[idx].length||r.before!==before||!int(r.standing,0,1023)||(r.standing&before)!==r.standing||r.knocked!==count(before)-count(r.standing)||typeof r.gutter!=='boolean'||typeof r.timeout!=='boolean'||!int(r.speed,0,80)||!int(r.bumps,0,200)||r.timeout&&(r.knocked!==0||r.gutter||r.speed||r.bumps)||r.gutter&&r.knocked!==0||!v.bumpers&&r.bumps)return null
  const f=frames[idx],roll=f.length,last=idx===total-1,{strike,spare}=bowlRollType(f,roll,before,r.knocked,last),split=roll===0&&!strike&&bowlSplit(r.standing),converted=splitPending&&spare
  if(r.strike!==strike||r.spare!==spare||r.split!==split||r.converted!==converted)return null
  records.push({frame:idx,roll,before,standing:r.standing,knocked:r.knocked,strike,spare,split,converted,gutter:r.gutter,timeout:r.timeout,speed:r.speed,bumps:r.bumps})
  stats.manual+=Number(!r.timeout);stats.rolls++;stats.strikes+=Number(strike);stats.spares+=Number(spare);stats.knocked+=r.knocked;stats.splits+=Number(split);stats.splitMade+=Number(converted);stats.gutters+=Number(r.gutter);stats.bounces+=r.bumps;stats.timeouts+=Number(r.timeout);stats.maxSpeed=Math.max(stats.maxSpeed,r.speed)
  splitPending=split;f.push(r.knocked);before=r.standing
  if(last){if(f.length===1&&strike)before=1023;if(f.length===2&&(f[0]===10||f[0]+f[1]===10)){if(f[0]!==10||f[1]===10)before=1023}else if(f.length>=2)done=true;if(f.length===3)done=true}
  else if(strike&&f.length===1||f.length===2){idx++;before=1023;splitPending=false}
 }
 if(!stats.manual||v.completed!==done||v.win!==null&&(!v.ended||!v.completed))return null
 const result=modernBowlScore(frames,total)
 return {rules:2,format:v.format,oil:v.oil,ball:v.ball,theme:v.theme,difficulty:v.difficulty,solo:v.solo,bumpers:v.bumpers,total,frames,records,...stats,score:result.score,rounds:frames.filter(f=>f.length>0).length,ended:v.ended,completed:done,win:v.win}
}
export function bowlingStatsOf(s){
 const g=s.bowling,l=g?.lane,cfg=g?.settings;if(!l||!cfg||!l.stats?.manual)return null
 const ended=s.phase==='results',out=g.outcome,completed=l.done&&!l.retired
 return normalizeBowlingStats({rules:2,format:cfg.bowlingVariant,oil:cfg.bowlingOil,ball:cfg.bowlingBall,theme:cfg.bowlingTheme,difficulty:cfg.bowlingDifficulty,solo:s.code==='SOLO',bumpers:cfg.bowlingBumpers,ended,completed,win:ended&&completed&&out?.competitive?(out.tied&&out.winners.includes(s.me)?null:out.winners.includes(s.me)):null,records:l.records})
}
export const bowlingProgressDetail=s=>{s=normalizeBowlingStats(s);return s?s.rounds+'/'+s.total+' cuadros · '+s.strikes+' strike'+(s.strikes===1?'':'s')+' · '+s.spares+' spare'+(s.spares===1?'':'s')+' · '+s.gutters+' canaleta'+(s.gutters===1?'':'s'):''}
export function accumulateBowlingStats(g,row){const s=normalizeBowlingStats(row.bowlingStats);if(!s)return g;g.bowlRolls=(g.bowlRolls||0)+s.manual;g.bowlStrikes=(g.bowlStrikes||0)+s.strikes;g.bowlSpares=(g.bowlSpares||0)+s.spares;g.bowlSplitMade=(g.bowlSplitMade||0)+s.splitMade;g.bowlClean=(g.bowlClean||0)+Number(s.completed&&!s.gutters&&!s.timeouts);g.bowlPerfect=(g.bowlPerfect||0)+Number(s.completed&&!s.bumpers&&s.format==='classic'&&s.score===300);g.bowlHigh=(g.bowlHigh||0);if(s.completed&&s.format==='classic'&&!s.bumpers)g.bowlHigh=Math.max(g.bowlHigh,s.score);return g}
export function bowlingAchievementMedals(g,pending=false){return [['🎳','Primer strike',g.bowlStrikes>=1],['✨','Diez spares',g.bowlSpares>=10],['🎯','Split convertido',g.bowlSplitMade>=1],['🛡️','Sin canaletas',g.bowlClean>=1],['🏆','Club de 200',g.bowlHigh>=200],['💎','Partida perfecta',g.bowlPerfect>=1]].filter(x=>pending||x[2]).map(([mark,name,earned])=>({mark,name,earned:!!earned}))}
