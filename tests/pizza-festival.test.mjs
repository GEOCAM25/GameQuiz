import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makePizzaFestival,pizzaTicket,ticketIngredients,ingredientBits,fractionLabel,toggleQuarter,checkPizza,submitPizza,ovenMeter,removePizza,takeChange,deliverPizza,pizzaFestivalResult,pizzaFestivalKey,pizzaDifficulties,pizzaModes} from '../arcade/pizza-festival-core.mjs'
import {normalizePizzaFestivalStats,pizzaFestivalFields,pizzaFestivalRow,pizzaFestivalDetail,accumulatePizzaFestivalStats,pizzaFestivalAchievementMedals} from '../arcade/pizza-festival-progress.mjs'
import {penaltyRandom,seedForDay,dayKey} from '../arcade/penalty-cup-core.mjs'
const fill=g=>{pizzaTicket(g).masks.forEach((mask,q)=>ingredientBits(mask).forEach(i=>{g=toggleQuarter(g,q,i)}));return g}
function perfect(mode='festival',difficulty='normal',seed=42){
 let g=makePizzaFestival(mode,difficulty,seed)
 while(!g.finished){const t=pizzaTicket(g);g=submitPizza(fill(g));g=removePizza(g,t.center);g=takeChange(g,t.change);g=deliverPizza(g)}
 return g
}
test('quarter labels use correct visual fractions',()=>{
 assert.equal(fractionLabel(1),'¼ · un cuarto');assert.equal(fractionLabel(3),'½ · media');assert.equal(fractionLabel(14),'¾ · tres cuartos');assert.equal(fractionLabel(15),'1 · pizza entera');assert.equal(fractionLabel(-1),'');assert.equal(fractionLabel(16),'')
 for(let n=0;n<16;n++){const count=[0,1,2,3].filter(i=>n&(1<<i)).length;assert.match(fractionLabel(n),[ /Sin/,/¼/,/½/,/¾/,/entera/][count])}
})
test('seeded tickets: recipes have bounded distinct masks, at least one fraction and valid exact CLP',()=>{
 for(const d of Object.keys(pizzaDifficulties))for(let seed=0;seed<1000;seed++){
  const g=makePizzaFestival('festival',d,seed);assert.equal(g.orders.length,5)
  for(const t of g.orders){
   assert.equal(t.masks.length,4);assert.ok(t.masks.every(x=>Number.isInteger(x)&&x>=0&&x<32))
   const list=ticketIngredients(t);assert.ok(list.length>=2&&list.length<=pizzaDifficulties[d].maxToppings)
   assert.equal(new Set(list.map(x=>x.id)).size,list.length);assert.ok(list.some(i=>i.mask!==15))
   for(const i of list)assert.equal(i.quarters.length,ingredientBits(i.mask).length)
   assert.equal(t.tender-t.cost,t.change);assert.equal(t.change%500,0);assert.equal(new Set(t.options).size,4);assert.ok(t.options.includes(t.change)&&t.options.every(v=>v>=0&&v<=t.tender))
   assert.ok(t.center>=.35&&t.center<=.65)
  }
 }
})
test('daily Chile date and seed deterministic, mode cannot change difficulty',()=>{
 const day=dayKey(new Date('2027-01-01T03:00:00Z'));assert.equal(day,'2027-01-01')
 const s=seedForDay(day);assert.deepEqual(makePizzaFestival('diario','experto',s),makePizzaFestival('diario','suave',s));assert.equal(makePizzaFestival('diario','suave',s).difficulty,'normal')
 assert.equal(makePizzaFestival('constructor','__proto__').mode,'festival')
})
test('toggling exactly one quadrant is reversible and immutable',()=>{
 const g=makePizzaFestival(),b=toggleQuarter(g,1,2);assert.deepEqual(g.selected,[0,0,0,0]);assert.deepEqual(b.selected,[0,4,0,0]);assert.deepEqual(toggleQuarter(b,1,2).selected,g.selected)
 for(const q of [-1,4,1.5,NaN,'1'])assert.equal(toggleQuarter(g,q,0),g)
 for(const i of [-1,5,1.5,NaN,'0'])assert.equal(toggleQuarter(g,0,i),g)
})
test('wrong preparation costs a retry and can never pass until exact recipe',()=>{
 let g=makePizzaFestival();assert.ok(checkPizza(g).missing>0);g=submitPizza(g);assert.equal(g.stage,'prep');assert.equal(g.prepErrors,1);assert.equal(g.score,0)
 g=fill(g);assert.ok(checkPizza(g).ok);g=submitPizza(g);assert.equal(g.stage,'oven');assert.equal(g.score,160);assert.equal(toggleQuarter(g,0,0),g)
})
test('oven window differs by difficulty, wrong power and stage ignored',()=>{
 for(const [d,cfg] of Object.entries(pizzaDifficulties)){
  let g=makePizzaFestival('festival',d),t=pizzaTicket(g);g=submitPizza(fill(g))
  assert.equal(ovenMeter(g,0).position,0);assert.equal(ovenMeter(g,cfg.period).position,1);assert.equal(ovenMeter(g,cfg.period*2).position,0)
  const good=removePizza(g,t.center);assert.equal(good.score,360);assert.equal(good.perfect,1);assert.equal(good.stage,'cash')
  const bad=removePizza(g,0);assert.equal(bad.score,250);assert.equal(bad.perfect,0)
  for(const x of [-1,1.1,NaN,Infinity,'0',null])assert.equal(removePizza(g,x),g)
 }
})
test('cash register exact change, incorrect option cannot advance',()=>{
 let g=makePizzaFestival(),t=pizzaTicket(g);g=removePizza(submitPizza(fill(g)),t.center)
 const wrong=t.options.find(v=>v!==t.change);g=takeChange(g,wrong);assert.equal(g.cashErrors,1);assert.equal(g.stage,'cash')
 for(const bad of [NaN,Infinity,-1,'10000',null])assert.equal(takeChange(g,bad),g)
 g=takeChange(g,t.change);assert.equal(g.stage,'served');assert.equal(g.score,500);assert.equal(takeChange(g,t.change),g)
 g=deliverPizza(g);assert.equal(g.index,1);assert.equal(g.stage,'prep');assert.deepEqual(g.selected,[0,0,0,0])
})
test('perfect festival maximum 2600, three stars, five full orders',()=>{
 const g=perfect();assert.equal(g.score,2600);assert.equal(g.history.length,5);assert.equal(g.perfect,5);assert.deepEqual(pizzaFestivalResult(g),{complete:true,orders:5,score:2600,perfectOvens:5,perfectOrders:5,stars:3});assert.equal(deliverPizza(g),g)
})
test('school lasts three orders without competitive record',()=>{
 const g=perfect('escuela');assert.equal(g.history.length,3);assert.equal(g.score,1560);assert.equal(pizzaFestivalRow(g,'pizza:school123',1),null)
})
test('deterministic replay re-derives score, validates exact answers and daily date',()=>{
 const g=perfect(),r=pizzaFestivalRow(g,'pizza:valid1234',1);assert.equal(r.score,2600);assert.equal(r.accuracy,false);assert.equal(r.win,null)
 const s=r.pizzaFestivalStats;assert.equal(normalizePizzaFestivalStats({...s,points:999999}).points,2600);assert.match(pizzaFestivalDetail(s),/5\/5 pedidos/)
 for(const patch of [{rules:2},{orders:s.orders.slice(1)},{seed:-1},{mode:'escuela'},{difficulty:'__proto__'},{orders:s.orders.map((x,i)=>i?x:{...x,answer:1234})},{orders:s.orders.map((x,i)=>i?x:{...x,power:Infinity})}])assert.equal(normalizePizzaFestivalStats({...s,...patch}),null)
 const day='2027-01-01',daily=perfect('diario','normal',seedForDay(day)),row=pizzaFestivalRow(daily,'pizza:daily1234',1,day);assert.ok(row);assert.equal(normalizePizzaFestivalStats({...row.pizzaFestivalStats,day:'2027-02-30'}),null)
})
test('medals use only bounded aggregate scores, not recipe actions',()=>{
 const g={mode:'pizza'};accumulatePizzaFestivalStats(g,pizzaFestivalRow(perfect('festival','experto'),'pizza:medal1234',1));accumulatePizzaFestivalStats(g,pizzaFestivalRow(perfect('diario','normal',seedForDay('2027-01-01')),'pizza:medal4567',1,'2027-01-01'))
 assert.equal(g.pzOrders,10);assert.equal(g.pzPerfectOrders,10);assert.equal(pizzaFestivalAchievementMedals(g).length,5);assert.equal(pizzaFestivalAchievementMedals(g,true).length,6);assert.ok(!JSON.stringify(g).includes('"orders"'))
})
test('profile, modes, dates and legacy records remain distinct',()=>{
 const keys=[];for(const m of Object.keys(pizzaModes))for(const d of Object.keys(pizzaDifficulties))for(const u of ['guest','other'])keys.push(pizzaFestivalKey(m,d,u,'2027-01-01'))
 assert.equal(new Set(keys).size,keys.length);assert.notEqual(pizzaFestivalKey('diario','normal','guest','2027-01-01'),pizzaFestivalKey('diario','normal','guest','2027-01-02'))
})
test('5000 simulated turns validate replay and score bounds',()=>{
 const random=penaltyRandom(123)
 for(let i=0;i<5000;i++){
  let g=makePizzaFestival('festival',Object.keys(pizzaDifficulties)[i%3],i)
  while(!g.finished){const t=pizzaTicket(g);for(let j=0,n=Math.floor(random()*5);j<n;j++)g=submitPizza(g);g=submitPizza(fill(g));g=removePizza(g,random());for(let j=0,n=Math.floor(random()*3);j<n;j++)g=takeChange(g,t.options.find(x=>x!==t.change));g=takeChange(g,t.change);g=deliverPizza(g)}
  const s=pizzaFestivalRow(g,'pizza:stress-'+i,1);assert.ok(s);assert.equal(s.score,g.score);assert.ok(s.score>=950&&s.score<=2600)
 }
})
test('every festival file is included in offline manifest',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
 for(const p of ['arcade/pizza-festival-core.mjs','arcade/pizza-festival-progress.mjs','arcade/pulse-pizza-festival.mjs','arcade/pizza-festival.css',...['chef','kitchen'].flatMap(k=>[0,1,2].map(i=>'arcade/media/pizza-festival-'+k+'-'+i+'.webp')),'arcade/media/pizza-festival-pie-0.webp','arcade/media/pizza-festival-pie-1.webp'])assert.ok(sw.includes('"'+p+'"'),p)
})

test('a correct preparation and cashier are rewarded even when timing is imperfect',()=>{
 let g=makePizzaFestival()
 while(!g.finished){const t=pizzaTicket(g);g=submitPizza(fill(g));g=removePizza(g,0);g=takeChange(g,t.change);g=deliverPizza(g)}
 assert.equal(g.score,2050);assert.equal(pizzaFestivalResult(g).stars,2);assert.equal(pizzaFestivalResult(g).perfectOrders,0)
})
