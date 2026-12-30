import {MOTOR_RULES,motorWeather,motorDifficulty} from './motor-modern.mjs'
const allowedVehicles=new Set(['sport','kart','truck','formula','buggy'])
const powers=new Set(['pulse','shield','comet','glide'])
const checkedInt=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
export function motorPoints(frame,penalty=0){return Math.max(100,3200-Math.round((Math.round(frame*1000/30)+penalty*1000)/20))}
export function normalizeMotorRace(value){
 if(!value||value.rules!==MOTOR_RULES||!checkedInt(value.track,0,4)||!allowedVehicles.has(value.vehicle)||!checkedInt(value.frame,1,2250)||!checkedInt(value.penalty,0,3)||!['clear','rain','sunset'].includes(value.weather))return null
 const {track,vehicle,frame,penalty,weather}=value,splits=value.splits
 if(!Array.isArray(splits)||splits.length!==3||splits[2]!==frame||!splits.every((v,i)=>checkedInt(v,(splits[i-1]||0)+1,frame)))return null
 const counts={}
 for(const k of ['jumps','slides','manualSlides','nearMiss','nitros','powers','saves','misses','brakeFrames']){const v=value[k];if(!checkedInt(v,0,2250))return null;counts[k]=v}
 if(counts.manualSlides>counts.slides||counts.brakeFrames>frame||!checkedInt(value.maxKmh,0,350)||!Array.isArray(value.types)||value.types.length>4||value.types.some(t=>!powers.has(t))||new Set(value.types).size!==value.types.length||value.types.length>counts.powers)return null
 return {rules:MOTOR_RULES,track,vehicle,weather,frame,penalty,elapsed:Math.round(frame*1000/30)+penalty*1000,points:motorPoints(frame,penalty),splits:splits.slice(),maxKmh:value.maxKmh,types:value.types.slice().sort(),...counts}
}
export function motorRaceOf(run,q){
 return normalizeMotorRace({rules:MOTOR_RULES,track:q.track,vehicle:run.vehicle,weather:motorWeather(q.motorWeather),frame:run.finish,penalty:0,splits:run.splits,maxKmh:Math.round(run.maxSpeed*108),types:run.usedTypes,jumps:run.jumps,slides:run.slides,manualSlides:run.manualSlides,nearMiss:run.nearMiss,nitros:run.nitros,powers:run.used,saves:run.saves,misses:run.miss,brakeFrames:run.brakeFrames})
}
export function normalizeMotorStats(value){
 if(!value||value.rules!==MOTOR_RULES||![1,3,5].includes(value.series)||!Array.isArray(value.races)||value.races.length<1||value.races.length>value.series||typeof value.solo!=='boolean'||!['easy','normal','hard'].includes(value.difficulty)||![true,false,null].includes(value.win))return null
 const races=value.races.map(normalizeMotorRace)
 if(races.some(r=>!r)||new Set(races.map(r=>r.track)).size!==races.length||races.some(r=>r.weather!==races[0].weather||r.vehicle!==races[0].vehicle))return null
 const ended=value.ended===true||races.length===value.series,won=ended?value.win:null
 return {rules:MOTOR_RULES,series:value.series,solo:value.solo,difficulty:motorDifficulty(value.difficulty),races,ended,win:won,points:races.reduce((n,r)=>n+r.points,0),completed:races.length===value.series}
}
export function motorChampionship(state){
 const table=new Map();
 for(const h of state.history||[])for(const r of h.motorRank||[]){
  const entry=table.get(r.id)||{id:r.id,name:r.name,points:0,finishes:0,elapsed:0,best:null};
  entry.points+=r.points||0;if(r.finished){entry.finishes++;entry.elapsed+=r.elapsed;entry.best=entry.best===null?r.elapsed:Math.min(entry.best,r.elapsed)}table.set(r.id,entry)
 }
 const active=new Set((state.players||[]).map(p=>p.id));return [...table.values()].map(r=>({...r,retired:state.code!=='SOLO'&&!active.has(r.id)})).sort((a,b)=>Number(a.retired)-Number(b.retired)||b.points-a.points||b.finishes-a.finishes||a.id.localeCompare(b.id))
}
export function motorStatsOf(state){
 const history=state.history||[],races=history.map(h=>h.mine?.motorStats).filter(Boolean),solo=state.code==='SOLO',series=state.total
 if(!races.length)return null
 let win=null
 if(history.length>=series){
  const table=motorChampionship(state),own=table.find(r=>r.id===state.me)?.points||0,others=table.filter(r=>r.id!==state.me&&!r.retired).map(r=>r.points),best=others.length?Math.max(...others):0
  win=!others.length?null:own>best?true:own===best?null:false
 }
 return normalizeMotorStats({rules:MOTOR_RULES,series,solo,difficulty:motorDifficulty(state.settings.motorDifficulty),races,ended:history.length>=series,win})
}
export function motorProgressDetail(value){
 const s=normalizeMotorStats(value);if(!s)return ''
 return s.races.length+'/'+s.series+' metas · '+Math.max(...s.races.map(r=>r.maxKmh))+' km/h · '+s.races.reduce((n,r)=>n+r.slides,0)+' derrapes'
}
export function accumulateMotorStats(target,row){
 const s=normalizeMotorStats(row?.motorStats);if(!s)return target
 target.motorFinishes=(target.motorFinishes||0)+s.races.length
 for(const r of s.races){
  target.motorSpeed=Math.max(target.motorSpeed||0,r.maxKmh)
  for(const [a,b] of [['motorSlides','slides'],['motorManualSlides','manualSlides'],['motorNitros','nitros'],['motorNearMiss','nearMiss'],['motorJumps','jumps']])target[a]=(target[a]||0)+r[b]
  target.motorTracks??={};const key=r.track+'-'+r.weather+'-'+r.vehicle,prior=target.motorTracks[key];target.motorTracks[key]=prior?Math.min(prior,r.frame):r.frame
 }
 if(s.series===5&&s.completed)target.motorTours=(target.motorTours||0)+1
 return target
}
export function motorAchievementMedals(s={},all=false){
 return [['🏁','Piloto de costa',s.motorFinishes>=1],['⚡','Turbo maestro',s.motorNitros>=12],['🛞','Derrape experto',s.motorManualSlides>=8],['🛡️','A milímetros',s.motorNearMiss>=15],['🏔️','Gran tour',s.motorTours>=1],['🚀','Velocidad prisma',s.motorSpeed>=250]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(m=>all||m.earned)
}
