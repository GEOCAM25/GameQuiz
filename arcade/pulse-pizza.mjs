import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {bake,checkOrder,customers,heat,kitchen,nextTicket,pulseKey,safeBest,selectTopping,serve,toppings} from './pulse-pair-core.mjs'
import {customer,ingredients,ingredient,pizzaBase,toppingLayer} from './pulse-pizza-art.mjs'

export function playClassicPizza(root,ctx,onMenu){
 root.innerHTML=`<div class="pz-game">
 ${ingredients()}
 <div class="pz-hud"><b></b><span></span><button class="pz-mode"></button></div>
 <div class="pz-ticket"></div>
 <div class="pz-kitchen"><div class="pz-paddle">${pizzaBase()}</div><div class="pz-call" role="status"></div></div>
 <div class="pz-counter"><div class="pz-options"></div><button class="pz-send"></button></div>
 </div>`
 const q=s=>root.querySelector(s),game=q('.pz-game'),tray=q('.pz-options'),send=q('.pz-send')
 const mode=q('.pz-mode'),message=q('.pz-call'),opt={signal:ctx.signal}
 let owner=ctx.profileScope?.(),state,frame,startTime,hideAt=0,focusBefore=false
 const key=()=>pulseKey('pizza',state.mode,owner)
 if(ctx.reduced)game.classList.add('pz-reduced')
 function say(s,delay=0){
  message.textContent=s;hideAt=delay?ctx.now()+delay:0
  if(hideAt&&!frame)frame=requestAnimationFrame(tick)
 }
 function updateScore(){
  q('.pz-hud b').textContent='Pedido '+Math.min(state.index+1,6)+'/6'
  q('.pz-hud span').textContent=state.score+' pts'
 }
 function renderTicket(){
  const order=state.orders[state.index]
  q('.pz-ticket').innerHTML=customer(state.index)+`<div><b>${customers[state.index]} pide</b><div>${order.map(i=>`<span data-needed="${i}" aria-label="${toppings[i]}">${ingredient(i)}</span>`).join('')}</div></div>`
 }
 function renderTrays(){
  tray.innerHTML=toppings.map((name,i)=>`<button aria-label="${name}" data-ingredient="${i}" aria-pressed="false" aria-keyshortcuts="${i+1}">${ingredient(i)}<span>${name}</span></button>`).join('')
  send.textContent=state.mode==='libre'?'Entregar pizza':'Al horno'
 }
 function mark(id){
  if(ctx.paused()||state.stage!=='prep')return
  const next=selectTopping(state,id)
  if(next===state)return
  state=next
  const added=state.selected.includes(id),order=state.orders[state.index]
  const b=tray.querySelector('[data-ingredient="'+id+'"]')
  b.setAttribute('aria-pressed',String(added))
  b.classList.toggle('extra',added&&!order.includes(id))
  q('[data-needed="'+id+'"]')?.classList.toggle('got',added)
  if(added)q('.pz-on-top').insertAdjacentHTML('beforeend',toppingLayer(id))
  else q('[data-layer="'+id+'"]')?.remove()
  const check=checkOrder(state)
  say(check.extra.length?'Quita '+toppings[check.extra[0]].toLowerCase()+' con otro toque':check.ok?'¡Pedido listo!':'',check.ok?700:0)
  Audio.sfx(check.ok?'correct':'tap')
 }
 function prep(){
  game.dataset.stage='prep';say('')
  q('.pz-on-top').replaceChildren()
  updateScore();renderTicket();renderTrays()
  mode.disabled=state.index>0
  mode.textContent=state.mode==='libre'?'Sin reloj':'Con horno'
  mode.title='Cambiar entre horno manual y automático antes del primer pedido'
  mode.setAttribute('aria-label',mode.textContent+'. Cambiar modo de horno')
  if(!state.index)say('Toca los ingredientes del pedido',3000)
 }
 function reset(newMode){
  const pref=storage.get(pulseKey('pizza','mode',owner),ctx.reduced?'libre':'normal')
  state=kitchen(newMode||pref)
  prep()
 }
 function beginBake(){
  const {missing,extra,ok}=checkOrder(state)
  if(!ok){
   say(extra.length?'Quita '+toppings[extra[0]].toLowerCase():'Falta '+toppings[missing[0]].toLowerCase(),2000)
   Audio.sfx('wrong');return
  }
  state=bake(state);mode.disabled=true
  startTime=ctx.now()
  if(!frame)frame=requestAnimationFrame(tick)
  if(state.mode==='libre'){finishBake();return}
  game.dataset.stage='oven';say('')
  const {center,radius}=heat(state,0)
  tray.innerHTML=`<div class="pz-heat"><b>¡Sácala en la zona verde!</b><div><i style="left:${(center-radius)*100}%;width:${radius*200}%"></i><em></em></div></div>`
  send.textContent='Sacar del horno'
  Audio.sfx('tap')
 }
 function finishBake(){
  state=serve(state,ctx.now()-startTime)
  game.dataset.stage='served'
  say((state.streak?'¡Perfecta!':'¡Buen intento!')+' +'+state.gain)
  tray.innerHTML=`<div class="pz-note">${state.streak>1?'¡Racha de '+state.streak+' pizzas perfectas!':state.streak?'¡A '+customers[state.index]+' le encantó!':'El verde da puntos extra'}</div>`
  send.textContent=state.index===5?'Ver resultado':'Siguiente pedido'
  updateScore()
  Audio.sfx(state.streak?'correct':'tap')
 }
 function next(){
  state=nextTicket(state)
  if(state.stage!=='end'){prep();return}
  game.dataset.stage='end'
  const prev=safeBest(storage.get(key(),0))
  storage.set(key(),Math.max(prev,state.score))
  say(state.perfect+' de 6 perfectas')
  q('.pz-ticket').innerHTML=customer(0)+`<div><b>¡Turno completo!</b><strong>${state.score} puntos</strong></div>`
  tray.innerHTML=`<div class="pz-note">${state.score>prev?'¡Nuevo récord!':'Récord · '+prev+' pts'}</div>`
  send.textContent='Jugar otra vez'
  if(onMenu)tray.insertAdjacentHTML('beforeend','<button class="pz-back" data-legacy-menu>Volver a los modos</button>')
  Audio.sfx('win')
 }
 function act(){
  if(ctx.paused())return
  Audio.unlock()
  if(state.stage==='prep')beginBake()
  else if(state.stage==='oven')finishBake()
  else if(state.stage==='served')next()
  else reset()
 }
 mode.onclick=()=>{
  if(ctx.paused()||state.index||state.stage!=='prep')return
  const next=state.mode==='libre'?'normal':'libre'
  storage.set(pulseKey('pizza','mode',owner),next)
  state={...state,mode:next}
  mode.textContent=next==='libre'?'Sin reloj':'Con horno'
  mode.setAttribute('aria-label',mode.textContent+'. Cambiar modo de horno')
  send.textContent=next==='libre'?'Entregar pizza':'Al horno'
  say(next==='libre'?'Horneado automático':'Controla el horno con un toque',2100)
 }
 tray.onclick=e=>{
  if(e.target.closest('[data-legacy-menu]')){onMenu?.();return}
  const b=e.target.closest('[data-ingredient]')
  if(b){Audio.unlock();mark(Number(b.dataset.ingredient))}
 }
 send.onclick=act
 document.addEventListener('keydown',e=>{
  if(ctx.paused()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('dialog,input,textarea,select,[contenteditable]'))return
  if(/^[1-5]$/.test(e.key)){e.preventDefault();Audio.unlock();mark(Number(e.key)-1)}
  if((e.key===' '||e.key==='Enter')&&!e.target.closest?.('button')){e.preventDefault();act()}
 },opt)
 function tick(){
  frame=0
  if(!ctx.paused()){
   if(hideAt&&ctx.now()>hideAt)say('')
   if(state.stage==='oven'){
    const h=heat(state,ctx.now()-startTime)
    q('.pz-heat em').style.left=h.position*100+'%'
    if(focusBefore!==h.perfect){focusBefore=h.perfect;send.classList.toggle('ready',focusBefore)}
   }else if(focusBefore){send.classList.remove('ready');focusBefore=false}
  }
  if(hideAt||state.stage==='oven'||focusBefore)frame=requestAnimationFrame(tick)
 }
 window.addEventListener('gamequiz:profile-changed',()=>{
  if(owner!==ctx.profileScope?.()){owner=ctx.profileScope?.();reset()}
 },opt)
 reset()
 return ()=>cancelAnimationFrame(frame)
}

export {playPizzaFestival as playPizza} from './pulse-pizza-festival.mjs'
