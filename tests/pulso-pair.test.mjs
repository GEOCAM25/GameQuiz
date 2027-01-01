import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {bake,checkOrder,cups,heat,keeperAt,kick,kitchen,nextTicket,pulseKey,safeBest,selectTopping,serve,settleKick,shootout,targetAt,tickets} from '../arcade/pulse-pair-core.mjs'
import {cakeHold} from '../arcade/pulse-bite.mjs'
import {pitchGeometry,pitchPoint} from '../arcade/pulse-penalty-art.mjs'
import {stream,pulseTools} from '../arcade/pulse-list.mjs'
import {channelFor} from '../arcade/pulse-channels.mjs'
import {directoryPosts,postCover,recentPosts,surprisePost} from '../arcade/pulso-directory.mjs'

test('Penales · el toque coincide con las esquinas tras rotar o ampliar la pantalla',()=>{
 for(const [w,h] of [[305,347],[320,385],[390,560],[390,720],[523,375],[424,320],[840,390],[610,780]]){
  const g=pitchGeometry(w,h)
  assert.ok(g.top>42&&g.base<g.by-g.r&&g.by+g.r<h&&g.gw<w)
  for(const x of [-1,0,.92,1])for(const y of [0,.55,1]){
   const p=pitchPoint(g,g.cx+g.gw*x/2,g.top+g.gh*y)
   assert.ok(Math.hypot(p.x-x,p.y-y)<1e-10)
  }
 }
})
test('Penales · fuera, poste, atajada, gol y tiro de oro tienen reglas distintas',()=>{
 const s=shootout()
 assert.equal(kick(s,1.1,.3,0).outcome,'¡Fuera!')
 assert.equal(kick(s,.7,-.01,0).outcome,'¡Fuera!')
 assert.equal(kick(s,.8,.03,0).outcome,'¡Al palo!')
 assert.equal(kick(s,-.98,.2,0).outcome,'¡Al palo!')
 assert.equal(kick(s,0,.5,0).outcome,'¡Atajó!')
 assert.equal(kick(s,.78,.19,0).points,100)
 assert.equal(kick(s,-.74,.24,0).points,180)
 for(const invalid of [NaN,Infinity,undefined,null,'2'])assert.equal(kick(s,invalid,.1,0),null)
})
test('Penales · los tres arqueros dejan ventanas para todos los blancos, con racha completa',()=>{
 for(const [level,cup] of cups.entries()){
  let s=shootout(level)
  for(let n=0;n<5;n++){
   const {x,y}=targetAt(s)
   const tries=Array.from({length:160},(_,j)=>kick(s,x,y,j/25))
   assert.ok(tries.some(a=>!a.goal),'el arquero puede tapar la estrella')
   const gold=tries.find(a=>a.bonus)
   assert.ok(gold,'la estrella es alcanzable en todas las tandas')
   s=settleKick(s,gold)
   assert.equal(settleKick(s,gold),s)
  }
  assert.equal(s.goals,5)
  assert.equal(s.bonus,5)
  assert.equal(s.score,1100)
  assert.ok(s.goals>=cup.need)
  assert.equal(kick(s,0,.4,0),null)
 }
})
test('Penales · las atajadas rompen la racha y la pausa mantiene al arquero en posición',()=>{
 let s=shootout()
 for(const fresh of [1,2]){s=settleKick(s,kick(s,keeperAt(s,0)>0?-.9:.9,.4,0));assert.equal(s.streak,fresh)}
 const start=s.score,t=4.5,x=keeperAt(s,t)
 assert.equal(keeperAt(s,t),x)
 s=settleKick(s,kick(s,x,.47,t))
 assert.equal(s.streak,0);assert.equal(s.score,start)
})
function random(seed){return ()=>((seed=seed*16807%2147483647)/2147483647)}
const prepare=s=>s.orders[s.index].reduce(selectTopping,s)
test('Pizza · 1.000 menús sin ingredientes repetidos ni pedidos duplicados',()=>{
 for(let seed=1;seed<=1000;seed++){
  const orders=tickets(random(seed))
  assert.deepEqual(orders.map(x=>x.length),[2,2,3,3,4,4])
  assert.equal(new Set(orders.map(x=>x.join())).size,6)
  for(const order of orders)assert.ok(order.every((t,i)=>t>=0&&t<5&&order.indexOf(t)===i))
 }
})
test('Pizza · quitar el ingrediente equivocado conserva las elecciones correctas',()=>{
 let s=kitchen('normal',()=>0)
 assert.equal(bake(s),s)
 for(const id of [NaN,5,'0',-1,1.2])assert.equal(selectTopping(s,id),s)
 s=selectTopping(s,4);s=selectTopping(s,0)
 assert.deepEqual(checkOrder(s),{ok:false,missing:[1],extra:[4]})
 s=selectTopping(selectTopping(s,4),1)
 assert.equal(checkOrder(s).ok,true)
 s=bake(s)
 assert.equal(s.stage,'oven')
 assert.equal(selectTopping(s,0),s);assert.equal(serve(s,-1),s)
 assert.equal(serve(s,NaN),s);assert.equal(nextTicket(s),s)
})
test('Pizza · la ventana verde se puede alcanzar en ambos sentidos en los seis pedidos',()=>{
 let s=kitchen()
 let radius=1
 for(let round=0;round<6;round++){
  s=bake(prepare(s))
  const {center,radius:r}=heat(s,0),period=1750-round*105
  assert.ok(r<radius&&center-r>0&&center+r<1);radius=r
  assert.equal(heat(s,period*center).perfect,true)
  assert.equal(heat(s,period*(2-center)).perfect,true)
  assert.equal(heat(s,period*2).perfect,false)
  assert.equal(heat(s,period).position,1)
  s=serve(s,Math.round(period*center))
  assert.equal(serve(s,100),s);s=nextTicket(s)
 }
 assert.equal(s.score,1200);assert.equal(s.perfect,6)
 assert.equal(s.stage,'end');assert.equal(checkOrder(s),null)
 assert.equal(nextTicket(s),s)
})
test('Pizza · automático, horno a destiempo y rotura de racha',()=>{
 let s=kitchen('libre')
 for(let n=0;n<6;n++)s=nextTicket(serve(bake(prepare(s)),0))
 assert.equal(s.score,1200)
 let manual=nextTicket(serve(bake(prepare(kitchen())),875))
 assert.equal(manual.streak,1)
 manual=serve(bake(prepare(manual)),0)
 assert.equal(manual.score,215);assert.equal(manual.streak,0)
 assert.equal(manual.perfect,1)
})
test('Pulso · claves independientes de jugador, nivel, juego y modo',()=>{
 const keys=['guest','123'].flatMap(id=>[pulseKey('pizza','libre',id),pulseKey('pizza','normal',id),...cups.map((_,i)=>pulseKey('penales',i,id))])
 assert.equal(new Set(keys).size,10)
 for(const v of [NaN,-1,Infinity,'500',{},1.5,1e100])assert.equal(safeBest(v),0)
 assert.equal(safeBest(1100),1100)
})
test('Explorar · reconoce términos chilenos, perfiles, acentos y palabras en cualquier orden',()=>{
 for(const [query,id] of [['futbol','penales'],['@pizza.bigotes','pizza'],['dIBUJOS TV','tv'],['torta','cake'],['cruzar calle','cross'],['orbita nova','reaction'],['pizzeria','pizza'],['mantencion','maestro-frio']]){
  assert.ok(directoryPosts({query}).includes(id),query)
 }
 assert.deepEqual(directoryPosts({query:'../'}),[])
 assert.deepEqual(directoryPosts({category:'Nuevos'}),['zumba','penales','pizza'])
})
test('Explorar · categorías completas, guardados y herramientas independientes',()=>{
 const games=directoryPosts({kind:'Juegos y consola'})
 assert.equal(games.length,38)
 const all=['TV y radio','Aprende','Creativos','Arcade','Herramientas'].flatMap(category=>directoryPosts({category}))
 assert.deepEqual(all.sort(),[...stream].sort())
 assert.deepEqual(directoryPosts({kind:'Herramientas'}),pulseTools)
 assert.deepEqual(directoryPosts({kind:'Guardados',saved:x=>x==='pizza'}),['pizza'])
 assert.deepEqual(directoryPosts({kind:'Juegos y consola',query:'TV y radio'}),[])
})
test('Explorar · recientes locales ordenados, sin duplicados ni rutas desconocidas',()=>{
 assert.deepEqual(recentPosts(null,'pizza'),['pizza'])
 assert.deepEqual(recentPosts(['tv','penales','tv','xxx','constructor'],'penales'),['penales','tv'])
 const recent=recentPosts(stream,'pizza')
 assert.equal(recent.length,10)
 assert.deepEqual(directoryPosts({recent,category:'Recientes'}),recent)
})
test('Explorar · al azar excluye TV, radio, herramientas y juego en curso',()=>{
 assert.equal(surprisePost(['pizza','radio',...pulseTools],'pizza'),'')
 for(let i=1;i<=500;i++){
  const id=surprisePost(stream,'penales',random(i*1871))
  assert.ok(stream.includes(id)&&!['penales','radio','tv',...pulseTools].includes(id))
 }
})
test('Pulso · las portadas, avatares y módulos de juego están disponibles sin conexión',()=>{
 const assets=JSON.parse(readFileSync('sw.js','utf8').match(/const ASSETS=(\[.*\]);/)[1])
 const files=stream.flatMap(id=>[channelFor(id).image,postCover(id)]).filter(Boolean)
 for(const name of ['pulse-bite','pulse-pizza','pulse-penalty','pulse-pair-core','pulse-pizza-art','pulse-penalty-art','pulso-directory'])files.push('arcade/'+name+'.mjs')
 files.push('arcade/pulso-pair.css','arcade/pulso-discover.css')
 for(const file of files){assert.ok(existsSync(file),file);assert.ok(assets.includes(file),file)}
})
test('Torta · mantener, soltar, pausar y salir no dejan mordiscos pendientes',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const controller=new AbortController(),cake=new EventTarget(),button=new EventTarget()
 const doc=new EventTarget(),win=new EventTarget()
 let bites=0,paused=false
 const input=(el,type,id=1,extra={})=>el.dispatchEvent(Object.assign(new Event(type),{pointerId:id,button:0,isPrimary:true,...extra}))
 const backup={document:globalThis.document,window:globalThis.window}
 try{
  Object.assign(globalThis,{document:doc,window:win})
  cakeHold({signal:controller.signal,paused:()=>paused,bite:()=>++bites,buttons:[cake,button]})
  input(button,'pointerdown')
  input(cake,'pointerdown',2,{isPrimary:false})
  t.mock.timers.tick(419)
  assert.equal(bites,1)
  t.mock.timers.tick(1)
  input(doc,'pointerup',2)
  t.mock.timers.tick(165)
  assert.equal(bites,3)
  input(doc,'pointerup')
  input(button,'click',1,{detail:1})
  t.mock.timers.tick(1000)
  assert.equal(bites,3)
  input(button,'click',1,{detail:0})
  assert.equal(bites,4)
  input(button,'pointerdown')
  paused=true
  t.mock.timers.tick(500)
  paused=false
  t.mock.timers.tick(500)
  assert.equal(bites,5)
  input(button,'pointerdown')
  input(doc,'pointercancel')
  t.mock.timers.tick(500)
  assert.equal(bites,6)
  input(button,'pointerdown')
  controller.abort()
  t.mock.timers.tick(500)
  input(button,'pointerdown')
  assert.equal(bites,7)
 }finally{
  controller.abort()
  for(const [k,v] of Object.entries(backup))if(v===undefined)delete globalThis[k];else globalThis[k]=v
 }
})

test('Torta · un clic accesible y el fin de la partida no generan repeticiones',()=>{
 const controller=new AbortController(),button=new EventTarget(),backup={document:globalThis.document,window:globalThis.window}
 let count=0
 try{
  Object.assign(globalThis,{document:new EventTarget(),window:new EventTarget()})
  cakeHold({signal:controller.signal,buttons:[button],paused:()=>false,bite:()=>{count++;return false}})
  button.dispatchEvent(new Event('click'))
  button.disabled=true
  button.dispatchEvent(new Event('click'))
  assert.equal(count,1)
 }finally{
  controller.abort()
  for(const [k,v] of Object.entries(backup))if(v===undefined)delete globalThis[k];else globalThis[k]=v
 }
})
