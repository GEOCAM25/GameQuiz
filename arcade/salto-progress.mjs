import {modernTracks,RACE_FORMATS,RACE_DIFFICULTY} from './race-modern.mjs'
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
export function normalizeSaltoRound(r){
 const p=r?.proof,track=modernTracks[r?.track]
 if(!track||!integer(r.index,0,4)||!integer(r.quota,1,30)||typeof r.qualified!=='boolean'||!p||p.rules!==2||!integer(p.frames,1,2250)||!integer(p.finish,0,p.frames)||!integer(p.inputs,1,p.frames)||!Number.isFinite(p.distance)||p.distance<=0||p.distance>track.length||!track.checkpoints.concat(0).includes(p.checkpoint))return null
 if(r.qualified?(!integer(r.place,1,r.quota)||p.finish!==p.frames||p.distance!==track.length):r.place!==null)return null
 const counts={}
 for(const k of ['miss','jumps','landings','pads','passes','saves']){if(!integer(p[k],0,2250))return null;counts[k]=p[k]}
 if(counts.landings>counts.jumps||counts.passes>track.obstacles.length||counts.saves>counts.miss||counts.jumps>p.frames||counts.pads>p.frames)return null
 return {index:r.index,track:r.track,quota:r.quota,qualified:r.qualified,place:r.place,proof:{rules:2,frames:p.frames,finish:p.finish,distance:p.distance,checkpoint:p.checkpoint,inputs:p.inputs,...counts}}
}
export function normalizeSaltoStats(v){
 if(v?.rules!==2||![3,5].includes(v.series)||!Object.hasOwn(RACE_FORMATS,v.variant)||!Object.hasOwn(RACE_DIFFICULTY,v.difficulty)||typeof v.solo!=='boolean'||typeof v.ended!=='boolean'||![null,true,false].includes(v.win)||!Array.isArray(v.rounds)||!v.rounds.length||v.rounds.length>v.series)return null
 const rounds=v.rounds.map(normalizeSaltoRound)
 if(rounds.some((r,i)=>!r||r.index>=v.series||i>0&&(r.index<=rounds[i-1].index||!rounds[i-1].qualified))||new Set(rounds.map(r=>r.track)).size!==rounds.length)return null
 const last=rounds.at(-1),ended=v.ended||!last.qualified||last.index===v.series-1
 if(v.win===true&&(!ended||last.index!==v.series-1||last.place!==1))return null
 const qualified=rounds.filter(r=>r.qualified).length
 return {rules:2,series:v.series,variant:v.variant,difficulty:v.difficulty,solo:v.solo,rounds,ended,win:ended?v.win:null,qualified,points:rounds.reduce((s,r)=>s+(r.qualified?(r.index+1)*1000+Math.max(100,900-r.place*20):0),0)}
}
export function saltoStatsOf(s){
 const race=s.race,solo=s.code==='SOLO',rounds=(race?.records||[]).filter(r=>r.me?.proof?.inputs>0).map(r=>({index:r.index,track:r.track,quota:r.quota,...r.me}))
 if(!rounds.length)return null
 const ended=s.phase==='results'||race.eliminated?.[s.me]!==undefined||race.closed&&s.index===s.total-1
 return normalizeSaltoStats({rules:2,series:s.total,variant:s.settings.raceVariant||'classic',difficulty:s.settings.raceDifficulty||'normal',solo,rounds,ended,win:ended?(race.champion===s.me?(solo||race.competitive?true:null):false):null})
}
export function saltoProgressDetail(s){if(!(s=normalizeSaltoStats(s)))return '';const falls=s.rounds.reduce((n,r)=>n+r.proof.miss,0),pads=s.rounds.reduce((n,r)=>n+r.proof.pads,0);return s.qualified+'/'+s.series+' clasificaciones · '+falls+' caída'+(falls===1?'':'s')+' · '+pads+' impulso'+(pads===1?'':'s')+(s.win?' · campeón':'')}
export function accumulateSaltoStats(g,row){
 const s=normalizeSaltoStats(row.saltoStats);if(!s)return g
 g.saltoRaces=(g.saltoRaces||0)+s.rounds.length;g.saltoQualified=(g.saltoQualified||0)+s.qualified
 g.saltoClean=(g.saltoClean||0)+s.rounds.filter(r=>r.qualified&&!r.proof.miss).length
 g.saltoPads=(g.saltoPads||0)+s.rounds.reduce((n,r)=>n+r.proof.pads,0)
 g.saltoSaves=(g.saltoSaves||0)+s.rounds.reduce((n,r)=>n+r.proof.saves,0)
 g.saltoExpert=(g.saltoExpert||0)+Number(s.win===true&&s.difficulty==='hard')
 g.saltoCups=(g.saltoCups||0)+Number(s.win===true)
 return g
}
export function saltoAchievementMedals(g,includePending=false){return [['🚩','Primera meta',g.saltoQualified>=1],['🪽','Sin caídas',g.saltoClean>=1],['⚡','Impulso total',g.saltoPads>=10],['🛟','Vuelve a levantarte',g.saltoSaves>=10],['🏁','Campeón de copa',g.saltoCups>=1],['💎','Experto supersónico',g.saltoExpert>=1]].filter(x=>includePending||x[2]).map(([mark,name,earned])=>({mark,name,earned:!!earned}))}
