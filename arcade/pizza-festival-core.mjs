// Pizzería Festival: four labelled quarters, oven rhythm and Chilean change.
import {penaltyRandom} from './penalty-cup-core.mjs'
export const ingredientsList=['Salame','Champiñón','Aceituna','Albahaca','Ají']
export const quarters=['Arriba izquierda','Arriba derecha','Abajo izquierda','Abajo derecha']
export const pizzaModes={festival:{name:'Festival rápido',count:5},diario:{name:'Desafío diario',count:5},escuela:{name:'Escuela sin reloj',count:3}}
export const pizzaDifficulties={suave:{name:'Suave',period:1800,radius:.19,maxToppings:2},normal:{name:'Normal',period:1400,radius:.14,maxToppings:3},experto:{name:'Experto',period:1000,radius:.105,maxToppings:4}}
const patrons=['Lila','Tomás','Paz','Santi','Emi','Cami','Nico','Sol']
const pick=(random,n)=>Math.min(n-1,Math.floor(random()*n))
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const okIndex=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
const modeOf=m=>Object.hasOwn(pizzaModes,m)?m:'festival'
const difficultyOf=d=>Object.hasOwn(pizzaDifficulties,d)?d:'suave'
const bits=n=>Array.from({length:5},(_,i)=>i).filter(i=>n&(1<<i))
export const ingredientBits=bits
export function fractionLabel(mask){
 if(!Number.isInteger(mask)||mask<0||mask>15)return ''
 const count=[0,1,2,3].filter(i=>mask&(1<<i)).length
 return ['Sin ingredientes','¼ · un cuarto','½ · media','¾ · tres cuartos','1 · pizza entera'][count]
}
function distinctOptions(random,correct,tender){
 const opts=[correct]
 for(let i=1;opts.length<4&&i<=8;i++){
  const delta=(i%2?1:-1)*Math.ceil(i/2)*500
  const v=correct+delta
  if(v>=0&&v<=tender&&!opts.includes(v))opts.push(v)
 }
 if(opts.length<4)for(let v=0;opts.length<4&&v<=tender;v+=500)if(!opts.includes(v))opts.push(v)
 for(let i=opts.length-1;i>0;i--){const j=pick(random,i+1);[opts[i],opts[j]]=[opts[j],opts[i]]}
 return opts
}
function ticket(random,i,difficulty){
 const d=pizzaDifficulties[difficulty],masks=[0,0,0,0],used=new Set()
 // At least one fractional topping and one whole-or-half topping, no ambiguous rotation:
 // every order names exactly the required quarters and the drawing is oriented.
 const n=Math.min(d.maxToppings,2+Math.floor(i/2))
 for(let k=0;k<n;k++){
  let ing=pick(random,5);while(used.has(ing))ing=(ing+1)%5;used.add(ing)
  const patterns=k===0?[1,2,4,8,3,12,5,10,7,11,13,14]:k===1?[3,12,5,10,15]:[1,2,4,8,3,12,5,10,7,11,13,14,15]
  const mask=patterns[pick(random,patterns.length)]
  for(let q=0;q<4;q++)if(mask&(1<<q))masks[q]|=1<<ing
 }
 const toll=500*(6+pick(random,9)),tender=Math.ceil((toll+500+500*pick(random,6))/1000)*1000
 const change=tender-toll
 return {patron:patrons[(pick(random,patrons.length)+i)%patrons.length],masks,cost:toll,tender,change,options:distinctOptions(random,change,tender),center:.35+.3*random(),venue:(pick(random,3)+i)%3}
}
export function makePizzaFestival(mode='festival',difficulty='suave',seed=0){
 mode=modeOf(mode);difficulty=mode==='diario'?'normal':difficultyOf(difficulty)
 const random=penaltyRandom(seed)
 return {mode,difficulty,seed:seed>>>0,orders:Array.from({length:pizzaModes[mode].count},(_,i)=>ticket(random,i,difficulty)),index:0,stage:'prep',selected:[0,0,0,0],prepErrors:0,cashErrors:0,score:0,perfect:0,history:[],record:null,finished:false}
}
export function pizzaTicket(g){return g.orders[g.index]||null}
export function ticketIngredients(order){
 return ingredientsList.map((name,id)=>{const mask=order.masks.reduce((m,n,q)=>m|((n&(1<<id))?1<<q:0),0);return {id,name,mask,label:fractionLabel(mask),quarters:quarters.filter((_,q)=>mask&(1<<q))}}).filter(x=>x.mask)
}
export function toggleQuarter(g,q,ingredient){
 if(g.stage!=='prep'||!okIndex(q,4)||!okIndex(ingredient,5))return g
 return {...g,selected:g.selected.map((v,i)=>i===q?v^(1<<ingredient):v)}
}
export function checkPizza(g){
 const order=pizzaTicket(g);if(!order)return null
 let missing=0,extra=0
 for(let q=0;q<4;q++){missing+=bits(order.masks[q]&~g.selected[q]).length;extra+=bits(g.selected[q]&~order.masks[q]).length}
 return {ok:missing===0&&extra===0,missing,extra}
}
export function submitPizza(g){
 if(g.stage!=='prep')return g
 const result=checkPizza(g)
 if(!result?.ok)return {...g,prepErrors:Math.min(10,g.prepErrors+1)}
 const prepPoints=Math.max(60,180-20*g.prepErrors)
 return {...g,stage:'oven',score:g.score+prepPoints,record:{prepErrors:g.prepErrors,prepPoints}}
}
export function ovenMeter(g,elapsed){
 const t=pizzaTicket(g),d=pizzaDifficulties[g.difficulty]
 if(!t)return null
 const f=(Math.max(0,Number.isFinite(elapsed)?elapsed:0)%(2*d.period))/d.period
 const pos=1-Math.abs(1-f%2)
 return {position:pos,center:t.center,radius:d.radius,perfect:Math.abs(pos-t.center)<=d.radius}
}
export function removePizza(g,power){
 if(g.stage!=='oven'||!Number.isFinite(power)||power<0||power>1)return g
 const t=pizzaTicket(g),d=pizzaDifficulties[g.difficulty],perfect=Math.abs(power-t.center)<=d.radius
 const ovenPoints=perfect?180:70
 return {...g,stage:'cash',score:g.score+ovenPoints,perfect:g.perfect+Number(perfect),record:{...g.record,power,ovenPoints,perfect}}
}
export function takeChange(g,answer){
 if(g.stage!=='cash'||!Number.isInteger(answer)||!pizzaTicket(g)?.options.includes(answer))return g
 const t=pizzaTicket(g),right=answer===t.change
 if(!right)return {...g,cashErrors:Math.min(10,g.cashErrors+1)}
 const cashPoints=Math.max(60,160-20*g.cashErrors)
 return {...g,stage:'served',score:g.score+cashPoints,record:{...g.record,cashErrors:g.cashErrors,cashPoints,answer}}
}
export function deliverPizza(g){
 if(g.stage!=='served')return g
 const index=g.index+1,finished=index===g.orders.length
 return {...g,index,stage:finished?'end':'prep',finished,selected:[0,0,0,0],prepErrors:0,cashErrors:0,history:[...g.history,g.record],record:null}
}
export function pizzaFestivalResult(g){
 const perfectOrders=g.history.filter(x=>x.perfect&&x.prepErrors===0&&x.cashErrors===0).length
 return {complete:g.finished&&g.history.length===g.orders.length,orders:g.history.length,score:g.score,perfectOvens:g.perfect,perfectOrders,stars:g.score>=g.orders.length*520*.90?3:g.score>=g.orders.length*520*.69?2:1}
}
export function pizzaFestivalKey(mode,difficulty,owner,day=''){
 return 'pizza-festival-v1-'+modeOf(mode)+'-'+difficultyOf(difficulty)+'-'+(mode==='diario'?String(day).slice(0,10)+'-':'')+String(owner||'guest')
}
