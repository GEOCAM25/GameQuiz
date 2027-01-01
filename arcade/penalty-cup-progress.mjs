import {makePenaltyCup,currentPenalty,resolveShot,resolveSave,penaltyResult,seedForDay,penaltyDifficulties} from './penalty-cup-core.mjs'
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s
const validZone=z=>Number.isInteger(z)&&z>=0&&z<6
export function normalizePenaltyCupStats(value){
 if(!value||typeof value!=='object'||value.rules!==1||!['copa','diario'].includes(value.mode)||!Object.hasOwn(penaltyDifficulties,value.difficulty)||!Number.isInteger(value.seed)||value.seed<0||value.seed>0xffffffff||!Array.isArray(value.actions)||value.actions.length!==10)return null
 if(value.mode==='diario'&&(!validDay(value.day)||value.seed!==seedForDay(value.day)||value.difficulty!=='normal'))return null
 let game=makePenaltyCup(value.mode,value.difficulty,value.seed)
 const actions=[]
 for(let i=0;i<value.actions.length;i++){
  const a=value.actions[i];if(!a||typeof a!=='object'||Array.isArray(a))return null
  if(i%2===0){
   if(a.role!=='shoot'||!validZone(a.zone)||!Number.isFinite(a.power)||a.power<0||a.power>1)return null
   const next=resolveShot(game,a.zone,a.power);if(next===game)return null;game=next
   actions.push({role:'shoot',zone:a.zone,power:a.power})
  }else{
   if(a.role!=='save'||(a.zone!==null&&!validZone(a.zone))||!Number.isFinite(a.elapsed)||a.elapsed<0||a.elapsed>3000)return null
   const next=resolveSave(game,a.zone,a.elapsed);if(next===game)return null;game=next
   actions.push({role:'save',zone:a.zone,elapsed:a.elapsed})
  }
 }
 const r=penaltyResult(game);if(!r.complete)return null
 return {rules:1,mode:value.mode,difficulty:value.difficulty,seed:value.seed,...(value.mode==='diario'?{day:value.day}:{}),actions,score:r.score,goals:r.goals,saves:r.saves,opponent:r.opponent,perfect:r.perfect,stars:r.stars}
}
export function penaltyCupProgressFields(value){
 const s=normalizePenaltyCupStats(value);if(!s)return null
 return {kind:'solo',score:s.score,total:10,correct:s.goals+s.saves,streak:0,completed:true,final:true,win:s.goals===s.opponent?null:s.goals>s.opponent,accuracy:false,penaltyCupStats:s}
}
export function penaltyCupDetail(value){
 if(!value||value.rules!==1)return ''
 const s=normalizePenaltyCupStats(value);if(!s)return ''
 return (s.mode==='diario'?'Diario':'Copa')+' · '+penaltyDifficulties[s.difficulty].name+' · '+s.goals+'–'+s.opponent+' · '+s.saves+'/5 atajadas'
}
export function penaltyCupProgressRow(game,id,date,day=''){
 if(!game||!game.finished||game.mode==='escuela'||!/^penales:[\w-]{8,96}$/.test(id)||!Number.isFinite(date))return null
 const stats=penaltyCupProgressFields({rules:1,mode:game.mode,difficulty:game.difficulty,seed:game.seed,day,actions:game.history.map(h=>h.role==='shoot'?{role:h.role,zone:h.zone,power:h.power}:{role:h.role,zone:h.zone,elapsed:h.elapsed})})
 return stats?{id,mode:'penales',date,detail:penaltyCupDetail(stats.penaltyCupStats),...stats}:null
}
export function accumulatePenaltyCupStats(g,row){
 const s=normalizePenaltyCupStats(row.penaltyCupStats);if(!s)return g
 g.pkGoals=(g.pkGoals||0)+s.goals;g.pkSaves=(g.pkSaves||0)+s.saves;g.pkPerfect=(g.pkPerfect||0)+s.perfect
 g.pkBestGoals=Math.max(g.pkBestGoals||0,s.goals);g.pkBestSaves=Math.max(g.pkBestSaves||0,s.saves);g.pkBestPerfect=Math.max(g.pkBestPerfect||0,s.perfect)
 g.pkDailyWins=(g.pkDailyWins||0)+Number(s.mode==='diario'&&s.goals>s.opponent)
 g.pkExpertWins=(g.pkExpertWins||0)+Number(s.difficulty==='experto'&&s.goals>s.opponent)
 g.pkBestScore=Math.max(g.pkBestScore||0,s.score)
 return g
}
export function penaltyCupAchievementMedals(g,pending=false){
 if(g?.mode!=='penales')return []
 return [['⚽','Primer gol',g.pkGoals>=1],['🥅','Cinco goles',g.pkBestGoals===5],['🧤','Portería invicta',g.pkBestSaves===5],['🎯','Cinco tiros perfectos',g.pkBestPerfect===5],['☀️','Campeón del día',g.pkDailyWins>=1],['🏆','Copa experta',g.pkExpertWins>=1]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(x=>pending||x.earned)
}
