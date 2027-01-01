import {penaltyCupProgressRow} from './penalty-cup-progress.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {playClassicPenalties} from './pulse-penalty.mjs'
import {safeBest} from './pulse-pair-core.mjs'
import {zones,penaltyModes,penaltyDifficulties,dayKey,seedForDay,makePenaltyCup,currentPenalty,penaltyMeter,resolveShot,resolveSave,penaltyResult,penaltyCupKey} from './penalty-cup-core.mjs'
const venueNames=['Estadio del Barrio','Puerto Costero','Arena Neón']
const media='arcade/media/penalty-cup-'
const stadium=n=>new URL('./media/penalty-cup-stadium-'+n+'.webp',import.meta.url).href
const directionKeys={'q':0,'w':1,'e':2,'a':3,'s':4,'d':5,'1':0,'2':1,'3':2,'4':3,'5':4,'6':5}
const rnd=()=>crypto.getRandomValues(new Uint32Array(1))[0]
export function playPenaltyCup(root,ctx){
 const opts={signal:ctx.signal},reduced=ctx.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
 let bestSaved=0,recorded=false,trainingPower=.5,matchId='',game=null,mode='copa',difficulty='tranquilo',phase='intro',owner='',day='',roundAt=0,frame=0,selected=null,oldRound=null,result=null,classicStop=null,classicAbort=null,dead=false
 const app=()=>root.querySelector('.pc-game'),q=s=>root.querySelector(s),clock=()=>ctx.now()
 const profile=()=>ctx.profileScope?.()||'guest'
 const stopFrame=()=>{cancelAnimationFrame(frame);frame=0}
 function closeClassic(){classicAbort?.abort();classicStop?.();classicStop=classicAbort=null}
 function setPhase(p){phase=p;app().dataset.penaltyPhase=p}
 function lobby(){
  closeClassic();stopFrame();game=null;phase='intro'
  root.innerHTML=`<div class="pc-game p-scroll" data-penalty-phase="intro" data-reduced="${reduced}"><div class="pc-lobby">
   <div class="pc-cover" style="--stadium:url('${stadium(0)}')">
    <img src="${media}keeper-1.webp" alt="Arquero con camiseta verde">
    <div><small>CLUB LA PICHANGA</small><h1>PENALES<br><em>DE BARRIO</em></h1><p>⚽ Tiros y atajadas</p></div>
   </div>
   <div class="pc-menu"><p>¡Patea y luego ponte los guantes! Gana por goles.</p>
   <div class="pc-choice" role="group" aria-label="Modalidades">${Object.entries(penaltyModes).map(([k,v])=>`<button data-mode="${k}" aria-pressed="${mode===k}">${v.name}</button>`).join('')}</div>
   <div class="pc-choice pc-level" role="group" aria-label="Dificultad">${Object.entries(penaltyDifficulties).map(([k,v])=>`<button data-difficulty="${k}" aria-pressed="${difficulty===k}">${v.name}</button>`).join('')}</div>
   <button class="pc-primary" data-action="play">¡Jugar copa!</button>
   <div class="pc-links"><button data-action="help">Cómo jugar</button><button data-action="classic">Tanda clásica</button></div>
   <small class="pc-record"></small></div></div></div>`
  refreshMenu()
 }
 function refreshMenu(){
  root.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.mode===mode)))
  root.querySelectorAll('[data-difficulty]').forEach(x=>{x.disabled=mode==='diario';x.setAttribute('aria-pressed',String(x.dataset.difficulty===(mode==='diario'?'normal':difficulty)))})
  q('[data-action="play"]').textContent=mode==='escuela'?'Practicar · sin reloj':mode==='diario'?'Jugar desafío de hoy':'¡Jugar copa! · 5 rondas'
  const k=penaltyCupKey(mode,mode==='diario'?'normal':difficulty,profile(),dayKey())
  q('.pc-record').textContent=mode==='escuela'?'Aprende sin presión. No suma récord.':'Récord · '+safeBest(storage.get(k,0)).toLocaleString('es-CL')+' pts'
 }
 function help(){
  setPhase('help')
  q('.pc-lobby').innerHTML=`<section class="pc-help"><h2>⚽ Patea y ataja</h2><p><b>1. Tiro:</b> Elige un lugar del arco. Evita al arquero rojo. ¡La estrella vale 40 puntos! Patea cuando el medidor esté en la zona verde para 60 puntos extra.</p><p><b>2. Atajada:</b> pulsa Preparar. Mira la flecha y toca esa zona antes que llegue la pelota. En Escuela puedes tomarte todo el tiempo.</p><p><b>3. Resultado:</b> cada dupla cuenta un tiro por equipo. Gana si haces más goles que tu rival.</p><p>En PC: QWE / ASD o 1–6 para apuntar, espacio para patear.</p><button data-action="menu" class="pc-primary">Entendido</button></section>`
 }
 function start(){
  recorded=false;bestSaved=0;Audio.unlock();
  for(const kind of ['keeper','striker'])for(let i=0;i<3;i++){const img=new Image();img.src=media+kind+'-'+i+'.webp'}
  day=dayKey();owner=profile();matchId='penales:'+([rnd(),rnd(),rnd()].map(n=>n.toString(36)).join('-'))
  game=makePenaltyCup(mode,difficulty,mode==='diario'?seedForDay(day):rnd())
  roleView('shoot')
 }
 const zoneButtons=()=>zones.map(z=>`<button class="pc-zone" data-zone="${z.id}" aria-label="${z.label}" aria-pressed="false"><i aria-hidden="true">${z.short}</i><span></span></button>`).join('')
 function roleView(role){
  stopFrame();selected=null;result=null;trainingPower=.5
  oldRound=currentPenalty(game);roundAt=clock()
  root.innerHTML=`<div class="pc-game" data-gesture="penalty-cup" data-penalty-phase="${role}" data-reduced="${reduced}" style="--stadium:url('${stadium(oldRound.venue)}')">
  <div class="pc-match">
   <div class="pc-score"><button data-action="menu" aria-label="Volver a modos">✕</button><b>Tú <strong>${game.goals}</strong> : <strong>${game.opponent}</strong> Rival</b><span>${game.index+1}/${game.rounds.length}</span></div>
   <div class="pc-stage">
    <div class="pc-stage-head"><b>${role==='shoot'?'⚽ TU TIRO':'🧤 TU ATAJADA'}</b><small>${venueNames[oldRound.venue]}</small></div>
    <img class="pc-striker ${role==='save'?'rival':''}" src="${media}striker-0.webp" alt="" aria-hidden="true"><div class="pc-goal" aria-label="Seis zonas del arco">${zoneButtons()}<img class="pc-keeper" src="${media}keeper-1.webp" alt="" aria-hidden="true"><div class="pc-ball" aria-hidden="true">⚽</div></div>
   </div>
   <div class="pc-controls">
    <p class="pc-instruction" role="status">${role==='shoot'?'Elige una zona del arco.':'Prepárate para leer la dirección.'}</p>
    <div class="pc-meter" role="meter" aria-label="${role==='shoot'?'Potencia del tiro':'Tiempo restante'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><u></u></div>
    ${role==='shoot'&&game.mode==='escuela'?'<label class="pc-training-power">Ajusta la potencia <input type="range" min="0" max="100" value="50" aria-label="Potencia de práctica"></label>':''}
    <button class="pc-primary" data-action="${role==='shoot'?'shoot':'ready'}" ${role==='shoot'?'disabled':''}>${role==='shoot'?'Patear · espacio':'Preparar atajada'}</button>
    <div class="pc-tally"><span>${game.score.toLocaleString('es-CL')} pts</span><span>🧤 ${game.saves} atajadas</span><span>✓ ${game.perfect} perfectos</span></div>
   </div>
  </div><div class="pc-result" hidden></div></div>`
  phase=role
  if(role==='shoot'){
   const guard=q('[data-zone="'+oldRound.guarded+'"]'),bonus=q('[data-zone="'+oldRound.target+'"]')
   guard.classList.add('guarded');guard.querySelector('span').textContent='GUANTES';guard.setAttribute('aria-label',zones[oldRound.guarded].label+' · arquero')
   bonus.classList.add('bonus');bonus.querySelector('span').textContent='★ +40';bonus.setAttribute('aria-label',zones[oldRound.target].label+' · estrella')
   q('.pc-keeper').style.setProperty('--keeper-x',(oldRound.guarded%3-1)*32+'%')
   tick()
  }else{
   root.querySelectorAll('[data-zone]').forEach(b=>b.disabled=true)
   q('.pc-meter').hidden=true
  }
 }
 function select(z){
  if(ctx.paused()||!Number.isInteger(z)||!zones[z])return
  if(phase==='shoot'){
   selected=z;root.querySelectorAll('[data-zone]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.zone===selected)))
   q('[data-action="shoot"]').disabled=false
   q('.pc-instruction').textContent=zones[z].label+' · Patea en verde.'
   q('.pc-goal').style.setProperty('--aim-x',(z%3-1)*32+'%')
   q('.pc-goal').style.setProperty('--aim-y',z<3?'25%':'75%')
  }else if(phase==='defending'){
   const elapsed=clock()-roundAt,dd=penaltyDifficulties[game.difficulty]
   if(game.mode!=='escuela'&&elapsed<dd.reveal)return
   animateOutcome(resolveSave(game,z,Math.max(0,elapsed)),z)
  }
 }
 function shoot(){
  if(phase!=='shoot'||selected===null||ctx.paused())return
  const power=game.mode==='escuela'?trainingPower:penaltyMeter(game,clock()-roundAt).position
  animateOutcome(resolveShot(game,selected,power),selected)
 }
 function ready(){
  if(phase!=='save'||ctx.paused())return
  Audio.unlock();Audio.sfx('football-whistle');setPhase('defending');roundAt=clock()
  q('[data-action="ready"]').disabled=true
  q('[data-action="ready"]').textContent='¡Lee el disparo!'
  q('.pc-instruction').textContent=game.difficulty==='experto'&&oldRound.feint?'¡Finta! Espera la dirección…':'Mira la pista…'
  q('.pc-meter').hidden=game.mode==='escuela';q('.pc-striker').classList.add('ready')
  tick()
 }
 function tick(){
  if(dead||!game||!['shoot','defending'].includes(phase))return
  if(!ctx.paused()){
   if(phase==='shoot'){
    const m=penaltyMeter(game,clock()-roundAt),meter=q('.pc-meter')
    meter.style.setProperty('--meter-pos',(game.mode==='escuela'?trainingPower:m.position)*100+'%')
    meter.style.setProperty('--sweet-left',(m.center-m.radius)*100+'%');meter.style.setProperty('--sweet-width',m.radius*200+'%')
    meter.setAttribute('aria-valuenow',Math.round((game.mode==='escuela'?trainingPower:m.position)*100))
   }else{
    const d=penaltyDifficulties[game.difficulty],elapsed=clock()-roundAt,training=game.mode==='escuela'
    if(training||elapsed>=d.reveal){
     const b=q('[data-zone="'+oldRound.striker+'"]')
     if(!b.classList.contains('cue')){
      b.classList.add('cue');b.querySelector('span').textContent='¡ATAJA AQUÍ!'
      q('.pc-instruction').textContent='¡'+zones[oldRound.striker].label+'!'
      root.querySelectorAll('[data-zone]').forEach(x=>x.disabled=false)
     }
    }
    const remaining=Math.max(0,1-elapsed/d.reaction)
    q('.pc-meter').style.setProperty('--meter-pos',remaining*100+'%')
    q('.pc-meter').setAttribute('aria-valuenow',Math.round(remaining*100))
    if(!training&&elapsed>d.reaction){animateOutcome(resolveSave(game,null,elapsed),oldRound.striker);return}
   }
  }
  frame=requestAnimationFrame(tick)
 }
 function animateOutcome(next,z){
  if(next===game||dead)return
  stopFrame();game=next;result=game.history.at(-1);if(game.finished)saveFinished();setPhase('replay')
  const outcomeZone=result.role==='save'?oldRound.striker:z,goal=q('.pc-goal'),keeper=q('.pc-keeper'),ball=q('.pc-ball')
  const k=result.role==='save'?(z??4):oldRound.guarded
  keeper.src=media+'keeper-'+(k%3)+'.webp'
  keeper.style.setProperty('--keeper-x',(k%3-1)*32+'%')
  keeper.classList.add('dive');const kicker=q('.pc-striker');kicker.src=media+'striker-1.webp';kicker.classList.add('kick')
  goal.classList.add('replay');goal.classList.toggle('goal-celebration',result.role==='shoot'?result.goal:result.saved)
  ball.style.setProperty('--ball-x',((outcomeZone%3)-1)*32+'%')
  ball.style.setProperty('--ball-y',outcomeZone<3?'22%':'70%')
  ball.classList.add('fly')
  root.querySelectorAll('[data-zone]').forEach(b=>b.disabled=true)
  q('.pc-instruction').textContent=result.label
  q('.pc-score b').innerHTML='Tú <strong>'+game.goals+'</strong> : <strong>'+game.opponent+'</strong> Rival'
  q('.pc-meter').hidden=true
  q('.pc-primary').disabled=true
  Audio.unlock();Audio.sfx('football-shoot')
  const at=clock()
  function finishReplay(){
   if(dead||phase!=='replay')return
   if(ctx.paused()||clock()-at<(reduced?160:820)){frame=requestAnimationFrame(finishReplay);return}
   Audio.sfx(result.role==='save'?(result.saved?'football-save':'football-goal'):(result.goal?'football-goal':'football-save'))
   showOutcome()
  }
  frame=requestAnimationFrame(finishReplay)
 }
 function showOutcome(){
  setPhase('outcome')
  const box=q('.pc-result');box.hidden=false
  const positive=result.role==='shoot'?result.goal:result.saved
  if(positive&&!reduced)q('.pc-stage').classList.add('cheer')
  if(result.role==='shoot'&&result.goal||result.role==='save'&&!result.saved)q('.pc-striker').src=media+'striker-2.webp'
  box.innerHTML=`<section class="${positive?'good':'miss'}"><small>${positive?'¡BIEN HECHO!':'SIGUE INTENTANDO'}</small><h2>${result.label}</h2><strong>+${result.points} pts</strong><p>${result.tip}</p><button class="pc-primary" data-action="next">${game.finished?'Ver resultado':game.role==='save'?'Ahora, ataja':'Siguiente tiro'}</button></section>`
  box.querySelector('button').focus({preventScroll:true})
 }
 function saveFinished(){
  if(recorded||!game?.finished||game.mode==='escuela'||profile()!==owner)return
  recorded=true
  const r=penaltyResult(game),key=penaltyCupKey(game.mode,game.difficulty,owner,day)
  if(!r.complete)return
  bestSaved=Math.max(safeBest(storage.get(key,0)),r.score);storage.set(key,bestSaved)
  const row=penaltyCupProgressRow(game,matchId,Date.now(),day);if(row)try{ctx.recordResult?.(row)}catch{}
 }
 function end(){
  const r=penaltyResult(game);if(!r.complete)return
  saveFinished();setPhase('result');const best=bestSaved
  if(r.win)Audio.sfx('win')
  const box=q('.pc-result')
  box.hidden=false;box.innerHTML=`<section class="good"><small>${penaltyModes[mode].name}</small><h2>${mode==='escuela'?'¡Práctica terminada!':r.win?'🏆 ¡Campeón!':r.tie?'¡Empate!':'¡Gran esfuerzo!'}</h2><span class="pc-stars">${'★'.repeat(r.stars)}${'☆'.repeat(3-r.stars)}</span><strong>${r.goals} : ${r.opponent} · ${r.score} pts</strong><p>${r.saves}/${game.rounds.length} atajadas · ${r.perfect} tiros perfectos</p><p>${mode==='escuela'?'Sin récord: puedes repetir para practicar.':'Récord '+best.toLocaleString('es-CL')+' pts'}</p><button class="pc-primary" data-action="play">Revancha</button><button data-action="menu">Cambiar modo</button></section>`
  box.querySelector('button').focus({preventScroll:true})
 }
 function classic(){
  stopFrame();phase='classic';classicAbort=new AbortController()
  classicStop=playClassicPenalties(root,{...ctx,signal:classicAbort.signal},lobby)
 }
 root.addEventListener('input',e=>{if(phase==='shoot'&&game?.mode==='escuela'&&e.target.matches('.pc-training-power input'))trainingPower=Number(e.target.value)/100},opts)
 root.addEventListener('click',e=>{
  if(dead||phase==='classic'||ctx.paused())return
  const b=e.target.closest('button');if(!b||b.disabled)return
  if(b.dataset.mode&&phase==='intro'){mode=b.dataset.mode;refreshMenu();return}
  if(b.dataset.difficulty&&phase==='intro'){difficulty=b.dataset.difficulty;refreshMenu();return}
  if(b.dataset.zone!==undefined){select(Number(b.dataset.zone));return}
  switch(b.dataset.action){case 'menu':lobby();break;case 'classic':classic();break;case 'help':help();break;case 'play':if(['intro','result'].includes(phase))start();break;case 'shoot':shoot();break;case 'ready':ready();break;case 'next':if(phase==='outcome'){if(game.finished)end();else roleView(game.role)}break}
 },opts)
 window.addEventListener('keydown',e=>{
  if(!['shoot','defending'].includes(phase)||ctx.paused()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,[contenteditable],select'))return
  const id=directionKeys[e.key.toLowerCase()]
  if(id!==undefined){e.preventDefault();select(id)}
  else if(phase==='shoot'&&e.code==='Space'&&!e.target.closest?.('[data-action=menu]')){e.preventDefault();shoot()}
 },opts)
 window.addEventListener('gamequiz:profile-changed',()=>{if(game&&owner!==profile())lobby();else if(phase==='intro')refreshMenu()},opts)
 lobby();return()=>{dead=true;stopFrame();closeClassic()}
}
