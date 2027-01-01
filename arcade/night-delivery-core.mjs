// Turno de noche: deterministic three-lane arcade, no real-road simulation.
import {penaltyRandom,seedForDay} from './penalty-cup-core.mjs'
export const nightModes=Object.freeze({repartos:{name:'Repartos',rows:18},contrarreloj:{name:'Contrarreloj',rows:24},practica:{name:'Práctica',rows:6},diario:{name:'Reto diario',rows:18}})
export const nightDifficulties=Object.freeze({tranquilo:{name:'Tranquilo',ticks:48},normal:{name:'Normal',ticks:39},experto:{name:'Experto',ticks:32}})
export const nightScenes=['Ciudad neón','Puerto de colores','Costa del faro']
export const nightVehicles=['Furgón Menta','Camioneta Coral','Camión Sol']
export const nightObstacles=['taxi','bus','barrier','cone','puddle','crates']
export const nightLabels={taxi:'Taxi',bus:'Bus',barrier:'Barrera',cone:'Conos',puddle:'Charco',crates:'Cajas',package:'Paquete',delivery:'Entrega',star:'Estrella',empty:'Libre'}
export const NIGHT_TICK=50
export const NIGHT_COUNTDOWN=60
const pick=(r,n)=>Math.floor(r()*n)
const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
const choose=(k,o,f)=>Object.hasOwn(o,k)?k:f
export const nightDailySeed=day=>(seedForDay(day)^0x4e494748)>>>0
export function buildNightRoute(seed=0,mode='repartos',difficulty='tranquilo'){
 mode=choose(mode,nightModes,'repartos');difficulty=mode==='diario'?'normal':choose(difficulty,nightDifficulties,'tranquilo')
 const r=penaltyRandom(seed),count=nightModes[mode].rows,rows=[]
 for(let i=0;i<count;i++){
  const target=pick(r,3),slot=i%6,type=slot===0?'package':slot===3?'delivery':slot===1||slot===4?'star':'empty'
  const cells=['empty','empty','empty'];cells[target]=type
  const options=[0,1,2].filter(x=>x!==target),first=options.splice(pick(r,2),1)[0]
  cells[first]=nightObstacles[pick(r,6)]
  // Tranquilo leaves an extra escape lane. Every row keeps its target safe.
  if(difficulty!=='tranquilo'&&(i%3!==0||difficulty==='experto'))cells[options[0]]=nightObstacles[pick(r,6)]
  rows.push({cells,target,type,index:i})
 }
 // Practice has one full package-delivery cycle.
 return rows
}
export function createNight({seed=0,mode='repartos',difficulty='tranquilo',scene=0,vehicle=0}={}){
 mode=choose(mode,nightModes,'repartos');difficulty=mode==='diario'?'normal':choose(difficulty,nightDifficulties,'tranquilo')
 scene=valid(scene,2)?scene:0;vehicle=valid(vehicle,2)?vehicle:0
 return {seed:seed>>>0,mode,difficulty,scene,vehicle,rows:buildNightRoute(seed,mode,difficulty),ticks:0,index:0,lane:1,cargo:0,stars:0,deliveries:0,collisions:0,charge:0,boost:0,score:0,clean:0,combo:0,history:[],finished:false,event:'Salida en unos segundos'}
}
export function nightRowTicks(g){return nightDifficulties[g.difficulty].ticks-(g.mode==='contrarreloj'?4:0)}
export function nightMove(g,lane){return !g.finished&&valid(lane,2)?{...g,lane}:g}
export function nightBoost(g){
 if(g.finished||g.ticks<NIGHT_COUNTDOWN||g.charge<2||g.boost)return g
 return {...g,charge:g.charge-2,boost:3,event:'¡Turbo de puntos!'}
}
export function settleNightRow(g){
 if(g.finished||g.index>=g.rows.length)return g
 const row=g.rows[g.index],item=row.cells[g.lane],bad=nightObstacles.includes(item)
 let {cargo,stars,deliveries,collisions,charge,score,combo,clean,boost}=g,event=''
 const boosted=boost>0
 if(bad){collisions++;combo=0;event='Cuidado: '+nightLabels[item]+' · sigue jugando'}
 else{
  clean++;combo++;let points=15
  if(item==='package'){cargo++;points+=35;event='¡Paquete recogido!'}
  else if(item==='delivery'&&cargo){cargo--;deliveries++;points+=90;event='¡Entrega completada!'}
  else if(item==='delivery'){event='Entrega sin paquete'}
  else if(item==='star'){stars++;charge=Math.min(6,charge+1);points+=25;event='¡Estrella de turbo!'}
  else event='Carril libre'
  score+=points*(boosted?2:1)+Math.min(combo,8)*2
 }
 boost=Math.max(0,boost-1)
 const index=g.index+1,finished=index===g.rows.length
 return {...g,index,cargo,stars,deliveries,collisions,charge,score,combo,clean,boost,finished,event,history:[...g.history,{lane:g.lane,boosted,item,score}]}
}
export function tickNight(g,steps=1){
 if(g.finished||!valid(steps,200)||!steps)return g
 let next=g
 for(let i=0;i<steps&&!next.finished;i++){
  const ticks=next.ticks+1;next={...next,ticks}
  if(ticks>NIGHT_COUNTDOWN&&(ticks-NIGHT_COUNTDOWN)%nightRowTicks(next)===0)next=settleNightRow(next)
 }
 return next
}
export function nightClock(g){
 const total=NIGHT_COUNTDOWN+g.rows.length*nightRowTicks(g)
 return {countdown:Math.max(0,Math.ceil((NIGHT_COUNTDOWN-g.ticks)/20)),remaining:Math.max(0,Math.ceil((total-g.ticks)/20)),fraction:g.ticks<NIGHT_COUNTDOWN?0:((g.ticks-NIGHT_COUNTDOWN)%nightRowTicks(g))/nightRowTicks(g)}
}
export function nightResult(g){
 const target=g.rows.filter(r=>r.type==='delivery').length
 return {complete:g.finished,score:g.score,deliveries:g.deliveries,target,clean:g.clean,collisions:g.collisions,stars:g.stars,cargo:g.cargo,medals:g.deliveries===target&&g.collisions===0?3:g.deliveries>=Math.ceil(target/2)?2:1}
}
export function nightRecordKey(mode,difficulty,owner,day=''){
 mode=choose(mode,nightModes,'repartos');difficulty=mode==='diario'?'normal':choose(difficulty,nightDifficulties,'tranquilo')
 return 'night-delivery-v1-'+mode+'-'+difficulty+'-'+(mode==='diario'?String(day).slice(0,10)+'-':'')+String(owner||'guest')
}
