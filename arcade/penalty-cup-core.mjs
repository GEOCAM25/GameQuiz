// Penales Copa: deterministic, bounded match rules, independent from the original tanda.
export const zones=[
 {id:0,label:'Arriba izquierda',short:'↖',x:-.72,y:.23},
 {id:1,label:'Arriba centro',short:'↑',x:0,y:.23},
 {id:2,label:'Arriba derecha',short:'↗',x:.72,y:.23},
 {id:3,label:'Abajo izquierda',short:'↙',x:-.72,y:.76},
 {id:4,label:'Abajo centro',short:'↓',x:0,y:.76},
 {id:5,label:'Abajo derecha',short:'↘',x:.72,y:.76}
]
export const penaltyDifficulties={
 tranquilo:{name:'Tranquilo',window:.30,reaction:2400,reveal:0,keeper:1},
 normal:{name:'Normal',window:.23,reaction:1800,reveal:200,keeper:2},
 experto:{name:'Experto',window:.17,reaction:1300,reveal:320,keeper:3}
}
export const penaltyModes={copa:{name:'Copa relámpago',turns:5},diario:{name:'Desafío diario',turns:5},escuela:{name:'Escuela sin reloj',turns:3}}
const validZone=z=>Number.isInteger(z)&&z>=0&&z<6
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const safeMode=x=>Object.hasOwn(penaltyModes,x)?x:'copa'
const safeDifficulty=x=>Object.hasOwn(penaltyDifficulties,x)?x:'normal'
export function seedForDay(day){
 let seed=2166136261
 for(const ch of String(day).slice(0,10)){seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0}
 return seed
}
export function dayKey(date=new Date()){
 const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date)
 return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')
}
export function penaltyRandom(seed){
 let s=seed>>>0
 return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
}
export function makePenaltyCup(mode='copa',difficulty='normal',seed=0){
 mode=safeMode(mode);difficulty=mode==='diario'?'normal':safeDifficulty(difficulty)
 const random=penaltyRandom(seed),length=penaltyModes[mode].turns
 const rounds=Array.from({length},(_,i)=>{
  let guarded=Math.floor(random()*6),target=Math.floor(random()*6)
  if(target===guarded)target=(target+1+Math.floor(random()*4))%6
  return {guarded,target,striker:Math.floor(random()*6),feint:random()<.35,
   center:.37+.26*random(),venue:(Math.floor(random()*3)+i)%3}
 })
 return {mode,difficulty,seed:seed>>>0,rounds,index:0,role:'shoot',score:0,goals:0,opponent:0,saves:0,perfect:0,history:[],finished:false}
}
export function currentPenalty(game){return game.rounds[game.index]||null}
export function penaltyMeter(game,elapsed){
 const r=currentPenalty(game),d=penaltyDifficulties[game.difficulty]
 if(!r)return null
 const t=Math.max(0,Number.isFinite(elapsed)?elapsed:0)/(game.difficulty==='tranquilo'?1550:game.difficulty==='experto'?1000:1300)
 const position=1-Math.abs(1-t%2)
 return {position,center:r.center,radius:d.window/2,perfect:Math.abs(position-r.center)<=d.window/2}
}
export function resolveShot(game,zone,power){
 if(game.finished||game.role!=='shoot'||!validZone(zone)||!Number.isFinite(power)||power<0||power>1)return game
 const r=currentPenalty(game),d=penaltyDifficulties[game.difficulty],delta=Math.abs(power-r.center)
 const perfect=delta<=d.window/2,weak=power<.13,high=power>.94
 const guarded=zone===r.guarded,bonus=zone===r.target
 const goal=!weak&&!high&&(!guarded||perfect)
 const points=goal?(100+(perfect?60:0)+(bonus?40:0)):0
 const result={role:'shoot',zone,power,goal,perfect:goal&&perfect,bonus:goal&&bonus,points,
  label:weak?'¡Muy suave!':high?'¡Por arriba!':!goal?'¡Atajó el arquero!':bonus&&perfect?'¡Golazo de estrella!':'¡Gooool!',
  tip:weak?'Busca la zona verde del medidor.':high?'Menos potencia: el balón se fue alto.':!goal?'Apunta al lado libre o acierta la potencia verde.':perfect?'¡Potencia perfecta!':'Buen tiro. La franja verde da más puntos.'}
 return {...game,role:'save',score:game.score+points,goals:game.goals+Number(goal),perfect:game.perfect+Number(result.perfect),history:[...game.history,result]}
}
export function resolveSave(game,zone,elapsed){
 if(game.finished||game.role!=='save'||(zone!==null&&!validZone(zone))||!Number.isFinite(elapsed)||elapsed<0)return game
 const r=currentPenalty(game),d=penaltyDifficulties[game.difficulty],training=game.mode==='escuela'
 // Cue appears before the deadline. A defender can always stop a correctly read shot.
 const saved=zone===r.striker&&(training||(elapsed>=d.reveal&&elapsed<=d.reaction))
 const points=saved?150:0,index=game.index+1,finished=index>=game.rounds.length
 const result={role:'save',zone,elapsed:Math.min(3000,elapsed),saved,goal:!saved,points,
  label:saved?'¡Atajadón!':zone===null?'¡Se acabó el tiempo!':'Gol rival',
  tip:saved?'Leíste la dirección a tiempo.':elapsed<d.reveal?'Espera que aparezca la pista del tiro.':'Mira la flecha y elige la misma zona del arco.'}
 return {...game,index,role:'shoot',finished,score:game.score+points,saves:game.saves+Number(saved),opponent:game.opponent+Number(!saved),history:[...game.history,result]}
}
export function penaltyResult(game){
 const complete=game.finished&&game.history.length===game.rounds.length*2
 const stars=complete?(game.goals>game.opponent?3:game.goals===game.opponent?2:1):0
 return {complete,stars,win:game.goals>game.opponent,tie:game.goals===game.opponent,score:game.score,goals:game.goals,saves:game.saves,opponent:game.opponent,perfect:game.perfect}
}
export function penaltyCupKey(mode,difficulty,profile,day=''){
 return 'penalty-cup-v1-'+safeMode(mode)+'-'+safeDifficulty(difficulty)+'-'+(mode==='diario'?String(day).slice(0,10)+'-':'')+String(profile||'guest')
}
