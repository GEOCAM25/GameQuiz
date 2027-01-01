import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {safeBest} from './pulse-pair-core.mjs'
import {dayKey} from './penalty-cup-core.mjs'
import {nightModes,nightDifficulties,nightScenes,nightVehicles,nightObstacles,nightLabels,NIGHT_TICK,NIGHT_COUNTDOWN,nightDailySeed,createNight,nightMove,nightBoost,tickNight,nightRowTicks,nightClock,nightResult,nightRecordKey} from './night-delivery-core.mjs'
import {nightProgressRow} from './night-delivery-progress.mjs'
const media='arcade/media/night-delivery-',asset=n=>media+n+'.webp',vehicles=['van','pickup','truck']
const random=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const fmt=n=>n.toLocaleString('es-CL')
export function playNightDelivery(root,ctx,playClassic){
 const opts={signal:ctx.signal},reduced=ctx.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
 const q=s=>root.querySelector(s),profile=()=>ctx.profileScope?.()||'guest'
 let mode='repartos',difficulty='tranquilo',scene=0,vehicle=0,phase='intro',g=null,frame=0,last=0,acc=0,dead=false,legacyStop=null,legacyAbort=null,owner='',day='',id='',saved=false,best=0,gesture=null,renderedIndex=-1,effectAt=0,effect=''
 function stop(){cancelAnimationFrame(frame);frame=0;gesture=null}
 function closeClassic(){legacyAbort?.abort();legacyStop?.();legacyStop=null;legacyAbort=null}
 function lobby(){
  stop();closeClassic();g=null;phase='intro'
  root.innerHTML=`<div class="nd-game" data-night-phase="intro" data-reduced="${reduced}"><div class="nd-lobby p-scroll"><div class="nd-cover"><img src="${asset(vehicles[vehicle])}" alt="${nightVehicles[vehicle]}"><div><small>RUTAS DE MAX</small><h1>TURNO<br>DE NOCHE</h1><p>REPARTOS TURBO</p></div></div><div class="nd-menu"><div class="nd-options" aria-label="Modalidad">${Object.entries(nightModes).map(([k,v])=>`<button data-mode="${k}">${v.name}</button>`).join('')}</div><div class="nd-options nd-three" aria-label="Dificultad">${Object.entries(nightDifficulties).map(([k,v])=>`<button data-difficulty="${k}">${v.name}</button>`).join('')}</div><div class="nd-selects"><label>Ruta<select data-scene>${nightScenes.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></label><label>Vehículo<select data-vehicle>${nightVehicles.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></label></div><button class="nd-main" data-action="play">¡A repartir!</button><div class="nd-links"><button data-action="help">Cómo jugar</button><button data-action="classic">Clásico</button></div><small class="nd-record"></small></div></div></div>`
  menuLabels()
 }
 function menuLabels(){
  const daily=mode==='diario',effective=daily?nightDailySeed(dayKey())%3:scene
  q('.nd-cover').style.setProperty('--scene',`url('${asset('scene-'+effective)}')`)
  const img=q('.nd-cover img');img.src=asset(vehicles[vehicle]);img.alt=nightVehicles[vehicle]
  root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
  root.querySelectorAll('[data-difficulty]').forEach(b=>{b.disabled=daily;b.setAttribute('aria-pressed',String(b.dataset.difficulty===(daily?'normal':difficulty)))})
  q('[data-scene]').value=effective;q('[data-scene]').disabled=daily;q('[data-vehicle]').value=vehicle
  q('[data-action=play]').textContent=mode==='practica'?'Practicar a tu ritmo':daily?'¡Reto de hoy!':mode==='contrarreloj'?'Contrarreloj · 24 pasos':'¡A repartir!'
  q('.nd-record').textContent=mode==='practica'?'Aprende sin perder récords':'Récord '+fmt(safeBest(storage.get(nightRecordKey(mode,difficulty,profile(),dayKey()),0)))+' pts'
 }
 function help(){
  phase='help';q('.nd-game').dataset.nightPhase='help'
  q('.nd-lobby').innerHTML=`<section class="nd-help"><h2>🚚 Repartos de arcade</h2><p>Elige un carril con las flechas, deslizando o tocando el carril. También funcionan ←, → y 1–3.</p><div class="nd-guide"><span><img src="${asset('package')}" alt="">Recoge paquetes</span><span><i>🏠</i>Entrega en la casa verde</span><span><i>⭐</i>Estrellas: turbo de puntos</span><span><img src="${asset('barrier')}" alt="">Evita obstáculos</span></div><p>Con dos estrellas pulsa Turbo (espacio) para duplicar los puntos de los próximos tres pasos. Un choque corta el combo, pero no termina la partida. Mira los objetos que vienen y cambia con tiempo.</p><p>Tranquilo tiene siempre un carril de escape adicional. En Práctica, elige un carril y pulsa Avanzar sin preocuparte del reloj. No afecta tus récords. El reto diario es igual para todos. Es una pista de fantasía, no una lección para conducir en calles reales.</p><button class="nd-main" data-action="menu">¡Entendido!</button></section>`
 }
 function start(){
  closeClassic();stop();Audio.unlock();owner=profile();day=dayKey();id='night:'+random().toString(36)+'-'+random().toString(36)+'-'+random().toString(36);saved=false;best=0
  const seed=mode==='diario'?nightDailySeed(day):random()
  g=createNight({mode,difficulty,seed,scene:mode==='diario'?seed%3:scene,vehicle});phase='play';last=ctx.now();acc=0;renderedIndex=-1;effect='';effectAt=0
  root.innerHTML=`<div class="nd-game" data-night-phase="play" data-gesture="night-delivery" data-reduced="${reduced}" style="--scene:url('${asset('scene-'+g.scene)}')"><div class="nd-play p-scroll"><header class="nd-hud"><button data-action="menu" aria-label="Volver al menú">✕</button><strong data-score>0 pts</strong><b data-time>3</b></header><div class="nd-stats"><span>📦 <b data-cargo>0</b></span><span>🏠 <b data-deliveries>0</b></span><span>⭐ <b data-charge>0</b></span><span>💥 <b data-crashes>0</b></span></div><div class="nd-board" data-gesture="night-delivery" aria-label="Pista de tres carriles"><div class="nd-horizon"></div><div class="nd-road"><i></i><i></i><i></i></div><div class="nd-rows"></div><div class="nd-crossline"></div><div class="nd-player"><img src="${asset(vehicles[g.vehicle])}" alt=""><b>TÚ</b></div><div class="nd-count"><b>3</b><small>¡Prepárate!</small></div><div class="nd-shield" hidden>✸ TURBO ×2</div></div><div class="nd-side"><div class="nd-next"><small>PRÓXIMO PASO</small><b data-next></b></div><p class="nd-message" role="status">¡Prepárate!</p><div class="nd-controls"><button data-lane="0" aria-label="Carril izquierdo, 1">⬅<small>1</small></button><button data-lane="1" aria-label="Carril central, 2">⬆<small>2</small></button><button data-lane="2" aria-label="Carril derecho, 3">➡<small>3</small></button>${mode==='practica'?'<button class="nd-turbo" data-action="step">▶ Avanzar<small>Sin reloj</small></button>':'<button class="nd-turbo" data-action="boost">⚡ Turbo<small>2 ⭐</small></button>'}</div></div></div></div>`
  for(const n of [...vehicles,...nightObstacles,'package',...nightScenes.map((_,i)=>'scene-'+i)]){const img=new Image();img.src=asset(n)}
  const board=q('.nd-board')
  board.addEventListener('pointerdown',e=>{if(ctx.paused()||!e.isPrimary||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};board.setPointerCapture?.(e.pointerId)},{signal:ctx.signal})
  board.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.abs(dx)>24&&Math.abs(dx)>Math.abs(dy))move(g.lane+Math.sign(dx));else if(Math.abs(dy)<24){const b=board.getBoundingClientRect();move(Math.max(0,Math.min(2,Math.floor((e.clientX-b.left)/b.width*3))))}},{signal:ctx.signal})
  board.addEventListener('pointercancel',()=>gesture=null,{signal:ctx.signal})
  draw();frame=requestAnimationFrame(loop)
 }
 function move(lane){if(phase!=='play'||ctx.paused()||!g)return;lane=Math.max(0,Math.min(2,lane));if(lane===g.lane)return;g=nightMove(g,lane);Audio.sfx('night-turn');draw()}
 function boost(){if(phase!=='play'||ctx.paused())return;const next=nightBoost(g);if(next===g)return;g=next;Audio.sfx('night-boost');draw()}
 function cell(item){const bad=nightObstacles.includes(item),symbol={delivery:'🏠',star:'★',empty:'·'}[item]
  return `<div class="nd-cell ${bad?'danger':item==='empty'?'clear':'reward'}" data-item="${item}">${symbol?`<i>${symbol}</i>`:`<img src="${asset(item)}" alt="">`}<b>${nightLabels[item]}</b></div>`
 }
 function draw(){
  if(phase!=='play'||!g)return
  const clock=nightClock(g),row=g.rows[g.index]
  q('[data-score]').textContent=fmt(g.score)+' pts';q('[data-time]').textContent=clock.countdown?''+clock.countdown:mode==='practica'?'Sin reloj':clock.remaining+' s'
  q('[data-cargo]').textContent=g.cargo;q('[data-deliveries]').textContent=g.deliveries+'/'+g.rows.filter(r=>r.type==='delivery').length;q('[data-charge]').textContent=g.charge;q('[data-crashes]').textContent=g.collisions
  q('.nd-player').style.setProperty('--lane',g.lane);q('.nd-shield').hidden=!g.boost;q('.nd-board').dataset.effect=ctx.now()<effectAt?effect:g.boost?'turbo':''
  q('.nd-count').hidden=!clock.countdown;if(clock.countdown)q('.nd-count b').textContent=clock.countdown
  if(mode==='practica')q('[data-action=step]').disabled=clock.countdown>0;else q('[data-action=boost]').disabled=g.charge<2||g.boost>0||clock.countdown>0
  root.querySelectorAll('[data-lane]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.lane===g.lane)))
  if(renderedIndex!==g.index){
   renderedIndex=g.index
   q('.nd-rows').innerHTML=g.rows.slice(g.index,g.index+3).map((r,i)=>`<div class="nd-row" data-row="${i}">${r.cells.map(cell).join('')}</div>`).join('')
   q('[data-next]').textContent=row?row.cells.map(n=>nightLabels[n]).join(' · '):'Meta';if(mode==='practica'&&row)q('.nd-next small').textContent='PISTA: '+['IZQUIERDA','CENTRO','DERECHA'][row.target]
  }
  root.querySelectorAll('.nd-row').forEach((el,i)=>{
   let y=(mode==='practica'?72:45+clock.fraction*37)-i*37;if(reduced&&mode!=='practica')y=45+Math.floor(clock.fraction*3)*12-i*37
   el.style.setProperty('--y',y+'%');el.style.setProperty('--scale',String(Math.max(.56,Math.min(1,.62+y/200))))
  })
  if(q('.nd-message').textContent!==g.event)q('.nd-message').textContent=g.event
 }
 function loop(){
  if(dead||phase!=='play')return
  const now=ctx.now(),delta=Math.max(0,Math.min(200,now-last));last=now
  if(!ctx.paused()&&(mode!=='practica'||g.ticks<NIGHT_COUNTDOWN)){
   acc+=delta;const n=Math.floor(acc/NIGHT_TICK)
   if(n){acc-=n*NIGHT_TICK;const old=g;g=tickNight(g,mode==='practica'?Math.min(n,NIGHT_COUNTDOWN-g.ticks):n)
    if(old.ticks<NIGHT_COUNTDOWN&&g.ticks>=NIGHT_COUNTDOWN){g={...g,event:'¡Vamos! Mira el próximo carril.'};Audio.sfx('night-go')}
    if(g.index!==old.index){effect=g.collisions>old.collisions?'impact':g.deliveries>old.deliveries?'delivery':g.cargo>old.cargo||g.stars>old.stars?'reward':'';effectAt=now+450;if(effect)Audio.sfx(effect==='impact'?'night-impact':effect==='delivery'?'night-delivery':g.cargo>old.cargo?'night-package':'night-star')}
    if(g.finished){finish();return}
    draw()
   }
  }
  if(mode==='practica'&&effectAt&&ctx.now()>=effectAt){effectAt=0;draw()}
  frame=requestAnimationFrame(loop)
 }
 function advancePractice(){if(mode!=='practica'||phase!=='play'||ctx.paused()||g.ticks<NIGHT_COUNTDOWN)return;const old=g;g=tickNight(g,nightRowTicks(g));effect=g.collisions>old.collisions?'impact':g.deliveries>old.deliveries?'delivery':g.cargo>old.cargo||g.stars>old.stars?'reward':'';effectAt=ctx.now()+450;if(effect)Audio.sfx(effect==='impact'?'night-impact':effect==='delivery'?'night-delivery':g.cargo>old.cargo?'night-package':'night-star');if(g.finished)finish();else draw()}
 function finish(){
  stop();phase='done';const r=nightResult(g)
  if(!saved&&mode!=='practica'&&profile()===owner){saved=true;const key=nightRecordKey(mode,difficulty,owner,day);best=Math.max(r.score,safeBest(storage.get(key,0)));storage.set(key,best);const row=nightProgressRow(g,id,Date.now(),day);if(row)try{ctx.recordResult?.(row)}catch{}}
  Audio.sfx('night-finish')
  root.innerHTML=`<div class="nd-game" data-night-phase="done" data-reduced="${reduced}" style="--scene:url('${asset('scene-'+g.scene)}')"><section class="nd-final p-scroll"><img src="${asset(vehicles[g.vehicle])}" alt=""><small>${nightModes[mode].name}</small><h2>¡Ruta completada!</h2><b>${fmt(r.score)} pts</b><strong>${'★'.repeat(r.medals)}${'☆'.repeat(3-r.medals)}</strong><p>🏠 ${r.deliveries}/${r.target} entregas · ⭐ ${r.stars} estrellas<br>💥 ${r.collisions} choques · ${r.clean} pasos limpios</p><small>${mode==='practica'?'Práctica sin récord':'Récord '+fmt(best)+' pts'}</small><button class="nd-main" data-action="play">Otra ruta</button><button data-action="menu">Cambiar modo</button></section></div>`
 }
 function classic(){
  stop();phase='classic';legacyAbort=new AbortController();legacyStop=playClassic(root,{...ctx,signal:legacyAbort.signal})
  const b=document.createElement('button');b.className='nd-back';b.textContent='Volver a modos';b.onclick=lobby;root.appendChild(b)
 }
 root.addEventListener('click',e=>{
  if(dead||phase==='classic'||ctx.paused())return;const b=e.target.closest('button');if(!b||b.disabled)return
  if(phase==='intro'&&b.dataset.mode){mode=b.dataset.mode;menuLabels();return}
  if(phase==='intro'&&b.dataset.difficulty){difficulty=b.dataset.difficulty;menuLabels();return}
  if(b.dataset.lane!==undefined){move(+b.dataset.lane);return}
  switch(b.dataset.action){case'menu':lobby();break;case'help':help();break;case'classic':classic();break;case'play':if(['intro','done'].includes(phase))start();break;case'boost':boost();break;case'step':advancePractice();break}
 },opts)
 root.addEventListener('change',e=>{if(phase!=='intro')return;if(e.target.matches('[data-scene]'))scene=+e.target.value;if(e.target.matches('[data-vehicle]'))vehicle=+e.target.value;menuLabels()},opts)
 window.addEventListener('keydown',e=>{
  if(phase!=='play'||ctx.paused()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,select,textarea,[contenteditable]'))return
  if(['ArrowLeft','ArrowRight','ArrowUp','1','2','3',' '].includes(e.key)){e.preventDefault();if(e.key===' '){if(mode==='practica')advancePractice();else boost()}else if(e.key==='ArrowLeft')move(g.lane-1);else if(e.key==='ArrowRight')move(g.lane+1);else if(e.key==='ArrowUp')move(1);else move(+e.key-1)}
 },opts)
 window.addEventListener('gamequiz:profile-changed',()=>{if(g&&owner!==profile())lobby();else if(phase==='intro')menuLabels()},opts)
 lobby();return()=>{dead=true;stop();closeClassic()}
}
