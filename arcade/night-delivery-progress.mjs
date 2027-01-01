import {createNight,nightMove,nightBoost,settleNightRow,nightResult,nightDailySeed,nightDifficulties,nightModes,NIGHT_COUNTDOWN} from './night-delivery-core.mjs'
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
const dayValid=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x
export function normalizeNightStats(v){
 if(!v||v.rules!==1||!['repartos','contrarreloj','diario'].includes(v.mode)||!Object.hasOwn(nightDifficulties,v.difficulty)||!int(v.seed,0xffffffff)||!int(v.scene,2)||!int(v.vehicle,2)||!Array.isArray(v.rows)||v.rows.length!==nightModes[v.mode].rows)return null
 if(v.mode==='diario'&&(!dayValid(v.day)||v.seed!==nightDailySeed(v.day)||v.difficulty!=='normal'||v.scene!==v.seed%3))return null
 let g={...createNight(v),ticks:NIGHT_COUNTDOWN}
 const rows=[]
 for(const row of v.rows){
  if(!row||!int(row.lane,2)||typeof row.boosted!=='boolean')return null
  g=nightMove(g,row.lane)
  if(row.boosted&&g.boost===0){const before=g;g=nightBoost(g);if(g===before)return null}
  if(row.boosted!==(g.boost>0))return null
  g=settleNightRow(g);rows.push({lane:row.lane,boosted:row.boosted})
 }
 const r=nightResult(g)
 return {rules:1,mode:v.mode,difficulty:v.difficulty,seed:v.seed,scene:v.scene,vehicle:v.vehicle,...(v.mode==='diario'?{day:v.day}:{}),rows,points:r.score,deliveries:r.deliveries,target:r.target,stars:r.stars,collisions:r.collisions,clean:r.clean,medals:r.medals}
}
export function nightProgressFields(v){
 const s=normalizeNightStats(v);if(!s)return null
 return {kind:'solo',score:s.points,total:s.target,correct:s.deliveries,streak:0,completed:true,final:true,win:s.deliveries===s.target,accuracy:false,nightDeliveryStats:s}
}
export function nightDetail(v){
 const s=normalizeNightStats(v);if(!s)return ''
 return nightModes[s.mode].name+' · '+nightDifficulties[s.difficulty].name+' · '+s.deliveries+'/'+s.target+' entregas · '+s.collisions+' choques'
}
export function nightProgressRow(g,id,date,day){
 if(!g?.finished||g.mode==='practica'||!/^night:[\w-]{8,96}$/.test(id)||!Number.isFinite(date))return null
 const f=nightProgressFields({rules:1,mode:g.mode,difficulty:g.difficulty,seed:g.seed,scene:g.scene,vehicle:g.vehicle,day,rows:g.history.map(({lane,boosted})=>({lane,boosted}))})
 return f?{id,mode:'road',date,detail:nightDetail(f.nightDeliveryStats),...f}:null
}
export function accumulateNightStats(g,row){
 const s=normalizeNightStats(row.nightDeliveryStats);if(!s)return g
 g.ndDeliveries=(g.ndDeliveries||0)+s.deliveries;g.ndStars=(g.ndStars||0)+s.stars;g.ndBestScore=Math.max(g.ndBestScore||0,s.points)
 g.ndPerfect=(g.ndPerfect||0)+Number(s.medals===3);g.ndDaily=(g.ndDaily||0)+Number(s.mode==='diario'&&s.medals===3);g.ndExpert=(g.ndExpert||0)+Number(s.difficulty==='experto'&&s.medals===3);return g
}
export function nightAchievementMedals(g,pending=false){
 if(g?.mode!=='road')return []
 return [['📦','Primer paquete entregado',g.ndDeliveries>=1],['🚚','Veinte entregas',g.ndDeliveries>=20],['⭐','Cincuenta estrellas',g.ndStars>=50],['🏁','Ruta sin choques',g.ndPerfect>=1],['🌙','Reparto diario perfecto',g.ndDaily>=1],['🏆','Reparto experto',g.ndExpert>=1]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(x=>pending||x.earned)
}
