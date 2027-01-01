import {training,demoCurrent,demoAction,demos} from './franco-training.mjs'
import {francoProgressRow} from './franco-progress.mjs'
import {challenge,upcoming,partyCount,venues,locker,looks,echoIndex,isParty,isMemory,activeSlot,carnivalVenues,localDateKey,dailySeed,carnivalJournal,recordCarnival,medalDays} from './franco-party.mjs'
import {createPartyView,shirtIcon,wardrobeHTML,ribbons} from './franco-party-view.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {makeDance,advanceDance,doStep,refuel,steps,instruction,lesson,modes,summary,makeKey,scenes} from './franco-core.mjs'
import {danceStudio} from './franco-art.mjs'
import {danceMusic} from './franco-music.mjs'

const hero='arcade/media/franco-baile.webp'
const icon=d=>`<svg viewBox="0 0 40 40" aria-hidden="true" style="transform:rotate(${steps[d].angle}deg)"><path fill="currentColor" d="M6 14h12V7q0-4 4-2l14 12q4 3 0 6L22 35q-4 2-4-2v-7H6q-3 0-3-3v-6q0-3 3-3Z"/></svg>`
const style=i=>`--pop:${steps[i].color};--fg:${steps[i].ink}`
const careIcon={
 water:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M16 6h8v5l5 4v19q0 3-4 3H15q-4 0-4-3V15l5-4z" fill="#9cfaff" stroke="#114572" stroke-width="1.5"/><rect x="14" y="2" width="12" height="6" rx="2" fill="#1abff4"/><rect x="11" y="17" width="18" height="13" rx="2" fill="#1977d3"/><path d="M20 18q-8 9 0 10 8-1 0-10" fill="white"/><path stroke="white" stroke-width="2" d="M15 14v3m0 13v4"/></svg>',
 energy:'<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#ffca32" stroke="#8e4c25" stroke-width="1.6" d="M29 8l-1-5 4-1 1 6c10 16-8 34-29 24l-2-4q25-1 27-20Z"/><path d="M6 29q25 1 26-18" fill="none" stroke="#fff5a0" stroke-width="3"/><path d="M27 5h6M3 27l2 5" stroke="#614026" stroke-width="3"/></svg>'
}
const groupIcon='<svg aria-hidden="true" viewBox="0 0 30 24" fill="currentColor"><circle cx="15" cy="6" r="5"/><circle cx="5" cy="9" r="3.4"/><circle cx="25" cy="9" r="3.4"/><path d="M7 22v-2a8 8 0 0116 0v2zM0 21v-3q0-6 8-5-3 3-3 8zm30 0v-3q0-6-8-5 3 3 3 8z"/></svg>'
const scoreText=n=>n.toLocaleString('es-CL')
const supply=(kind,title,key)=>`<button type="button" class="fz-supply ${kind}" data-use="${kind}" aria-label="${title}">
 ${careIcon[kind]}<span><b>${title}<kbd>${key}</kbd></b><i><u></u></i></span><strong></strong></button>`
