import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {cups,kick,settleKick,shootout,pulseKey,safeBest} from './pulse-pair-core.mjs'
import {penaltyArt} from './pulse-penalty-art.mjs'

export function playClassicPenalties(root,ctx,onMenu){
 root.innerHTML=`<div class="pk-game">
  <canvas data-gesture="penalty" role="application" tabindex="0" aria-label="Penales de barrio. Toca el arco o apunta con las flechas y dispara con espacio. La estrella suma 80 puntos extra."></canvas>
  <div class="pk-hud"><span></span><div class="pk-shots"></div><b></b></div>
  <div class="pk-tag"></div><p class="pk-hint"></p><div class="pk-live" role="status"></div>
  <div class="pk-finish p-scroll" hidden></div>
 </div>`
 const q=s=>root.querySelector(s),cv=q('canvas'),art=penaltyArt(cv),popup=q('.pk-finish')
 const opt={signal:ctx.signal},duration=ctx.reduced?250:440
 let state,owner,started,shot,at,frame,drag,aim,finish=false,landed=false,lastPaint=0
 const now=()=>ctx.now(),seconds=()=>(now()-started)/1000
 const guidance=window.matchMedia?.('(pointer:fine)').matches?'Haz clic en el arco o apunta con flechas y usa espacio':'Toca el arco o arrastra el balón hasta él'
 function hud(){
  const cup=cups[state.level]
  q('.pk-hud span').textContent=cup.name
  q('.pk-hud b').textContent=state.score+' pts'
  q('.pk-shots').innerHTML=Array.from({length:5},(_,i)=>`<i class="${state.shots[i]?(state.shots[i].goal?'hit':'miss'):''}">${state.shots[i]?(state.shots[i].goal?'✓':'×'):''}</i>`).join('')
  q('.pk-shots').setAttribute('aria-label',state.goals+(state.goals===1?' gol en ':' goles en ')+state.shots.length+(state.shots.length===1?' tiro':' tiros'))
  q('.pk-tag').textContent='Meta · '+cup.need+' goles en 5 tiros'
 }
 function start(level){
  owner=ctx.profileScope?.()
  state=shootout(level);started=now()
  finish=landed=false;aim=shot=drag=null
  popup.hidden=true;popup.replaceChildren()
  q('.pk-live').textContent=''
  q('.pk-hint').textContent=guidance
  cv.tabIndex=0;hud()
 }
 function result(){
  finish=true;cv.tabIndex=-1;cancelAnimationFrame(frame)
  const won=state.goals>=cups[state.level].need,last=state.level===cups.length-1
  const key=pulseKey('penales',state.level,owner)
  const prev=safeBest(storage.get(key,0)),best=Math.max(prev,state.score)
  storage.set(key,best)
  popup.hidden=false
  popup.innerHTML=`<section><small>${cups[state.level].name} · ${state.goals} de 5 goles</small>
   <strong>${won?(last?'¡Campeón del barrio!':'¡Clasificaste!'):'¡Otra oportunidad!'}</strong>
   <p>${state.score} pts · ${state.score>prev?'Nuevo récord':'Récord '+best}</p>
   <p>${state.bonus?'Tiros de oro · '+state.bonus:'Apunta al lado libre. La estrella da 80 puntos extra.'}</p>
   ${won?`<button data-level="${last?0:state.level+1}">${last?'Jugar otra copa':'Siguiente cancha'}</button>`:''}
   <button data-level="${state.level}">Repetir tanda</button>${onMenu?'<button data-pk-menu>Volver a los modos</button>':''}</section>`
  popup.querySelector('button').focus({preventScroll:true})
  if(won)Audio.sfx('win')
 }
 function fire(point){
  if(!point||shot||finish||ctx.paused())return
  Audio.unlock()
  const x=Math.max(-1.32,Math.min(1.32,point.x)),y=Math.max(-.35,Math.min(1.35,point.y))
  shot=kick(state,x,y,seconds())
  if(!shot)return
  at=now();landed=false;aim=null
  Audio.sfx('football-shoot')
  q('.pk-hint').textContent=''
 }
 function tick(){
  if(!ctx.paused()&&!finish){
   const elapsed=shot?now()-at:0
   if(shot&&elapsed>=duration&&!landed){
    landed=true;state=settleKick(state,shot);hud()
    const live=q('.pk-live')
    live.textContent=shot.outcome+(shot.points?' +'+shot.points:'')
    live.classList.toggle('success',shot.goal)
    Audio.sfx(shot.goal?'football-goal':'football-save')
   }
   if(shot||aim||now()-lastPaint>=(ctx.reduced?40:15)){
    art.paint(state,seconds(),shot,elapsed/duration,aim,ctx.reduced)
    lastPaint=now()
   }
   if(shot&&elapsed>=duration+850){
    shot=null;q('.pk-live').textContent=''
    if(state.shots.length===5)result()
    else q('.pk-hint').textContent=state.shots.length===1?'La estrella suma 80 puntos extra':'Tiro '+(state.shots.length+1)+' de 5 · '+state.goals+(state.goals===1?' gol':' goles')
   }
  }
  if(!finish)frame=requestAnimationFrame(tick)
 }
 function cancel(){drag=aim=null}
 cv.addEventListener('pointerdown',e=>{
  if(shot||finish||ctx.paused()||drag||e.button!==0||!e.isPrimary)return
  const p=art.point(e);if(!p)return
  drag={id:e.pointerId,fromPitch:p.y>1.18}
  cv.setPointerCapture?.(e.pointerId)
  if(!drag.fromPitch)aim=p
 },opt)
 cv.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const p=art.point(e)
  if(p)aim=p
 },opt)
 cv.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  const p=art.point(e),low=drag.fromPitch&&p?.y>1.18
  cancel()
  if(low){q('.pk-hint').textContent='Suelta dentro del arco para patear';return}
  fire(p)
 },opt)
 for(const event of ['pointercancel','lostpointercapture'])cv.addEventListener(event,e=>{if(e.pointerId===drag?.id)cancel()},opt)
 window.addEventListener('blur',cancel,opt)
 document.addEventListener('visibilitychange',cancel,opt)
 document.addEventListener('keydown',e=>{
  if(ctx.paused()||shot||finish||drag||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('dialog,input,textarea,select,[contenteditable]'))return
  const move={ArrowLeft:[-.125,0],ArrowRight:[.125,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key]
  if(!move&&(e.target.closest?.('button')||!['Enter',' '].includes(e.key)))return
  if(move)cv.focus({preventScroll:true})
  e.preventDefault()
  aim??={x:0,y:.5}
  if(move){
   aim.x=Math.max(-.92,Math.min(.92,aim.x+move[0]))
   aim.y=Math.max(.1,Math.min(.9,aim.y+move[1]))
   q('.pk-hint').textContent='Apunta con las flechas · Espacio para patear'
  }else if(!e.repeat)fire(aim)
 },opt)
 popup.onclick=e=>{
  if(e.target.closest('[data-pk-menu]')){onMenu?.();return}
  const b=e.target.closest('[data-level]')
  if(!b||!finish)return
  start(Number(b.dataset.level));tick();cv.focus({preventScroll:true})
 }
 window.addEventListener('gamequiz:profile-changed',()=>{if(owner!==ctx.profileScope?.()){cancelAnimationFrame(frame);start(0);tick()}},opt)
 start(0);tick()
 return ()=>{cancelAnimationFrame(frame);art.stop()}
}

export {playPenaltyCup as playPenalties} from './pulse-penalty-cup.mjs'
