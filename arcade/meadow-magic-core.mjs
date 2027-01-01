// Jardín de margaritas: deterministic visual challenges, independent of classic petals.
import {penaltyRandom} from './penalty-cup-core.mjs'
export const meadowModes={jardin:{name:'Jardín mágico',rounds:6},diario:{name:'Reto diario',rounds:6},escuela:{name:'Escuela sin reloj',rounds:3}}
export const meadowDifficulties={tranquilo:{name:'Tranquilo',time:22000,memory:3,petals:8},normal:{name:'Normal',time:17000,memory:4,petals:12},experto:{name:'Experto',time:13000,memory:5,petals:16}}
export const meadowFlowers=[
 {name:'Sol',symbol:'☀',color:'#ffc34f',ink:'#412c20',petal:'#ffce57'},
 {name:'Luna',symbol:'☾',color:'#a8bcff',ink:'#202956',petal:'#a9b9f9'},
 {name:'Corazón',symbol:'♥',color:'#fb86a8',ink:'#65263b',petal:'#fc89b1'},
 {name:'Estrella',symbol:'★',color:'#79e5c0',ink:'#1c5048',petal:'#81ebba'}
]
export const pollinators=[
 {name:'Abeja',asset:'bee',fact:'Las abejas visitan flores y pueden transportar polen.'},
 {name:'Mariposa',asset:'butterfly',fact:'Las mariposas visitan flores en busca de néctar.'},
 {name:'Picaflor',asset:'bird',fact:'Los picaflores pueden transportar polen al visitar flores.'}
]
const modes=x=>Object.hasOwn(meadowModes,x)?x:'jardin'
const diffs=x=>Object.hasOwn(meadowDifficulties,x)?x:'tranquilo'
const validIndex=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
const pick=(r,n)=>Math.floor(r()*n)
const shuffled=(r,a)=>{const v=[...a];for(let i=v.length-1;i>0;i--){const j=pick(r,i+1);[v[i],v[j]]=[v[j],v[i]]}return v}
const count=n=>{let c=0;for(let v=n>>>0;v;v>>>=1)c+=v&1;return c}
export const petalCount=count
function tasks(r,n,diff){
 const d=meadowDifficulties[diff],types=['petalos','polinizacion','riego']
 const order=[]
 for(let i=0;i<n/3;i++){let a=shuffled(r,types);if(order.at(-1)===a[0])a.push(a.shift());order.push(...a)}
 let petalSeen=0
 return order.map((type,index)=>{
  const venue=(pick(r,3)+index)%3
  if(type==='petalos'){
   const n=d.petals,variant=petalSeen++%2===1?'fraction':(pick(r,2)?'collect':'leave'),target=variant==='fraction'?n/4:Math.min(n-1,2+pick(r,n/2))
   return {type,venue,n,target,flower:pick(r,4),variant,fraction:variant==='fraction'}
  }
  if(type==='polinizacion'){
   const choices=shuffled(r,[0,1,2,3]),target=choices[pick(r,4)],animal=pick(r,3)
   return {type,venue,choices,target,animal}
  }
  const sequence=[];for(let i=0;i<d.memory;i++){let k=pick(r,4);if(i&&k===sequence.at(-1))k=(k+1+pick(r,3))%4;sequence.push(k)}
  return {type,venue,sequence}
 })
}
export function makeMeadow(mode='jardin',difficulty='tranquilo',seed=0){
 mode=modes(mode);difficulty=mode==='diario'?'normal':diffs(difficulty)
 const rounds=tasks(penaltyRandom(seed),meadowModes[mode].rounds,difficulty)
 return {mode,difficulty,seed:seed>>>0,rounds,index:0,stage:rounds[0].type==='riego'?'study':'play',mask:0,memory:[],choice:null,errors:0,hints:0,score:0,perfect:0,history:[],finished:false}
}
export function meadowTask(g){return g.rounds[g.index]||null}
export function startMemory(g){return g.stage==='study'?{...g,stage:'play'}:g}
export function togglePetal(g,index){
 const t=meadowTask(g);if(g.stage!=='play'||t?.type!=='petalos'||!validIndex(index,t.n))return g
 return {...g,mask:g.mask^(1<<index)}
}
const boundedError=g=>({...g,errors:Math.min(12,g.errors+1)})
export function roundScore(correct,elapsed,errors,hints,limit,mode){
 if(!correct)return 0
 const bonus=mode==='escuela'?0:Math.max(0,Math.floor(80*(1-Math.min(elapsed,limit)/limit)))
 return Math.max(40,100+bonus-errors*15-hints*25)
}
function finishRound(g,correct,elapsed){
 if(g.stage!=='play'||!Number.isFinite(elapsed)||elapsed<0)return g
 const t=meadowTask(g),limit=meadowDifficulties[g.difficulty].time,ms=Math.min(limit,Math.floor(elapsed)),ok=correct&&(g.mode==='escuela'||elapsed<=limit)
 const points=roundScore(ok,ms,g.errors,g.hints,limit,g.mode)
 const perfect=ok&&g.errors===0&&g.hints===0
 const proof=t.type==='petalos'?{mask:g.mask}:t.type==='riego'?{memory:g.memory.slice()}:{choice:g.choice??null}
 const record={type:t.type,correct:ok,elapsed:ms,errors:g.errors,hints:g.hints,points,perfect,proof}
 return {...g,stage:'feedback',score:g.score+points,perfect:g.perfect+Number(perfect),history:[...g.history,record]}
}
export function submitPetals(g,elapsed){
 const t=meadowTask(g);if(g.stage!=='play'||t?.type!=='petalos'||!Number.isFinite(elapsed)||elapsed<0)return g
 if(g.mode!=='escuela'&&elapsed>meadowDifficulties[g.difficulty].time)return finishRound(g,false,elapsed)
 return count(g.mask)===t.target?finishRound(g,true,elapsed):boundedError(g)
}
export function choosePollination(g,index,elapsed){
 const t=meadowTask(g);if(g.stage!=='play'||t?.type!=='polinizacion'||!validIndex(index,4)||!Number.isFinite(elapsed)||elapsed<0)return g
 if(g.mode!=='escuela'&&elapsed>meadowDifficulties[g.difficulty].time)return finishRound(g,false,elapsed)
 return index===t.target?finishRound({...g,choice:index},true,elapsed):boundedError(g)
}
export function waterFlower(g,index,elapsed){
 const t=meadowTask(g);if(g.stage!=='play'||t?.type!=='riego'||!validIndex(index,4)||!Number.isFinite(elapsed)||elapsed<0)return g
 if(g.mode!=='escuela'&&elapsed>meadowDifficulties[g.difficulty].time)return finishRound(g,false,elapsed)
 if(index!==t.sequence[g.memory.length])return {...boundedError(g),memory:[]}
 const memory=[...g.memory,index],next={...g,memory}
 return memory.length===t.sequence.length?finishRound(next,true,elapsed):next
}
export function showMeadowHint(g){
 if(g.stage!=='play'||g.hints>=2)return g
 return {...g,hints:g.hints+1}
}
export function expireMeadow(g,elapsed){
 if(g.stage!=='play'||g.mode==='escuela'||!Number.isFinite(elapsed)||elapsed<meadowDifficulties[g.difficulty].time)return g
 return finishRound(g,false,elapsed)
}
export function nextMeadow(g){
 if(g.stage!=='feedback')return g
 const index=g.index+1,finished=index===g.rounds.length
 return {...g,index,stage:finished?'done':g.rounds[index].type==='riego'?'study':'play',mask:0,memory:[],choice:null,errors:0,hints:0,finished}
}
export function meadowResult(g){
 const hits=g.history.filter(h=>h.correct).length
 return {complete:g.finished&&g.history.length===g.rounds.length,hits,score:g.score,perfect:g.perfect,stars:hits===g.rounds.length?3:hits>=Math.ceil(g.rounds.length/2)?2:1}
}
export function meadowKey(mode,difficulty,owner,day=''){
 return 'meadow-magic-v1-'+modes(mode)+'-'+diffs(difficulty)+'-'+(mode==='diario'?String(day).slice(0,10)+'-':'')+String(owner||'guest')
}
