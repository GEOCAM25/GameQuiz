import {makeMeadow,meadowDifficulties,petalCount,roundScore} from './meadow-magic-core.mjs'
import {seedForDay} from './penalty-cup-core.mjs'
const validDay=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
export function normalizeMeadowStats(v){
 if(!v||v.rules!==1||!['jardin','diario'].includes(v.mode)||!Object.hasOwn(meadowDifficulties,v.difficulty)||!int(v.seed,0xffffffff)||!Array.isArray(v.rounds)||v.rounds.length!==6)return null
 if(v.mode==='diario'&&(!validDay(v.day)||v.seed!==seedForDay(v.day)||v.difficulty!=='normal'))return null
 const g=makeMeadow(v.mode,v.difficulty,v.seed),limit=meadowDifficulties[v.difficulty].time,rounds=[]
 let score=0,hits=0,perfect=0
 for(let i=0;i<6;i++){
  const a=v.rounds[i],t=g.rounds[i]
  if(!a||a.type!==t.type||typeof a.correct!=='boolean'||!int(a.elapsed,limit)||!int(a.errors,12)||!int(a.hints,2)||!a.proof||typeof a.proof!=='object')return null
  let proof,match=false
  if(t.type==='petalos'){
   if(!int(a.proof.mask,(1<<t.n)-1))return null
   proof={mask:a.proof.mask};match=petalCount(proof.mask)===t.target
  }else if(t.type==='riego'){
   if(!Array.isArray(a.proof.memory)||a.proof.memory.length>t.sequence.length||!a.proof.memory.every(x=>int(x,3)))return null
   proof={memory:[...a.proof.memory]};match=proof.memory.length===t.sequence.length&&proof.memory.every((x,i)=>x===t.sequence[i])
  }else{
   if(a.proof.choice!==null&&!int(a.proof.choice,3))return null
   proof={choice:a.proof.choice};match=proof.choice===t.target
  }
  if(a.correct&&!match||!a.correct&&a.elapsed!==limit)return null
  const points=roundScore(a.correct,a.elapsed,a.errors,a.hints,limit,v.mode),clean=a.correct&&a.errors===0&&a.hints===0
  score+=points;hits+=Number(a.correct);perfect+=Number(clean)
  rounds.push({type:t.type,correct:a.correct,elapsed:a.elapsed,errors:a.errors,hints:a.hints,proof,points,perfect:clean})
 }
 return {rules:1,mode:v.mode,difficulty:v.difficulty,seed:v.seed,...(v.mode==='diario'?{day:v.day}:{}),rounds,points:score,hits,perfect,stars:hits===6?3:hits>=3?2:1}
}
export function meadowProgressFields(v){
 const s=normalizeMeadowStats(v);if(!s)return null
 return {kind:'solo',score:s.points,total:6,correct:s.hits,streak:0,completed:true,final:true,win:null,accuracy:false,meadowMagicStats:s}
}
export function meadowDetail(v){
 const s=normalizeMeadowStats(v);if(!s)return ''
 return (s.mode==='diario'?'Diario':'Jardín')+' · '+meadowDifficulties[s.difficulty].name+' · '+s.hits+'/6 retos · '+s.perfect+' sin errores'
}
export function meadowProgressRow(g,id,date,day=''){
 if(!g?.finished||g.mode==='escuela'||!/^meadow:[\w-]{8,96}$/.test(id)||!Number.isFinite(date))return null
 const f=meadowProgressFields({rules:1,mode:g.mode,difficulty:g.difficulty,seed:g.seed,day,rounds:g.history.map(({type,correct,elapsed,errors,hints,proof})=>({type,correct,elapsed,errors,hints,proof}))})
 return f?{id,mode:'meadow',date,detail:meadowDetail(f.meadowMagicStats),...f}:null
}
export function accumulateMeadowStats(g,row){
 const s=normalizeMeadowStats(row.meadowMagicStats);if(!s)return g
 g.mgHits=(g.mgHits||0)+s.hits;g.mgPerfect=(g.mgPerfect||0)+s.perfect
 g.mgBestHits=Math.max(g.mgBestHits||0,s.hits);g.mgBestPerfect=Math.max(g.mgBestPerfect||0,s.perfect);g.mgBestScore=Math.max(g.mgBestScore||0,s.points)
 g.mgDailyStars=(g.mgDailyStars||0)+Number(s.mode==='diario'&&s.stars===3);g.mgExpertStars=(g.mgExpertStars||0)+Number(s.difficulty==='experto'&&s.stars===3);return g
}
export function meadowAchievementMedals(g,pending=false){
 if(g?.mode!=='meadow')return []
 return [['🌼','Primera margarita',g.mgHits>=1],['🌿','Seis retos superados',g.mgBestHits===6],['🐝','Jardín impecable',g.mgBestPerfect===6],['🌻','Cincuenta retos',g.mgHits>=50],['☀️','Jardín diario',g.mgDailyStars>=1],['🏆','Jardinero experto',g.mgExpertStars>=1]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(x=>pending||x.earned)
}
