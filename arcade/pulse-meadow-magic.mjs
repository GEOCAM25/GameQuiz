import {meadowProgressRow} from './meadow-magic-progress.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {safeBest} from './pulse-pair-core.mjs'
import {dayKey,seedForDay} from './penalty-cup-core.mjs'
import {meadowModes,meadowDifficulties,meadowFlowers,pollinators,petalCount,makeMeadow,meadowTask,startMemory,togglePetal,submitPetals,choosePollination,waterFlower,showMeadowHint,expireMeadow,nextMeadow,meadowResult,meadowKey} from './meadow-magic-core.mjs'
const media='arcade/media/meadow-magic-'
const garden=n=>new URL('./media/meadow-magic-garden-'+n+'.webp',import.meta.url).href
const venues=['Prado del sol','Invernadero','Jardín al atardecer']
const titles={petalos:'Cuenta pétalos',polinizacion:'Lleva el polen',riego:'Riega en orden'}
const rng=()=>crypto.getRandomValues(new Uint32Array(1))[0]
function flowerBadge(i){const f=meadowFlowers[i];return `<span class="mg-flower-badge" style="--flower:${f.color};--flower-ink:${f.ink}" aria-hidden="true"><img src="${media}flower-${i}.webp" alt=""><b>${f.symbol}</b></span>`}
function flowerSVG(t,mask){
 const f=meadowFlowers[t.flower],petals=Array.from({length:t.n},(_,i)=>{
  const angle=i*360/t.n,off=!!(mask&(1<<i))
  return `<ellipse cx="100" cy="39" rx="${t.n>12?10:14}" ry="40" fill="${off?'transparent':f.petal}" stroke="${off?'transparent':'#a55e3a'}" stroke-width="1.5" transform="rotate(${angle} 100 100)"/>`
 }).join('')
 return `<svg class="mg-flower-art" viewBox="0 0 200 200" role="img" aria-label="Flor con ${t.n-petalCount(mask)} pétalos restantes">${petals}<circle cx="100" cy="100" r="36" fill="#ffcd50" stroke="#bc772e" stroke-width="3"/><circle cx="87" cy="92" r="4.3" fill="#59352d"/><circle cx="113" cy="92" r="4.3" fill="#59352d"/><path d="M88 108Q100 120 112 108" stroke="#59352d" fill="none" stroke-width="3" stroke-linecap="round"/></svg>`
}
export function playMeadowMagic(root,ctx,playClassic){
 const opts={signal:ctx.signal},reduced=ctx.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches,beeIdle=media+(reduced?'bee-1':'bee-fly')+'.webp'
 let game=null,mode='jardin',difficulty='tranquilo',phase='intro',frame=0,roundAt=0,owner='',day='',matchId='',saved=false,best=0,dead=false,legacyStop=null,shownHint=false,studyStarted=false
 const q=s=>root.querySelector(s),app=()=>q('.mg-game'),profile=()=>ctx.profileScope?.()||'guest',now=()=>ctx.now()
 const stopFrame=()=>{cancelAnimationFrame(frame);frame=0}
 function closeClassic(){legacyStop?.();legacyStop=null}
 function lobby(){
  stopFrame();closeClassic();game=null;phase='intro'
  root.innerHTML=`<div class="mg-game" data-meadow-phase="intro" data-reduced="${reduced}"><div class="mg-lobby">
  <div class="mg-cover" style="--garden:url('${garden(0)}')"><img src="${beeIdle}" alt="Abeja sonriente"><div><small>JARDÍN DE LÍA</small><h1>JARDÍN DE<br><em>MARGARITAS</em></h1><p>Cuenta, descubre y riega.</p></div></div>
  <div class="mg-menu"><p>Tres retos: pétalos, polinizadores y memoria de flores.</p><div class="mg-choice" role="group" aria-label="Modalidades">${Object.entries(meadowModes).map(([k,v])=>`<button data-mode="${k}" aria-pressed="${mode===k}">${v.name}</button>`).join('')}</div><div class="mg-choice" role="group" aria-label="Dificultad">${Object.entries(meadowDifficulties).map(([k,v])=>`<button data-difficulty="${k}" aria-pressed="${difficulty===k}">${v.name}</button>`).join('')}</div><button class="mg-primary" data-action="play">¡Al jardín!</button><div class="mg-links"><button data-action="help">Cómo jugar</button><button data-action="classic">Me quiere… clásico</button></div><small class="mg-best"></small></div></div></div>`
  menuLabels()
 }
 function menuLabels(){
  root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
  root.querySelectorAll('[data-difficulty]').forEach(b=>{b.disabled=mode==='diario';b.setAttribute('aria-pressed',String(b.dataset.difficulty===(mode==='diario'?'normal':difficulty)))})
  q('[data-action=play]').textContent=mode==='escuela'?'Practicar · sin reloj':mode==='diario'?'Jugar reto de hoy':'¡Al jardín! · 6 retos'
  q('.mg-best').textContent=mode==='escuela'?'Tres retos guiados · Sin récord':'Récord '+safeBest(storage.get(meadowKey(mode,mode==='diario'?'normal':difficulty,profile(),dayKey()),0)).toLocaleString('es-CL')+' pts'
 }
 function help(){
  phase='help';app().dataset.meadowPhase='help'
  q('.mg-lobby').innerHTML=`<section class="mg-help"><h2>🌼 Tres misiones</h2><p><b>1. Pétalos:</b> toca los pétalos para recoger la cantidad indicada. Toca otra vez para devolverlos. Si piden un cuarto, divide el total entre cuatro. Si quieren dejar pétalos, resta los que deben quedar al total.</p><p><b>2. Polen:</b> acompaña a la abeja, mariposa o picaflor hasta la flor con el símbolo y nombre indicados.</p><p><b>3. Riego:</b> memoriza el orden de las flores y luego riégalas en el mismo orden. Si te equivocas puedes intentar de nuevo.</p><p>En Escuela no corre el reloj. En modo rápido ganas puntos por aciertos, tiempo y precisión. Me quiere… clásico es un juego de fantasía, no predice sentimientos.</p><p>Teclado: 1–8 y Q W E R T Y U I para pétalos; 1–4 para las flores.</p><button class="mg-primary" data-action="menu">Entendido</button></section>`
 }
 function start(){
  Audio.unlock();saved=false;best=0;owner=profile();day=dayKey();matchId='meadow:'+rng().toString(36)+'-'+rng().toString(36)+'-'+rng().toString(36)
  game=makeMeadow(mode,difficulty,mode==='diario'?seedForDay(day):rng())
  for(const n of ['bee-0','bee-1','bee-2','bee-fly','butterfly','bird','garden-0','garden-1','garden-2','flower-0','flower-1','flower-2','flower-3']){const img=new Image();img.src=media+n+'.webp'}
  render()
 }
 function header(t){return `<header class="mg-score"><button data-action="menu" aria-label="Volver al menú del jardín">✕</button><b>Reto ${game.index+1}/${game.rounds.length}</b><strong>${game.score.toLocaleString('es-CL')} pts</strong></header><div class="mg-title"><b>${titles[t.type]}</b><div class="mg-blooms" aria-label="Retos superados">${game.rounds.map((_,i)=>`<i class="${i<game.history.length?(game.history[i].correct?'bloomed':'missed'):i===game.index?'current':''}">${i<game.history.length?(game.history[i].correct?'✓':'×'):'·'}</i>`).join('')}</div><small>${venues[t.venue]}</small></div>`}
 function render(){
  stopFrame();phase=game.stage;shownHint=false;studyStarted=false;roundAt=now();const t=meadowTask(game)
  if(!t)return finish()
  root.innerHTML=`<div class="mg-game" data-meadow-phase="${phase}" data-challenge="${t.type}" data-petals="${t.n||0}" data-gesture="meadow-magic" data-reduced="${reduced}" style="--garden:url('${garden(t.venue)}')"><div class="mg-match">${header(t)}<div class="mg-work">${t.type==='petalos'?petalHTML(t):t.type==='polinizacion'?pollinationHTML(t):memoryHTML(t)}</div><div class="mg-controls">${t.type==='petalos'?petalControls(t):t.type==='polinizacion'?pollinationControls(t):memoryControls(t)}</div></div><div class="mg-feedback" hidden></div></div>`
  if(t.type==='petalos')updatePetal(t)
  if(t.type==='riego'&&phase==='play')updateWater(t)
  if(phase==='play'&&mode!=='escuela')tick()
 }
 function petalTarget(t){return (t.fraction||t.variant==='leave')&&mode!=='escuela'&&!game.hints?'?':t.target}
 function petalHTML(t){return `<section class="mg-petal-preview"><div class="mg-flower-preview">${flowerSVG(t,game.mask)}</div><b><span class="mg-collected">0</span>/<span class="mg-target">${petalTarget(t)}</span></b><small>Recogidos</small></section><div class="mg-petal-board" role="group" aria-label="Pétalos para recoger" style="--petal:${meadowFlowers[t.flower].petal};--rows:${t.n/4}">${Array.from({length:t.n},(_,i)=>`<button data-petal="${i}" aria-label="Pétalo ${i+1}" aria-keyshortcuts="${i<8?i+1:'QWERTYUI'[i-8]}" aria-pressed="false"><span></span><b>${i+1}</b>${i>=8?`<kbd>${'QWERTYUI'[i-8]}</kbd>`:''}</button>`).join('')}</div>`}
 function petalControls(t){return `<p class="mg-message" role="status">${t.fraction?(mode==='escuela'?'Recoge ¼ de '+t.n+' pétalos: '+t.target+'.':'Recoge ¼ de '+t.n+' pétalos. Divide entre cuatro.'):t.variant==='leave'?(mode==='escuela'?'Deja '+(t.n-t.target)+' de '+t.n+': recoge '+t.target+'.':'Deja '+(t.n-t.target)+' de '+t.n+' pétalos. Recoge los que sobran.'):'Recoge exactamente '+t.target+' pétalos.'}</p>${timer()}<div class="mg-actions"><button data-action="hint">Pista</button><button class="mg-primary" data-action="submit">Listo</button></div>`}
 const timer=()=>mode==='escuela'?'<small class="mg-no-time">Escuela · Sin reloj</small>':'<div class="mg-timer" role="progressbar" aria-label="Tiempo restante" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i></i><span></span></div>'
 function updatePetal(t){
  q('.mg-flower-preview').innerHTML=flowerSVG(t,game.mask);q('.mg-collected').textContent=petalCount(game.mask);q('.mg-target').textContent=petalTarget(t)
  root.querySelectorAll('[data-petal]').forEach(b=>b.setAttribute('aria-pressed',String(!!(game.mask&(1<<Number(b.dataset.petal))))))
 }
 function petal(index){
  if(phase!=='play'||ctx.paused())return
  const g=togglePetal(game,index);if(g===game)return;game=g;updatePetal(meadowTask(game));Audio.sfx('tap')
 }
 function submit(){
  if(phase!=='play'||ctx.paused())return
  const next=submitPetals(game,now()-roundAt)
  apply(next,'Tienes '+petalCount(next.mask)+'; revisa cuántos pide la flor.')
 }
 function pollinationHTML(t){
  const animal=pollinators[t.animal],src=animal.asset==='bee'?(reduced?'bee-1':'bee-fly'):animal.asset
  return `<section class="mg-pollinator"><img src="${media}${src}.webp" alt="${animal.name}"><div><b>${animal.name}</b><small>Lleva el polen a</small>${flowerBadge(t.target)}<strong>${meadowFlowers[t.target].name}</strong></div></section><div class="mg-flower-choices" role="group" aria-label="Flores disponibles">${t.choices.map((i,k)=>`<button data-flower="${i}" aria-label="Flor ${meadowFlowers[i].name}" aria-keyshortcuts="${k+1}"><kbd>${k+1}</kbd>${flowerBadge(i)}<span>${meadowFlowers[i].name}</span></button>`).join('')}</div>`
 }
 function pollinationControls(t){return `<p class="mg-message" role="status">Toca la flor con el símbolo ${meadowFlowers[t.target].symbol} ${meadowFlowers[t.target].name}.</p>${timer()}<div class="mg-actions"><button data-action="hint">Pista</button><small>Elige la flor indicada.</small></div>`}
 function choose(index){
  if(phase!=='play'||ctx.paused())return
  apply(choosePollination(game,index,now()-roundAt),'Esa flor no coincide. Mira el símbolo y el nombre.')
 }
 function memoryHTML(t){
  if(phase==='study')return `<section class="mg-memory-study"><img src="${media}bee-0.webp" alt="Abeja del jardín"><div><h2>Memoriza el riego</h2><div class="mg-sequence">${t.sequence.map((i,k)=>`<div><b>${k+1}</b>${flowerBadge(i)}<small>${meadowFlowers[i].name}</small></div>`).join('')}</div></div></section>`
  return `<section class="mg-memory-progress"><img src="${beeIdle}" alt="" aria-hidden="true"><div><b>Riega en el mismo orden</b><div class="mg-water-progress"></div></div></section><div class="mg-flower-choices" role="group" aria-label="Flores para regar">${meadowFlowers.map((f,i)=>`<button data-water="${i}" aria-label="Regar ${f.name}" aria-keyshortcuts="${i+1}"><kbd>${i+1}</kbd>${flowerBadge(i)}<span>${f.name}</span></button>`).join('')}</div>`
 }
 function memoryControls(t){
  if(phase==='study')return `<p class="mg-message">Mira la secuencia. Cuando estés listo, toca comenzar.</p><button class="mg-primary" data-action="ready">¡Listo, a regar!</button>`
  return `<p class="mg-message" role="status">Recuerda la primera flor.</p>${timer()}<div class="mg-actions"><button data-action="hint">Pista</button><small>Completa las ${t.sequence.length} flores.</small></div>`
 }
 function updateWater(t){q('.mg-water-progress').innerHTML=t.sequence.map((_,i)=>`<i class="${i<game.memory.length?'filled':''}">${i<game.memory.length?'✓':i+1}</i>`).join('')}
 function ready(){
  if(phase!=='study'||ctx.paused())return
  game=startMemory(game);render();updateWater(meadowTask(game))
 }
 function water(index){
  if(phase!=='play'||ctx.paused())return
  const old=game.memory.length,next=waterFlower(game,index,now()-roundAt);if(next===game)return;const btn=q('[data-water="'+index+'"]');if(btn&&next.errors===game.errors&&!reduced){btn.classList.add('mg-watered');btn.addEventListener('animationend',()=>btn.classList.remove('mg-watered'),{once:true})}apply(next,next.memory.length===0?'El orden cambió. Empieza de nuevo.':'¡Bien! Sigue con la próxima flor.')
  if(phase==='play')updateWater(meadowTask(game))
 }
 function hint(){
  if(phase!=='play'||ctx.paused())return
  const next=showMeadowHint(game);if(next===game)return;game=next;const t=meadowTask(game)
  if(t.type==='petalos'){updatePetal(t);q('.mg-message').textContent=(t.fraction?t.n+' ÷ 4 = '+t.target+'. ':t.variant==='leave'?t.n+' − '+(t.n-t.target)+' = '+t.target+'. ':'')+'Recoge '+t.target+' pétalos. Llevas '+petalCount(game.mask)+'.'}
  else if(t.type==='polinizacion')q('.mg-message').textContent='Busca '+meadowFlowers[t.target].symbol+' '+meadowFlowers[t.target].name+'.'
  else q('.mg-message').textContent='Siguiente: '+meadowFlowers[t.sequence[game.memory.length]].name+' '+meadowFlowers[t.sequence[game.memory.length]].symbol
  q('[data-action=hint]').disabled=game.hints>=2;Audio.sfx('tap')
 }
 function apply(next,feedback){
  if(next===game)return
  const old=game;game=next
  if(game.stage==='feedback'){if(game.index===game.rounds.length-1)saveFinished(nextMeadow(game));if(meadowTask(game).type==='polinizacion'&&game.history.at(-1).correct&&!reduced)animatePollinator();else showFeedback();return}
  q('.mg-message').textContent=feedback;Audio.sfx(next.errors>old.errors?'wrong':'correct')
 }
 function tick(){
  if(dead||phase!=='play')return
  if(!ctx.paused()&&mode!=='escuela'){
   const limit=meadowDifficulties[game.difficulty].time,elapsed=now()-roundAt,remaining=Math.max(0,1-elapsed/limit),meter=q('.mg-timer')
   meter.style.setProperty('--remaining',remaining*100+'%');meter.setAttribute('aria-valuenow',Math.round(remaining*100));meter.querySelector('span').textContent=Math.ceil(Math.max(0,limit-elapsed)/1000)+' s'
   if(elapsed>=limit){game=expireMeadow(game,elapsed);showFeedback();return}
  }
  frame=requestAnimationFrame(tick)
 }
 function animatePollinator(){
  stopFrame();phase='flight';app().dataset.meadowPhase='flight'
  const t=meadowTask(game),work=q('.mg-work'),img=q('.mg-pollinator>img'),target=q('[data-flower="'+t.target+'"]')
  const wr=work.getBoundingClientRect(),a=img.getBoundingClientRect(),b=target.getBoundingClientRect()
  const flyer=document.createElement('img');flyer.className='mg-flight';flyer.alt='';flyer.setAttribute('aria-hidden','true');flyer.src=img.src
  flyer.style.setProperty('--start-x',(a.left+a.width/2-wr.left)+'px');flyer.style.setProperty('--start-y',(a.top+a.height/2-wr.top)+'px');flyer.style.setProperty('--end-x',(b.left+b.width/2-a.left-a.width/2)+'px');flyer.style.setProperty('--end-y',(b.top+b.height/2-a.top-a.height/2)+'px')
  img.style.opacity='0';target.classList.add('mg-bloom');work.appendChild(flyer);q('.mg-message').textContent='¡El polen llegó a la flor!';Audio.sfx('tap')
  root.querySelectorAll('[data-flower]').forEach(x=>x.disabled=true);const at=now()
  function fly(){if(dead||phase!=='flight')return;if(ctx.paused()||now()-at<620){frame=requestAnimationFrame(fly);return}showFeedback()}
  frame=requestAnimationFrame(fly)
 }
 function showFeedback(){
  stopFrame();phase='feedback';app().dataset.meadowPhase='feedback'
  const t=meadowTask(game),r=game.history.at(-1),box=q('.mg-feedback')
  if(game.index===game.rounds.length-1)saveFinished(nextMeadow(game))
  const why=t.type==='petalos'?((t.fraction?'¼ = '+t.n+' ÷ 4 = '+t.target+'. ':t.variant==='leave'?t.n+' − '+(t.n-t.target)+' = '+t.target+'. ':'')+`La flor tenía ${t.n} pétalos. Recoger ${t.target} deja ${t.n-t.target}.`):t.type==='polinizacion'?pollinators[t.animal].fact:'El orden era '+t.sequence.map(i=>meadowFlowers[i].name).join(' → ')+'.'
  q('.mg-match').inert=true;box.hidden=false;box.innerHTML=`<section class="${r.correct?'good':'retry'}"><img src="${media}bee-${r.correct?2:0}.webp" alt=""><small>${r.correct?'¡RETO SUPERADO!':'SIGUE APRENDIENDO'}</small><h2>${r.correct?'¡Excelente!':'Se acabó el tiempo'}</h2><strong>+${r.points} pts</strong><p>${why}</p><button class="mg-primary" data-action="next">${game.index===game.rounds.length-1?'Ver resultado':'Siguiente reto'}</button></section>`
  box.querySelector('button').focus({preventScroll:true});Audio.sfx(r.correct?'correct':'wrong')
 }
 function advance(){if(phase!=='feedback'||ctx.paused())return;game=nextMeadow(game);if(game.finished)finish();else render()}
 function saveFinished(g){
  if(saved||mode==='escuela'||!g.finished||profile()!==owner)return
  saved=true;const r=meadowResult(g),key=meadowKey(mode,g.difficulty,owner,day);best=Math.max(safeBest(storage.get(key,0)),r.score);storage.set(key,best)
  const row=meadowProgressRow(g,matchId,Date.now(),day);if(row)try{ctx.recordResult?.(row)}catch{}
 }
 function finish(){
  stopFrame();phase='done';saveFinished(game);const r=meadowResult(game);Audio.sfx('win')
  root.innerHTML=`<div class="mg-game" data-meadow-phase="done" data-reduced="${reduced}" style="--garden:url('${garden(1)}')"><section class="mg-final"><img src="${media}bee-2.webp" alt="Abeja celebrando"><small>${meadowModes[mode].name}</small><h2>¡Jardín completo!</h2><strong>${r.score.toLocaleString('es-CL')} pts</strong><span class="mg-stars">${'★'.repeat(r.stars)}${'☆'.repeat(3-r.stars)}</span><div class="mg-bouquet" aria-label="Flores de los retos completados">${game.history.map((h,i)=>`<span class="${h.correct?'':'wilted'}">${flowerBadge(i%4)}</span>`).join('')}</div><p>${r.hits}/${game.rounds.length} retos · ${r.perfect} sin errores</p><small>${mode==='escuela'?'Práctica sin récord':'Récord '+best.toLocaleString('es-CL')+' pts'}</small><button class="mg-primary" data-action="play">Jugar otra vez</button><button data-action="menu">Cambiar modo</button></section></div>`
 }
 function classic(){
  stopFrame();phase='classic';legacyStop=playClassic(root,ctx)
  const b=document.createElement('button');b.className='mg-classic-back';b.textContent='Volver a modos';b.onclick=lobby;root.appendChild(b)
 }
 root.addEventListener('click',e=>{
  if(dead||phase==='classic'||ctx.paused())return
  const b=e.target.closest('button');if(!b||b.disabled)return
  if(b.dataset.mode&&phase==='intro'){mode=b.dataset.mode;menuLabels();return}
  if(b.dataset.difficulty&&phase==='intro'){difficulty=b.dataset.difficulty;menuLabels();return}
  if(b.dataset.petal!==undefined){petal(+b.dataset.petal);return}
  if(b.dataset.flower!==undefined){choose(+b.dataset.flower);return}
  if(b.dataset.water!==undefined){water(+b.dataset.water);return}
  switch(b.dataset.action){case'menu':lobby();break;case'help':help();break;case'classic':classic();break;case'play':if(['intro','done'].includes(phase))start();break;case'submit':submit();break;case'ready':ready();break;case'hint':hint();break;case'next':advance();break}
 },opts)
 window.addEventListener('keydown',e=>{
  if(!game||phase!=='play'||ctx.paused()||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return
  const t=meadowTask(game)
  if(t.type==='petalos'&&/^[1-9]$/.test(e.key)){e.preventDefault();petal(Number(e.key)-1)}
  else if(t.type==='petalos'&&/^[qwertyui]$/i.test(e.key)){e.preventDefault();petal(8+'qwertyui'.indexOf(e.key.toLowerCase()))}
  else if(t.type==='polinizacion'&&/^[1-4]$/.test(e.key)){e.preventDefault();choose(t.choices[Number(e.key)-1])}
  else if(t.type==='riego'&&/^[1-4]$/.test(e.key)){e.preventDefault();water(Number(e.key)-1)}
 },opts)
 window.addEventListener('gamequiz:profile-changed',()=>{if(game&&owner!==profile())lobby();else if(phase==='intro')menuLabels()},opts)
 lobby();return()=>{dead=true;stopFrame();closeClassic()}
}
