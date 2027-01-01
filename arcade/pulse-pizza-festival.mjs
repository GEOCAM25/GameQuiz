import {dayKey,seedForDay} from './penalty-cup-core.mjs'
import {pizzaFestivalRow} from './pizza-festival-progress.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {safeBest} from './pulse-pair-core.mjs'
import {ingredients,ingredient,customer} from './pulse-pizza-art.mjs'
import {playClassicPizza} from './pulse-pizza.mjs'
import {ingredientsList,quarters,pizzaModes,pizzaDifficulties,ingredientBits,makePizzaFestival,pizzaTicket,ticketIngredients,toggleQuarter,checkPizza,submitPizza,ovenMeter,removePizza,takeChange,deliverPizza,pizzaFestivalResult,pizzaFestivalKey} from './pizza-festival-core.mjs'
const media='arcade/media/pizza-festival-'
const kitchen=n=>new URL('./media/pizza-festival-kitchen-'+n+'.webp',import.meta.url).href
const money=n=>'$'+n.toLocaleString('es-CL')
const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const places=['Cocina de barrio','Food truck','Festival neón']
const quarterKeys={q:0,w:1,a:2,s:3}
const ordersNames=['Lila','Tomás','Paz','Santi','Emi','Cami','Nico','Sol']
function miniPizza(mask){
 return '<span class="pf-mini" aria-hidden="true">'+[0,1,2,3].map(q=>'<i class="'+(mask&(1<<q)?'filled':'')+'"></i>').join('')+'</span>'
}
function sliceIcons(mask){return ingredientBits(mask).map(i=>ingredient(i)).join('')}
export function playPizzaFestival(root,ctx){
 const reduced=ctx.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches,opt={signal:ctx.signal}
 let phase='intro',mode='festival',difficulty='suave',game=null,selected=0,frame=0,roundAt=0,ovenPower=.5,owner='',day='',matchId='',classicAbort,classicStop,dead=false,wrongCash=new Set(),saved=false,best=0
 const q=s=>root.querySelector(s),app=()=>q('.pf-game'),profile=()=>ctx.profileScope?.()||'guest',now=()=>ctx.now()
 const stopFrame=()=>{cancelAnimationFrame(frame);frame=0}
 function closeClassic(){classicAbort?.abort();classicStop?.();classicAbort=classicStop=null}
 function cutPhase(p){phase=p;app().dataset.pizzaPhase=p}
 function lobby(){
  stopFrame();closeClassic();game=null;phase='intro'
  root.innerHTML=`<div class="pf-game" data-pizza-phase="intro" data-reduced="${reduced}"><div class="pf-lobby">
  <div class="pf-cover" style="--kitchen:url('${kitchen(0)}')"><img src="${media}chef-1.webp" alt="Gatito chef"><div><small>PIZZA BIGOTES</small><h1>PIZZERÍA<br><em>FESTIVAL</em></h1><p>¡Prepara, hornea y cobra!</p></div></div>
  <div class="pf-menu"><p>Porciones, pedidos y vuelto chileno. Atiende a tus clientes.</p>
   <div class="pf-choices" role="group" aria-label="Modalidades">${Object.entries(pizzaModes).map(([k,v])=>`<button data-mode="${k}" aria-pressed="${k===mode}">${v.name}</button>`).join('')}</div>
   <div class="pf-choices" role="group" aria-label="Dificultad">${Object.entries(pizzaDifficulties).map(([k,v])=>`<button data-difficulty="${k}" aria-pressed="${k===difficulty}">${v.name}</button>`).join('')}</div>
   <button class="pf-primary" data-action="play">¡Abrir pizzería!</button><div class="pf-links"><button data-action="help">Cómo jugar</button><button data-action="classic">Pizzería clásica</button></div><small class="pf-best"></small>
  </div></div></div>`
  menuLabels()
 }
 function menuLabels(){
  root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
  root.querySelectorAll('[data-difficulty]').forEach(b=>{b.disabled=mode==='diario';b.setAttribute('aria-pressed',String(b.dataset.difficulty===(mode==='diario'?'normal':difficulty)))})
  q('[data-action="play"]').textContent=mode==='escuela'?'Practicar · sin reloj':mode==='diario'?'Jugar desafío de hoy':'¡Abrir pizzería! · 5 pedidos'
  q('.pf-best').textContent=mode==='escuela'?'3 pedidos guiados · Sin récord':'Récord · '+safeBest(storage.get(pizzaFestivalKey(mode,mode==='diario'?'normal':difficulty,profile(),dayKey()),0)).toLocaleString('es-CL')+' pts'
 }
 function help(){
  cutPhase('help')
  q('.pf-lobby').innerHTML=`<section class="pf-help"><h2>🍕 Prepara una pizza</h2><p><b>1. Pedido:</b> la pizza está dividida en cuatro porciones iguales. ¼ es una esquina; ½ son dos, ¾ son tres. Mira el dibujo y elige ingrediente + porciones.</p><p><b>2. Horno:</b> toca Sacar cuando la aguja esté verde. En Escuela tú ajustas la potencia sin reloj.</p><p><b>3. Caja:</b> calcula el vuelto: dinero recibido menos precio, en pesos chilenos.</p><p><b>4. Entrega:</b> ¡gana puntos y atiende al siguiente cliente!</p><p>Teclado: 1–5 ingrediente, Q W A S porciones, Espacio o Enter para avanzar.</p><button class="pf-primary" data-action="menu">Entendido</button></section>`
 }
 function start(){
  Audio.unlock();owner=profile();day=dayKey();matchId='pizza:'+rand().toString(36)+'-'+rand().toString(36)+'-'+rand().toString(36);saved=false;best=0
  game=makePizzaFestival(mode,difficulty,mode==='diario'?seedForDay(day):rand())
  for(const k of ['chef','kitchen'])for(let i=0;i<3;i++){const img=new Image();img.src=media+k+'-'+i+'.webp'}
  render()
 }
 function ticketRows(t){return ticketIngredients(t).map(x=>`<li>${miniPizza(x.mask)}${ingredient(x.id)}<span><b>${x.name}</b><small>${x.label}</small></span><span class="pf-ticket-side" aria-label="${x.quarters.join(', ')}">${[0,1,2,3].map(i=>x.mask&(1<<i)?['↖','↗','↙','↘'][i]:'·').join(' ')}</span></li>`).join('')}
 function header(t){return `<div class="pf-bar"><button data-action="menu" aria-label="Volver al menú de pizzería">✕</button><b>Pedido ${game.index+1}/${game.orders.length}</b><strong>${game.score.toLocaleString('es-CL')} pts</strong></div><div class="pf-stage-title"><span>${phase==='prep'?'PREPARA':phase==='oven'?'HORNEA':phase==='cash'?'COBRA':'ENTREGA'}</span><small>${places[t.venue]}</small></div>`}
 function render(){
  stopFrame();phase=game.stage;selected=0;wrongCash=new Set();ovenPower=.5;roundAt=now();const t=pizzaTicket(game)
  if(!t)return end()
  root.innerHTML=`<div class="pf-game" data-gesture="pizza-festival" data-pizza-phase="${phase}" data-reduced="${reduced}" style="--kitchen:url('${kitchen(t.venue)}')">${ingredients()}<div class="pf-match">${header(t)}
   <div class="pf-work">${phase==='prep'?prepHTML(t):phase==='oven'?ovenHTML(t):phase==='cash'?cashHTML(t):servedHTML(t)}</div>
   <div class="pf-controls">${phase==='prep'?prepControls():phase==='oven'?ovenControls():phase==='cash'?cashControls(t):servedControls()}</div>
  </div></div>`
  if(phase==='prep')updatePrep()
  if(phase==='oven')tick()
 }
 function prepHTML(t){return `<section class="pf-ticket"><div class="pf-client">${customer(ordersNames.indexOf(t.patron)%6)}<div><span>${t.patron} pide</span><small>¼ = 1 parte · ½ = 2</small></div></div><ul>${ticketRows(t)}</ul><div class="pf-fraction-lesson"><b>4 partes iguales</b><div>${[1,3,7,15].map((m,i)=>`${miniPizza(m)}<small>${['¼','½','¾','1'][i]}</small>`).join('')}</div></div></section><section class="pf-board"><div class="pf-pizza" aria-label="Pizza dividida en cuatro porciones">${quarters.map((name,i)=>`<button data-quarter="${i}" aria-label="${name}"><small>${['↖','↗','↙','↘'][i]}</small><span></span></button>`).join('')}</div><img class="pf-chef tiny" src="${media}chef-1.webp" alt="" aria-hidden="true"></section>`}
 function prepControls(){return `<p class="pf-message" role="status">Elige un ingrediente y toca sus porciones.</p><div class="pf-ingredients" role="group" aria-label="Ingredientes">${ingredientsList.map((name,i)=>`<button data-ingredient="${i}" aria-label="${name}" aria-pressed="${i===0}">${ingredient(i)}${i===1?'<span class="pf-label-full">Champiñón</span><span class="pf-label-short">Champiñ.</span>':`<span>${name}</span>`}</button>`).join('')}</div><button class="pf-primary" data-action="submit">¡Al horno!</button>`}
 function updatePrep(){
  root.querySelectorAll('[data-ingredient]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.ingredient===selected)))
  root.querySelectorAll('[data-quarter]').forEach(b=>{const i=Number(b.dataset.quarter),mask=game.selected[i];b.querySelector('span').innerHTML=sliceIcons(mask);b.dataset.filled=String(!!mask);b.setAttribute('aria-pressed',String(!!(mask&(1<<selected))));b.setAttribute('aria-label',quarters[i]+': '+(ingredientBits(mask).map(n=>ingredientsList[n]).join(', ')||'sin ingredientes'))})
 }
 function choose(i){if(phase!=='prep'||ctx.paused()||!ingredientsList[i])return;selected=i;updatePrep();q('.pf-message').textContent='Añade o quita '+ingredientsList[i].toLowerCase()+' en las porciones.';Audio.sfx('tap')}
 function quarter(i){
  if(phase!=='prep'||ctx.paused())return
  const g=toggleQuarter(game,i,selected);if(g===game)return;game=g;updatePrep()
  const c=checkPizza(game);q('.pf-message').textContent=c.ok?'¡Pedido exacto! Listo para el horno.':ingredientsList[selected]+' · Toca otra vez para quitar.'
  Audio.sfx(c.ok?'correct':'tap')
 }
 function submit(){
  if(phase!=='prep'||ctx.paused())return
  Audio.unlock();const c=checkPizza(game);game=submitPizza(game)
  if(!c.ok){q('.pf-message').textContent='Revisa el pedido: '+(c.missing?c.missing+' faltan':'')+(c.missing&&c.extra?' · ':'')+(c.extra?c.extra+' sobran':'');Audio.sfx('wrong');return}
  Audio.sfx('correct');render()
 }
 function ovenHTML(t){return `<section class="pf-oven"><img class="pf-chef" src="${media}chef-1.webp" alt="Gatito chef"><div class="pf-oven-frame"><b>HORNO</b><div class="pf-oven-window"><div class="pf-hot-pizza"><div class="pf-hot-grid">${game.selected.map(mask=>`<span>${sliceIcons(mask)}</span>`).join('')}</div></div></div><small>¡Que quede doradita!</small></div></section>`}
 function ovenControls(){return `<p class="pf-message" role="status">Saca la pizza cuando la aguja esté en verde.</p><div class="pf-heat" role="meter" aria-label="Punto de horneado" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><u></u></div>${game.mode==='escuela'?'<label class="pf-slider">Ajusta la aguja <input type="range" min="0" max="100" value="50" aria-label="Ajustar punto de horno"></label>':''}<button class="pf-primary" data-action="oven">Sacar del horno</button>`}
 function tick(){
  if(dead||phase!=='oven')return
  if(!ctx.paused()){
   const m=ovenMeter(game,now()-roundAt),power=mode==='escuela'?ovenPower:m.position,el=q('.pf-heat')
   el.style.setProperty('--pos',power*100+'%');el.style.setProperty('--left',(m.center-m.radius)*100+'%');el.style.setProperty('--span',m.radius*200+'%');el.setAttribute('aria-valuenow',Math.round(power*100))
   q('[data-action=oven]').classList.toggle('good',Math.abs(power-m.center)<=m.radius)
  }
  frame=requestAnimationFrame(tick)
 }
 function bake(){
  if(phase!=='oven'||ctx.paused())return
  const power=mode==='escuela'?ovenPower:ovenMeter(game,now()-roundAt).position
  game=removePizza(game,power);Audio.sfx(game.record.perfect?'correct':'tap');render()
 }
 function cashHTML(t){return `<div class="pf-cash"><img class="pf-chef" src="${media}chef-${game.record.perfect?2:0}.webp" alt="Chef con pizza"><div class="pf-receipt"><b>🧾 ${t.patron}</b><span>Pizza <strong>${money(t.cost)}</strong></span><span>Pagó <strong>${money(t.tender)}</strong></span><hr><span>Vuelto <strong>¿?</strong></span><small>${game.record.perfect?'Horno perfecto +180':'Pizza lista +70'}</small></div></div>`}
 function cashControls(t){return `<p class="pf-message" role="status">Calcula: ${money(t.tender)} − ${money(t.cost)}.</p><div class="pf-cash-answers" role="group" aria-label="Vuelto en pesos chilenos">${t.options.map((v,i)=>`<button data-cash="${v}" data-option="${i}">${money(v)}</button>`).join('')}</div>`}
 function cash(v){
  if(phase!=='cash'||ctx.paused()||wrongCash.has(v))return
  const next=takeChange(game,v);if(next===game)return
  game=next
  if(game.stage==='cash'){wrongCash.add(v);q('[data-cash="'+v+'"]').disabled=true;q('.pf-message').textContent='Intenta otra vez: recibido menos precio.';Audio.sfx('wrong');return}
  Audio.sfx('correct');if(game.index===game.orders.length-1)saveFinished(deliverPizza(game));render()
 }
 function servedHTML(t){return `<section class="pf-served"><img src="${media}chef-2.webp" alt="Chef celebrando"><div><small>${t.patron} está feliz</small><h2>¡Pedido entregado!</h2><b>+${game.record.prepPoints+game.record.ovenPoints+game.record.cashPoints} pts</b><p>Vuelto: ${money(t.tender)} − ${money(t.cost)} = <b class="pf-change">${money(t.change)}</b></p><p>${game.record.prepErrors===0?'Ingredientes exactos':'Corregiste el pedido'} · ${game.record.perfect?'Horno perfecto':'Buen horneado'}</p></div></section>`}
 function servedControls(){return `<button class="pf-primary" data-action="deliver">${game.index===game.orders.length-1?'Ver resultado':'Siguiente cliente'}</button>`}
 function deliver(){
  if(phase!=='served'||ctx.paused())return
  game=deliverPizza(game);if(game.finished)end();else render()
 }
 function saveFinished(finished){
  if(saved||mode==='escuela'||profile()!==owner||!pizzaFestivalResult(finished).complete)return
  const r=pizzaFestivalResult(finished);saved=true;const key=pizzaFestivalKey(mode,finished.difficulty,owner,day)
  best=Math.max(safeBest(storage.get(key,0)),r.score);storage.set(key,best)
  const row=pizzaFestivalRow(finished,matchId,Date.now(),day);if(row)try{ctx.recordResult?.(row)}catch{}
 }
 function end(){
  stopFrame();phase='end';const r=pizzaFestivalResult(game)
  if(!r.complete)return
  saveFinished(game)
  Audio.sfx('win')
  root.innerHTML=`<div class="pf-game" data-pizza-phase="end" data-reduced="${reduced}" style="--kitchen:url('${kitchen(2)}')"><section class="pf-final"><img src="${media}chef-2.webp" alt="Gatito chef celebrando"><small>${pizzaModes[mode].name}</small><h2>¡Turno completo!</h2><strong>${r.score.toLocaleString('es-CL')} pts</strong><div class="pf-stars">${'★'.repeat(r.stars)}${'☆'.repeat(3-r.stars)}</div><p>${r.orders} pedidos · ${r.perfectOvens} hornos perfectos · ${r.perfectOrders} pedidos impecables</p><small>${mode==='escuela'?'Práctica sin récord':'Récord '+best.toLocaleString('es-CL')+' pts'}</small><button class="pf-primary" data-action="play">Jugar otra vez</button><button data-action="menu">Cambiar modo</button></section></div>`
 }
 function classic(){stopFrame();phase='classic';classicAbort=new AbortController();classicStop=playClassicPizza(root,{...ctx,signal:classicAbort.signal},lobby)}
 root.addEventListener('click',e=>{
  if(dead||phase==='classic'||ctx.paused())return
  const b=e.target.closest('button');if(!b||b.disabled)return
  if(b.dataset.mode&&phase==='intro'){mode=b.dataset.mode;menuLabels();return}
  if(b.dataset.difficulty&&phase==='intro'){difficulty=b.dataset.difficulty;menuLabels();return}
  if(b.dataset.ingredient!==undefined){choose(+b.dataset.ingredient);return}
  if(b.dataset.quarter!==undefined){quarter(+b.dataset.quarter);return}
  if(b.dataset.cash!==undefined){cash(+b.dataset.cash);return}
  switch(b.dataset.action){case'menu':lobby();break;case'help':help();break;case'classic':classic();break;case'play':if(['intro','end'].includes(phase))start();break;case'submit':submit();break;case'oven':bake();break;case'deliver':deliver();break}
 },opt)
 root.addEventListener('input',e=>{if(phase==='oven'&&mode==='escuela'&&e.target.matches('.pf-slider input'))ovenPower=Number(e.target.value)/100},opt)
 window.addEventListener('keydown',e=>{
  if(!game||ctx.paused()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return
  if(phase==='prep'&&/^[1-5]$/.test(e.key)){e.preventDefault();choose(Number(e.key)-1)}
  else if(phase==='prep'&&quarterKeys[e.key.toLowerCase()]!==undefined){e.preventDefault();quarter(quarterKeys[e.key.toLowerCase()])}
  else if(phase==='cash'&&/^[1-4]$/.test(e.key)){e.preventDefault();cash(pizzaTicket(game).options[Number(e.key)-1])}
  else if(['Enter',' '].includes(e.key)&&!e.target.closest?.('[data-action=menu]')){if(phase==='prep'){e.preventDefault();submit()}else if(phase==='oven'){e.preventDefault();bake()}else if(phase==='served'){e.preventDefault();deliver()}}
 },opt)
 window.addEventListener('gamequiz:profile-changed',()=>{if(game&&profile()!==owner)lobby();else if(phase==='intro')menuLabels()},opt)
 lobby();return()=>{dead=true;stopFrame();closeClassic()}
}