export function playFranco(root,ctx){
 const opts={signal:ctx.signal},music=danceMusic(),reduce=ctx.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
 const q=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s))
 const set=(el,value)=>{const t=String(value);if(el.textContent!==t)el.textContent=t}
 const owner=()=>ctx.profileScope?.()||'local'
 const best=(mode,keyOwner=owner())=>Math.max(0,Math.min(999999,Number(storage.get(makeKey(keyOwner,mode),0))||0))
 let day='',roundId='',academy=null,game=null,paused=false,dead=false,frame=0,drag=null,last=0,lastPaint=0,stage,hud,who,mode='fiesta',notes=[],party,outfit,cheered=-1e5,cue=''
 const journalKey=(profile=owner())=>makeKey(profile,'carnaval-diario')
 const journal=(profile=owner())=>carnivalJournal(storage.get(journalKey(profile),{}))
 const dayBest=(profile=owner(),key=localDateKey())=>journal(profile)[key]?.points||0
 const kitKey=(profile=owner())=>makeKey(profile,'vestuario')
 const wardrobe=(profile=owner())=>locker(storage.get(kitKey(profile),{}))
 root.innerHTML='<div class="fz" data-gesture="zumba"></div>'
 const app=q('.fz')
 function phase(name){app.dataset.zumbaPhase=name}
 function clear(){cancelAnimationFrame(frame);music.stop();drag=null;paused=false}
 function lobby(){
  clear();game=null;party=null;outfit=null;academy=null;phase('intro')
  app.innerHTML=`<div class="fz-lobby">
   <div class="fz-cover"><img alt="Franco Alvarado dirigiendo a su clase de baile" src="${hero}">
   <div class="fz-badge"><i></i><span>GIRA DE VERANO</span></div>
   <button class="fz-shirt" data-cmd="outfits" style="--shirt:${looks[wardrobe().chosen].shirt}">${shirtIcon}<span>Vestuario</span></button>
   <h1><em>ZUMBA</em><span>con Franco</span></h1></div>
   <div class="fz-menu">
    <div class="fz-kicker">PROFE FRANCO ALVARADO</div>
    <p>Toca las flechas al ritmo. ¡Que bailen los seis!</p>
    <div class="fz-options">${['fiesta','carnaval','ensayo','clase','turbo'].map(k=>`<button data-mode="${k}" aria-pressed="${mode===k}">${modes[k].name}</button>`).join('')}</div>
    <button class="fz-primary" data-cmd="play"></button>
    <div class="fz-hints"><button data-cmd="help">Cómo jugar</button><small></small></div>
   </div></div>`
  pick(mode)
 }
 function pick(m){
  mode=m
  app.dataset.chosenMode=m
  set(q('.fz-badge span'),m==='carnaval'?'CARNAVAL DE HOY':'GIRA DE VERANO')
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===m?'true':'false'))
  set(q('.fz-menu p'),({fiesta:'Baila al ritmo y supera los 4 retos.',carnaval:'¡Reto diario! Cuatro pruebas nuevas y cuatro escenarios.',ensayo:'Aprende los pasos sin perder energía por el tiempo.',clase:'Sigue las flechas. ¡Que bailen los seis!',turbo:'70 pasos. ¡Ni un segundo de descanso!'})[m])
  set(q('[data-cmd=play]'),m==='carnaval'?'¡Al carnaval! · 64 s':m==='fiesta'?'¡A la fiesta! · 64 s':m==='ensayo'?'Ensayar paso a paso':m==='turbo'?'Bailar en turbo · 48 s':'¡A bailar! · 48 s')
  set(q('.fz-hints small'),m==='carnaval'?'Hoy: '+scoreText(dayBest())+' pts':m==='ensayo'?'12 pasos · Sin reloj':'Récord '+scoreText(best(mode))+' pts')
 }
 function panel(content,type=''){
  const area=document.createElement('div')
  area.className='fz-screen p-scroll '+type
  area.setAttribute('role','region');area.innerHTML=`<div class="fz-panel">${content}</div>`
  for(const child of app.children)child.inert=true
  app.appendChild(area)
  area.querySelector('button')?.focus({preventScroll:true})
 }
 function outfits(){
  const info=wardrobe()
  phase('wardrobe');panel(wardrobeHTML(info),'fz-closet')
  const model=danceStudio(q('.fz-fitting canvas'))
  outfit=i=>{
   if(!looks[i]||looks[i].goal>info.best)return
   if(i!==info.chosen){info.chosen=i;storage.set(kitKey(),info)}
   for(const b of all('[data-look]'))b.setAttribute('aria-pressed',String(+b.dataset.look===i))
   model.preview(i)
  }
  outfit(info.chosen)
 }
 function help(){
  phase('help')
  panel(`<h2>Cómo jugar</h2>
   <p><b>1. Marca los pasos.</b> Toca la flecha del mismo color cuando llegue al círculo. También puedes deslizar sobre la pista.</p>
   <p><b>2. Cuida al profe.</b> Toca Agua si tiene sed y Plátano para recuperar energía. Si una barra se vacía, tienes 5 segundos para llenarla.</p>
   <p><b>3. Enciende la clase.</b> Cada acierto suma un alumno hasta llegar a seis. Completa el 60 % de los pasos para ganar.</p>
   ${mode==='carnaval'?'<p><b>Retos de Carnaval</b><br>Persigue las luces de colores. Toca solo si el semáforo está verde. En Espejo, haz el paso contrario (←↔→, ↑↔↓). En el final, sigue cada flecha iluminada. Todos tienen la misma rutina del día.</p>':''}
   ${mode==='fiesta'?' <p><b>Retos de Fiesta</b><br>Atrapa 5 premios. En Estatua, suelta las flechas. Recuerda 3 pasos y repítelos. Al final, alterna 10 palmas. Al ganar un reto, la clase te puede rescatar una vez.</p>':''}
   <p class="fz-pc">Usa las flechas, A para agua, P para plátano y espacio para pausar.</p>
   ${mode==='carnaval'?'<button class="fz-primary" data-cmd="academy">Practicar los 4 retos</button><button class="fz-alt" data-cmd="lesson">Aprender los pasos</button>':'<button class="fz-primary" data-cmd="lesson">Probar el ensayo</button>'}<button class="fz-alt" data-cmd="menu">Volver</button>`)
 }
 function startAcademy(){
  clear();game=null;mode='carnaval';academy=training()
  q('.fz-screen')?.remove()
  phase('help');panel('<div class="fz-academy-body"></div>','fz-academy')
  paintAcademy()
 }
 function paintAcademy(){
  const body=q('.fz-academy-body'),current=demoCurrent(academy),active=document.activeElement?.dataset?.demoDir,hadFocus=body.contains(document.activeElement)
  if(!current){
   body.innerHTML='<div class="fz-medal">★ ★ ★</div><h2>¡Ya puedes ir al Carnaval!</h2><p>Aprendiste las cuatro pruebas, sin reloj ni perder energía.</p><button class="fz-primary" data-cmd="play">¡Vamos a bailar!</button><button class="fz-alt" data-cmd="menu">Volver</button>'
   body.querySelector('[data-cmd=play]').focus({preventScroll:true});return
  }
  const {lesson,move}=current,traffic=lesson.kind==='traffic',green=move.green!==false
  body.innerHTML='<div class="fz-academy-progress">Taller de Carnaval · '+(academy.lesson+1)+' / '+demos.length+'</div><h2 tabindex="-1">'+lesson.name+'</h2><p>'+lesson.hint+'</p><div class="fz-demo-card '+(traffic?(green?'green':'red'):'')+'" style="'+style(move.shown)+'"><strong>'+(traffic?(green?'VERDE · '+steps[move.shown].label.toUpperCase():'ROJO · ESPERA'):'PASO DEL PROFE · '+steps[move.shown].label.toUpperCase())+'</strong>'+icon(move.shown)+'</div><div class="fz-demo-arrows">'+steps.map((step,i)=>'<button data-demo-dir="'+i+'" style="'+style(i)+'" aria-label="'+step.label+'">'+icon(i)+'</button>').join('')+'</div>'+(traffic?'<button class="fz-alt" data-demo-dir="wait">Esperar</button>':'')+'<p role="status" class="fz-demo-feedback">'+(academy.feedback||'Elige una respuesta')+'</p><button class="fz-alt" data-cmd="menu">Salir del taller</button>'
  const focus=active!==undefined?body.querySelector('[data-demo-dir="'+active+'"]'):null
  if(focus)focus.focus({preventScroll:true});else if(!hadFocus||academy.step===0)body.querySelector('h2').focus({preventScroll:true})
 }
 function practiceAction(value){
  if(!academy||academy.done)return
  const ok=demoAction(academy,value)
  Audio.sfx(ok?'fiesta-tile':'fiesta-miss')
  paintAcademy()
 }
 function start(m){
  clear();academy=null;mode=m;who=owner()
  roundId='zumba:'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))
  music.unlock(mode)
  day=m==='carnaval'?localDateKey():''
  game=makeDance(m,day?dailySeed(day):Math.floor(Math.random()*10000))
  game.look=wardrobe(who).chosen;cheered=-1e5;cue=''
  phase(game.phase)
  app.innerHTML=`<section class="fz-game" aria-label="Clase de Franco Alvarado">
   <div class="fz-stats"><div class="fz-score"><b>0</b><small>pts</small></div>
    <div class="fz-group" title="Alumnos bailando">${groupIcon}<b></b></div>
    <div class="fz-time"></div><button aria-label="Pausar clase" data-cmd="pause"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="5" height="16" rx="2"/><rect x="14" y="4" width="5" height="16" rx="2"/></svg></button></div>
   <div class="fz-floor"><canvas aria-label="Franco y su clase de seis alumnos. Desliza o usa los botones de dirección."></canvas>
    <div class="fz-combo"></div><div class="fz-count"></div></div>
   <div class="fz-call" role="status"></div>
   <div class="fz-beats" aria-hidden="true"><div class="fz-rail"></div><div class="fz-ring"></div></div>
   <div class="fz-arrows">${steps.map((s,i)=>`<button type="button" data-dir="${i}" style="${style(i)}" aria-label="${s.label}">${icon(i)}<span>${i===0?'Izq.':i===3?'Der.':s.label}</span></button>`).join('')}</div>
   <div class="fz-fuel">${supply('water','Agua','A')}${supply('energy','Plátano','P')}</div>
   </section>`
  hud={score:q('.fz-score b'),group:q('.fz-group b'),time:q('.fz-time'),combo:q('.fz-combo'),count:q('.fz-count'),call:q('.fz-call'),track:q('.fz-beats'),ring:q('.fz-ring'),arrows:all('[data-dir]')}
  for(const kind of ['energy','water']){
   const b=q('[data-use='+kind+']')
   hud[kind]={b,bar:b.querySelector('u'),n:b.querySelector('strong')}
  }
  stage=danceStudio(q('canvas'))
  notes=game.notes.map(({dir})=>{
   const el=document.createElement('div')
   el.className='fz-note';el.style.cssText=style(dir);el.hidden=true;el.innerHTML=icon(dir)
   hud.track.appendChild(el);return el
  })
  party=isParty(game.mode)?createPartyView(app,game,icon,style,careIcon):null
  last=ctx.now();lastPaint=last;paint(0);frame=requestAnimationFrame(tick)
 }
 function paint(ms){
  const g=game,practice=g.mode==='ensayo',time=g.time
  const current=g.notes[g.i],waiting=lesson(g),empty=!practice&&(!g.water||!g.energy)
  const bonus=challenge(g),glow=party?.paint(g,reduce)||[]
  if(cheered!==g.celebrateAt){
   cheered=g.celebrateAt
   if(g.time-cheered<400)music.cheer()
  }
  const available=(g.phase==='dance'||g.time>=-200)&&!bonus&&current&&!waiting&&!empty&&(practice||Math.abs(current.t-time)<=modes[g.mode].window)
  set(hud.score,scoreText(g.points));set(hud.group,g.students+'/6')
  set(hud.time,practice?g.hits+'/12':Math.ceil((g.duration-Math.max(time,0))/1000)+' s')
  hud.combo.classList.toggle('fire',g.combo>=5);set(hud.combo,!bonus&&g.combo>=3?'Racha '+g.combo+(g.boost>1?' ×'+g.boost:''):'')
  const saved=g.rescueAt!==null&&g.time-g.rescueAt<1400
  hud.count.classList.toggle('saved',saved)
  set(hud.count,saved?'¡Rescate!':g.phase==='count'?Math.max(1,Math.ceil(-time/670)):empty?Math.max(1,Math.ceil((5000-g.zero)/1000)):'')
  set(hud.call,instruction(g))
  hud.call.dataset.mood=bonus&&!empty?'bonus':waiting||empty||(!practice&&Math.min(g.energy,g.water)<=28)?'need':time-g.last<540?g.lastType:''
  for(const kind of ['water','energy']){
   const {b,bar,n}=hud[kind],remaining=g[kind+'Until']-time
   const warn=!!(waiting===kind||!practice&&g[kind]<=28)
   b.classList.toggle('warn',warn);const disable=remaining>0||g.phase==='count'
   if(b.disabled!==disable)b.disabled=disable
   set(n,remaining>0&&g.phase!=='count'?Math.ceil(remaining/1000)+'s':Math.ceil(g[kind])+'%')
   bar.style.transform='scaleX('+g[kind]/100+')'
   const label=(kind==='water'?'Agua':'Plátano')+' '+Math.ceil(g[kind])+'%'
   if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label)
  }
  hud.ring.classList.toggle('ready',!!available)
  hud.ring.classList.toggle('perfect',!!(available&&!practice&&Math.abs(current.t-time)<=(g.mode==='turbo'?95:148)))
  hud.ring.style.transform='translate(-50%,-50%) scale('+(reduce?1:1+.06*Math.cos(time/500*Math.PI*2))+')'
  const distance=g.mode==='turbo'||party?3.6:2.65
  for(let j=0;j<notes.length;j++){
   const el=notes[j],n=g.notes[j],left=practice?18+(j-g.i)*29:18+(n.t-time)*distance/100
   const hidden=!!bonus||j<g.i||left>108||!!waiting||empty
   el.classList.toggle('current',j===g.i&&!!available)
   if(el.hidden!==!!hidden)el.hidden=!!hidden
   if(!hidden)el.style.left=Math.max(18,left)+'%'
  }
  hud.arrows.forEach((b,i)=>{
   b.classList.toggle('active',glow.includes(i)||!!(available&&current.dir===i&&time>=-200))
   b.classList.toggle('hit',g.pose===i&&time-g.poseAt<160)
  })
  stage.draw(g,ms,reduce)
 }
 function result(){
  if(app.dataset.zumbaPhase==='done')return
  const g=game,report=summary(g),practice=g.mode==='ensayo',prev=best(mode,who)
  clear();phase('done')
  const row=francoProgressRow(g,roundId,Date.now(),day)
  if(row&&who===owner())try{ctx.recordResult?.(row)}catch{}
  if(!practice&&g.points>prev)storage.set(makeKey(who,mode),g.points)
  const today=day?dayBest(who,day):0
  if(day&&g.reason==='fin')storage.set(journalKey(who),recordCarnival(journal(who),day,g.points,report.stars,partyCount(g)))
  if(report.won||practice)Audio.sfx('win')
  if(report.won)music.cheer()
  let unlocked=''
  if(party&&g.reason==='fin'){
   const info=wardrobe(who),best=partyCount(g)
   if(best>info.best){
    const newLooks=looks.filter(l=>l.goal>info.best&&l.goal<=best)
    unlocked=newLooks.map(l=>l.name).join(' y ')
    storage.set(kitKey(who),{...info,best})
   }
  }
  const rhythmTip=g.early>g.late+2?'Intenta tocar un instante después.':g.late>g.early+2?'Intenta tocar un instante antes.':'¡Vas bien con el ritmo!';
  const placeNames=mode==='carnaval'?carnivalVenues:party?venues:scenes
  const shortNames=mode==='carnaval'?['Jardín','Carnaval','Piscina','Estadio']:placeNames
  const stageReport=g.sceneStats.map((st,i)=>{const count=g.notes.filter(n=>n.scene===i).length;return '<span title="'+placeNames[i]+'"><b>'+st.hits+'/'+count+'</b>'+shortNames[i]+'</span>'}).join('')
  const tip=practice?'Ahora prueba la clase con música y reloj.':g.reason==='sed'?'Toma agua cuando la barra azul esté baja.':g.reason==='cansancio'?'Come plátano antes de quedarte sin energía.':report.won?'¡Seguiste el ritmo hasta el final!':'Llega al 60 % de aciertos para ganar.'
  panel(`<div class="fz-medal">${practice?'✓':'★'.repeat(report.stars)+'☆'.repeat(3-report.stars)}</div>
   <h2>${report.title}</h2><strong class="fz-total">${scoreText(g.points)} pts</strong>
   ${party?ribbons(g.events):''}
   ${!practice?'<div class="fz-stage-report">'+stageReport+'</div>':''}
   <p>${g.hits}/${g.notes.length} pasos · ${report.precision}% de acierto<br>${g.perfect} perfectos · Racha de ${g.maxCombo}<br>Agua ×${g.waterCount} · Plátano ×${g.energyCount}</p>
   <p>${!practice&&g.points>prev?'<b>¡Nuevo récord!</b> ':''}${unlocked?'¡Ganaste '+unlocked+'! Mira Vestuario.':tip} ${!practice&&g.reason==='fin'&&!unlocked?rhythmTip:''}</p>
   ${day&&g.reason==='fin'?'<p class="fz-today">'+(g.points>today?'¡Récord del día!':'Mejor del día: '+scoreText(today)+' pts')+' · '+medalDays(journal(who))+(medalDays(journal(who))===1?' día':' días')+' con medalla</p>':''}
   <button class="fz-primary" data-cmd="${practice?'class':'play'}">${practice?'Empezar clase':mode==='carnaval'?'Repetir reto de hoy':party?'Otra fiesta':'Otra clase'}</button>
   <div class="fz-result-tools"><button class="fz-alt" data-cmd="menu">Cambiar de modo</button>${unlocked?'<button class="fz-alt" data-cmd="try">Probar traje</button>':''}</div>`,'fz-result')
 }
 function hold(){
  if(!game||game.phase==='done'||paused)return
  paused=true;drag=null;cancelAnimationFrame(frame);music.stop();phase('paused')
  panel(`<h2>Clase en pausa</h2><p>${modes[game.mode].name} · ${(mode==='carnaval'?carnivalVenues:party?venues:scenes)[game.scene]}<br>${game.hits} pasos · ${game.points} pts</p>
   <button class="fz-primary" data-cmd="resume">Seguir bailando</button>
   <button class="fz-alt" data-cmd="play">Reiniciar</button>
   <button class="fz-alt" data-cmd="menu">Salir de la clase</button>`)
 }
 function resume(){
  if(!paused)return
  paused=false;phase(game.phase);q('.fz-screen').remove();q('.fz-game').inert=false
  last=lastPaint=ctx.now();music.unlock(mode);frame=requestAnimationFrame(tick)
 }
 function outside(){return dead||document.hidden||ctx.paused()||!!document.querySelector('dialog[open]')}
 function run(){
  if(!game||paused||game.phase==='done'||outside())return false
  const now=ctx.now(),dt=Math.max(0,now-last);last=now
  if(dt>1500){hold();return false}
  advanceDance(game,dt)
  if(game.phase==='done'){result();return false}
  if(app.dataset.zumbaPhase!==game.phase)phase(game.phase)
  return true
 }
 function tick(){
  if(dead||paused||!game||game.phase==='done')return
  if(outside()){music.stop();last=ctx.now();frame=requestAnimationFrame(tick);return}
  if(!run())return
  const b=challenge(game)
  music.sync(game.time+(mode==='ensayo'?0:2000),b?.kind!=='freeze')
  if(party){
   const slot=activeSlot(b,game.time)
   const tone=isMemory(b)?'echo'+echoIndex(b,game.time):slot?b.kind+'-'+(slot.start??b.slots.indexOf(slot)):b?.kind||upcoming(game)?.kind+'-soon'
   if(tone!==cue){
    if(tone==='echo3')Audio.sfx('fiesta-go')
    if(['echo0','echo1','echo2'].includes(tone))Audio.sfx('fiesta-tile')
    if(upcoming(game))Audio.sfx('fiesta-hint')
    if(slot&&!slot.hit&&b.kind!=='traffic')Audio.sfx('fiesta-tile')
    cue=tone
   }
  }
  const dt=last-lastPaint
  if(dt>=(reduce?40:14)){paint(dt);lastPaint=last}
  frame=requestAnimationFrame(tick)
 }
 function action(cmd){
  if(!run())return
  const supply=typeof cmd==='string'
  const b=challenge(game)
  const previousMisses=game.misses,previousBroken=b?.broken
  const ok=supply?refuel(game,cmd):doStep(game,cmd)
  if(ok){
   if(!reduce)stage.burst(supply?(cmd==='water'?'#42eaff':'#ffe756'):steps[cmd].color)
   if(supply)Audio.sfx(cmd==='energy'?'bite':'tap')
   else if(b)Audio.sfx(b.kind==='clap'?'fiesta-tile':'fiesta-hit')
   else if(game.lastType==='perfect')Audio.sfx('fiesta-tile')
   else if(!Audio.enabled||music.unavailable)Audio.sfx('tap')
   else if(Audio.haptics)try{navigator.vibrate?.(7)}catch{}
  }else if(game.misses>previousMisses||b?.broken&&!previousBroken)Audio.sfx('fiesta-miss')
  paint(0)
  if(game.phase==='done')result()
 }
 function press(b){action(b.hasAttribute('data-dir')?+b.dataset.dir:b.dataset.use)}
 app.addEventListener('pointerdown',e=>{
  if(e.button!==0||(!e.isPrimary&&e.pointerType!=='touch')||outside())return
  const b=e.target.closest('[data-dir],[data-use]')
  if(b&&!b.disabled){e.preventDefault();press(b);return}
  if(e.target.tagName==='CANVAS'&&!paused&&game&&game.phase!=='done'){
   drag={x:e.clientX,y:e.clientY,id:e.pointerId}
   try{app.setPointerCapture(e.pointerId)}catch{}
  }
 },opts)
 app.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y;drag=null
  if(Math.max(Math.abs(x),Math.abs(y))>=18)action(Math.abs(x)>Math.abs(y)?(x>0?3:0):y>0?2:1)
 },opts)
 app.addEventListener('pointercancel',()=>{drag=null},opts)
 app.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled||outside())return
  if(b.hasAttribute('data-demo-dir')){practiceAction(b.dataset.demoDir==='wait'?'wait':+b.dataset.demoDir);return}
  if(b.hasAttribute('data-look')){outfit?.(+b.dataset.look);return}
  if(b.dataset.mode){pick(b.dataset.mode);return}
  if(b.hasAttribute('data-use')||b.hasAttribute('data-dir')){if(!e.detail)press(b);return}
  const commands={play:()=>start(mode),lesson:()=>start('ensayo'),class:()=>start('clase'),menu:lobby,try:()=>{lobby();outfits()},outfits,help,academy:startAcademy,pause:hold,resume}
  commands[b.dataset.cmd]?.()
 },opts)
 document.addEventListener('keydown',e=>{
  if(academy&&!academy.done&&!outside()&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey){const dir=steps.findIndex(s=>s.key===e.key);if(dir>=0||e.key===' '&&!e.target.matches?.('button')){e.preventDefault();practiceAction(dir>=0?dir:'wait');return}}
  if(!game||game.phase==='done'||e.repeat||outside()||e.altKey||e.metaKey||e.ctrlKey||e.target.closest?.('input,select,textarea,[contenteditable=true]'))return
  const dir=steps.findIndex(s=>s.key===e.key),key=e.key.toLowerCase()
  if(key===' '&&e.target.matches?.('button')&&e.target.closest('.fz-screen'))return
  if(key===' '||key==='escape'){e.preventDefault();paused?resume():hold();return}
  if(paused)return
  if(dir>=0||key==='a'||key==='p'){e.preventDefault();action(dir>=0?dir:key==='a'?'water':'energy')}
 },opts)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hold()},opts)
 window.addEventListener('gamequiz:profile-changed',()=>{if(who!==owner())lobby()},opts)
 lobby()
 return ()=>{dead=true;clear();music.destroy()}
}
