// Stable, bounded dance records for the existing GameQuiz progress ledger.
const modes={fiesta:39,carnaval:39,clase:39,turbo:70}
const labels={fiesta:'Fiesta',carnaval:'Carnaval',clase:'Clase',turbo:'Turbo'}
const integer=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
const dateKey=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s
export function normalizeFrancoStats(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||v.rules!==1||!Object.hasOwn(modes,v.mode)||!['fin','sed','cansancio'].includes(v.reason))return null
 const total=modes[v.mode],party=['fiesta','carnaval'].includes(v.mode),limit=v.mode==='turbo'?35000:24000
 if(!integer(v.hits,total)||!integer(v.misses,total)||v.hits+v.misses>total||!integer(v.perfect,v.hits)||!integer(v.streak,v.hits)||!integer(v.points,limit)||!integer(v.challenges,party?4:0)||!integer(v.water,12)||!integer(v.banana,12))return null
 if(v.reason==='fin'&&v.hits+v.misses!==total)return null
 if(v.mode==='carnaval'&&!dateKey(v.day))return null
 if(!v.hits&&!v.points)return null
 if(v.points<v.hits*100+v.challenges*500||v.points>v.hits*450+(party?4100:0))return null
 return {rules:1,mode:v.mode,reason:v.reason,total,hits:v.hits,misses:v.misses,perfect:v.perfect,streak:v.streak,points:v.points,challenges:v.challenges,water:v.water,banana:v.banana,...(v.mode==='carnaval'?{day:v.day}:{})}
}
export function francoDetail(value){
 const s=normalizeFrancoStats(value)
 if(!s)return ''
 return labels[s.mode]+' · '+s.hits+'/'+s.total+' pasos'+(s.challenges?' · '+s.challenges+'/4 retos':'')+(s.reason==='sed'?' · Sed':s.reason==='cansancio'?' · Cansancio':'')
}
export function francoProgressFields(stats){
 const s=normalizeFrancoStats(stats)
 if(!s)return null
 const completed=s.reason==='fin',win=completed?Math.round(s.hits*100/s.total)>=60:null
 return {kind:'solo',score:s.points,total:s.hits+s.misses,correct:s.hits,streak:s.streak,completed,final:true,win,accuracy:false,francoStats:s}
}
export function francoProgressRow(g,id,date,day=''){
 if(!g||g.phase!=='done'||typeof id!=='string'||!/^zumba:[\w-]{8,96}$/.test(id)||!Number.isFinite(date))return null
 const p=francoProgressFields({rules:1,mode:g.mode,reason:g.reason,hits:g.hits,misses:g.misses,perfect:g.perfect,streak:g.maxCombo,points:g.points,challenges:g.events.filter(b=>b.won).length,water:g.waterCount,banana:g.energyCount,day})
 return p?{id,mode:'zumba',date,detail:francoDetail(p.francoStats),...p}:null
}
