import {seedForDay} from './penalty-cup-core.mjs'
import {makePizzaFestival,pizzaTicket,ingredientBits,toggleQuarter,submitPizza,removePizza,takeChange,deliverPizza,pizzaFestivalResult,pizzaDifficulties} from './pizza-festival-core.mjs'
const isDay=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x
const bounded=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
export function normalizePizzaFestivalStats(v){
 if(!v||v.rules!==1||!['festival','diario'].includes(v.mode)||!Object.hasOwn(pizzaDifficulties,v.difficulty)||!bounded(v.seed,0xffffffff)||!Array.isArray(v.orders)||v.orders.length!==5)return null
 if(v.mode==='diario'&&(!isDay(v.day)||seedForDay(v.day)!==v.seed||v.difficulty!=='normal'))return null
 let g=makePizzaFestival(v.mode,v.difficulty,v.seed);const orders=[]
 for(const row of v.orders){
  const t=pizzaTicket(g)
  if(!row||!bounded(row.prepErrors,10)||!bounded(row.cashErrors,10)||!Number.isFinite(row.power)||row.power<0||row.power>1||row.answer!==t.change)return null
  for(let k=0;k<row.prepErrors;k++)g=submitPizza(g)
  t.masks.forEach((mask,q)=>ingredientBits(mask).forEach(i=>{g=toggleQuarter(g,q,i)}))
  g=submitPizza(g)
  if(g.stage!=='oven')return null
  g=removePizza(g,row.power)
  const wrong=t.options.find(x=>x!==t.change)
  for(let k=0;k<row.cashErrors;k++)g=takeChange(g,wrong)
  g=takeChange(g,row.answer)
  if(g.stage!=='served')return null
  g=deliverPizza(g)
  orders.push({prepErrors:row.prepErrors,cashErrors:row.cashErrors,power:row.power,answer:row.answer})
 }
 const r=pizzaFestivalResult(g);if(!r.complete)return null
 return {rules:1,mode:v.mode,difficulty:v.difficulty,seed:v.seed,...(v.mode==='diario'?{day:v.day}:{}),orders,points:r.score,perfectOvens:r.perfectOvens,perfectOrders:r.perfectOrders,stars:r.stars}
}
export function pizzaFestivalFields(v){
 const s=normalizePizzaFestivalStats(v);if(!s)return null
 return {kind:'solo',score:s.points,correct:s.perfectOrders,total:5,streak:0,completed:true,final:true,win:null,accuracy:false,pizzaFestivalStats:s}
}
export function pizzaFestivalDetail(v){
 const s=normalizePizzaFestivalStats(v);if(!s)return ''
 return (s.mode==='diario'?'Diario':'Festival')+' · '+pizzaDifficulties[s.difficulty].name+' · '+s.perfectOrders+'/5 pedidos impecables · '+s.perfectOvens+'/5 hornos perfectos'
}
export function pizzaFestivalRow(g,id,date,day=''){
 if(!g?.finished||g.mode==='escuela'||!/^pizza:[\w-]{8,96}$/.test(id)||!Number.isFinite(date))return null
 const f=pizzaFestivalFields({rules:1,mode:g.mode,difficulty:g.difficulty,seed:g.seed,day,orders:g.history.map(({prepErrors,cashErrors,power,answer})=>({prepErrors,cashErrors,power,answer}))})
 return f?{id,mode:'pizza',date,detail:pizzaFestivalDetail(f.pizzaFestivalStats),...f}:null
}
export function accumulatePizzaFestivalStats(g,row){
 const s=normalizePizzaFestivalStats(row.pizzaFestivalStats);if(!s)return g
 g.pzOrders=(g.pzOrders||0)+5;g.pzPerfectOven=(g.pzPerfectOven||0)+s.perfectOvens;g.pzPerfectOrders=(g.pzPerfectOrders||0)+s.perfectOrders
 g.pzBestScore=Math.max(g.pzBestScore||0,s.points);g.pzBestPerfect=Math.max(g.pzBestPerfect||0,s.perfectOrders)
 g.pzDailyStars=(g.pzDailyStars||0)+Number(s.mode==='diario'&&s.stars===3);g.pzExpertStars=(g.pzExpertStars||0)+Number(s.difficulty==='experto'&&s.stars===3);return g
}
export function pizzaFestivalAchievementMedals(g,pending=false){
 if(g?.mode!=='pizza')return []
 return [['🍕','Primer pedido',g.pzOrders>=1],['🔥','Cinco hornos perfectos',g.pzPerfectOven>=5],['👨‍🍳','Cinco pedidos impecables',g.pzBestPerfect===5],['🧾','Veinte pedidos',g.pzOrders>=20],['☀️','Tres estrellas diarias',g.pzDailyStars>=1],['🏆','Chef experto',g.pzExpertStars>=1]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(x=>pending||x.earned)
}
