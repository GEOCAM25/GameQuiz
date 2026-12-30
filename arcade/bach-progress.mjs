import {BACH_LETTERS,BACH_TOPICS} from './bach-modern.mjs'
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,pop=n=>{let x=n,count=0;while(x){count+=x&1;x>>=1}return count}
export function normalizeBachRound(v){
 if(!v||!BACH_LETTERS.includes(v.letter)||typeof v.submitted!=='boolean'||typeof v.stopped!=='boolean')return null
 for(const k of ['known','reviewed','unknown','invalid','empty','duplicates','unique'])if(!int(v[k],0,6))return null
 const accepted=v.known+v.reviewed,attempts=v.known+v.unknown+v.invalid
 if(v.known+v.unknown+v.invalid+v.empty!==6||v.reviewed>v.unknown||v.duplicates+v.unique!==accepted||!int(v.bonus,0,10*accepted)||v.bonus%10||!int(v.mask,0,63)||pop(v.mask)!==accepted||v.stopped&&(!v.submitted||v.known!==6))return null
 return {letter:v.letter,known:v.known,reviewed:v.reviewed,unknown:v.unknown,invalid:v.invalid,empty:v.empty,duplicates:v.duplicates,unique:v.unique,bonus:v.bonus,mask:v.mask,submitted:v.submitted,stopped:v.stopped,accepted,attempts,points:v.unique*100+v.duplicates*50+v.bonus}
}
export function normalizeBachStats(v){
 if(!v||v.rules!==2||!['solo','online'].includes(v.kind)||![45,60,90,120].includes(v.seconds)||![5,10,15].includes(v.grace)||!['auto','group'].includes(v.reviewMode)||!int(v.planned,3,30)||!Array.isArray(v.rounds)||v.rounds.length<1||v.rounds.length>v.planned||typeof v.ended!=='boolean'||typeof v.competitive!=='boolean'||![true,false,null].includes(v.win))return null
 const rounds=v.rounds.map(normalizeBachRound)
 if(rounds.some(r=>!r)||v.ended&&rounds.length!==v.planned||v.competitive&&(v.kind==='solo'||!v.ended)||!v.ended&&v.win!==null||!v.competitive&&v.win!==null)return null
 const attempts=rounds.reduce((n,r)=>n+r.attempts,0),accepted=rounds.reduce((n,r)=>n+r.accepted,0),points=rounds.reduce((n,r)=>n+r.points,0),known=rounds.reduce((n,r)=>n+r.known,0)
 if(!attempts||v.win===true&&!points)return null
 return {rules:2,kind:v.kind,seconds:v.seconds,grace:v.grace,reviewMode:v.reviewMode,planned:v.planned,ended:v.ended,competitive:v.competitive,win:v.win,rounds,attempts,accepted,known,points,stops:rounds.filter(r=>r.stopped).length,perfect:rounds.filter(r=>r.accepted===6).length,completed:v.ended}
}
export function bachStatsOf(s){
 if(s.settings?.bachRules!==2||s.bach?.extension&&s.phase!=='results')return null
 const rounds=(s.history||[]).filter(h=>h.kind==='bachillerato'&&h.mine?.bachStats).map(h=>({...h.mine.bachStats,letter:h.mine.bachLetter}))
 if(!rounds.length)return null
 const ended=s.phase==='results',outcome=ended?s.bach?.outcome:null,competitive=!!outcome?.competitive
 const win=competitive&&outcome.winners.length&&!outcome.tied?outcome.winners.includes(s.me):null
 return normalizeBachStats({rules:2,kind:s.code==='SOLO'?'solo':'online',seconds:s.settings.bachSeconds||60,grace:s.settings.bachGrace||10,reviewMode:s.settings.bachReview||'group',planned:s.total,ended,competitive,win,rounds})
}
export function bachProgressDetail(v){const s=normalizeBachStats(v);return s?s.rounds.length+'/'+s.planned+' letras · '+s.accepted+'/'+(s.rounds.length*6)+' válidas · '+s.stops+' STOP':''}
export function accumulateBachStats(g,row){
 const s=normalizeBachStats(row?.bachStats);if(!s)return g
 g.bachKnown=(g.bachKnown||0)+s.known;g.bachAccepted=(g.bachAccepted||0)+s.accepted;g.bachPerfect=(g.bachPerfect||0)+s.perfect;g.bachStops=(g.bachStops||0)+s.stops
 g.bachLetters??={};g.bachCategories??=Array(6).fill(0)
 for(const r of s.rounds){if(r.attempts)g.bachLetters[r.letter]=true;for(let i=0;i<6;i++)if(r.mask&(1<<i))g.bachCategories[i]++}
 g.bachLetterCount=Object.keys(g.bachLetters).length;g.bachBestRound=Math.max(g.bachBestRound||0,...s.rounds.map(r=>r.points));return g
}
export function bachAchievementMedals(g={},all=false){return [['🔤','Primera palabra',g.bachKnown>=1],['⭐','Seis de seis',g.bachPerfect>=1],['📚','Diccionario vivo',g.bachKnown>=30],['⚡','Tres STOP',g.bachStops>=3],['🌎','Diez letras',g.bachLetterCount>=10],['🏆','Todas las categorías',g.bachCategories?.every(n=>n>=10)]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(m=>all||m.earned)}
export function bachCategorySummary(g={}){return BACH_TOPICS.map((name,i)=>({name,count:g.bachCategories?.[i]||0}))}
