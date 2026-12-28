import {recordTableDuel} from './progress.mjs'
import {curatedDuelBank} from './duel-questions.mjs'
import {esc,icon,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
import {celebrate} from './scene.mjs'
import {advanceDuel,choose,deckFor,duelBanks,duelThemes,freeze,goals,keys,newDuel,questionOf,readyUp,resume} from './duel-engine.mjs'

const sides=['Zorro','Panda']
const now=()=>performance.now()
const opts=(list,value)=>Object.entries(list).map(([id,name])=>`<option value="${id}" ${id===value?'selected':''}>${name}</option>`).join('')
const timing=t=>t===null?'—':(t/1000).toFixed(2).replace('.',',')+' s'
const avatar=i=>`<span class="rival rival-${i}" aria-hidden="true"></span>`
const resultsKey='gq-duel-results'
function results(){
  const rows=storage.get(resultsKey,[])
  return Array.isArray(rows)?rows.filter(r=>Array.isArray(r?.names)&&Array.isArray(r.scores)):[]
}
export function duelProgress(){
  const rows=results()
  if(!rows.length)return ''
  return `<section class="panel duel-log"><div class="section-head"><h2>Duelos en mesa</h2><button data-game="duel">Jugar</button></div>
    ${rows.slice(0,5).map(r=>`<div class="duel-scoreline">
      <span>${esc(r.names[0])}</span><b>${esc(r.scores[0])} – ${esc(r.scores[1])}</b><span>${esc(r.names[1])}</span>
      <small>${esc(duelThemes[r.theme])} · ${new Date(r.date).toLocaleDateString('es-CL')}</small>
    </div>`).join('')}</section>`
}

export function createDuel(root,{loadBank,exit,reduced,onOnline}) {
  let config={names:[...sides],theme:'mix',category:'trivia',goal:5}
  let game=null,bank=[],series=[0,0],frame=0,disposed=false,aligned=false,previousCount=0
  const listen=new AbortController()
  const $=selector=>root.querySelector(selector)
  const on=(el,type,handle)=>el.addEventListener(type,handle,{signal:listen.signal})
  const focusScreen=()=>window.scrollTo({top:0,behavior:'instant'})
  function setup(){
    cancelAnimationFrame(frame)
    game=null
    document.body.classList.remove('in-match','duel-open')
    root.innerHTML=`<div class="duel-config">
      <div class="duel-intro"><img src="arcade/media/duel.webp" alt="Zorro y Panda se enfrentan en un duelo">
       <div><span class="daily">${icon('zap')} 2 jugadores · 1 pantalla</span>
       <h1>Duelo en mesa</h1>
       <p>Respondan a la vez. El primer toque decide el punto. Si fallas, lo gana tu rival.</p></div>
      </div>
      <form class="panel duel-form">
        <div class="setup-title"><h2>Prepara el duelo</h2><button type="button" aria-label="Volver" data-duel="leave">×</button></div>
        <div class="rivals">${sides.map((side,i)=>`<label>${avatar(i)}<span>Jugador ${i+1}</span><input aria-label="Jugador ${i+1}" maxlength="14" name="name${i}" value="${esc(config.names[i])}" autocomplete="off" placeholder="${side}"></label>`).join('')}</div>
        <label class="field">Tipo de reto<select name="theme">${opts(duelThemes,config.theme)}</select></label>
        <label class="field" id="duel-category">Categoría<select name="category">${opts(duelBanks,config.category)}</select></label>
        <p class="duel-hint"></p>
        <fieldset><legend>Puntos para ganar</legend><div>${goals.map(n=>`<label><input type="radio" name="goal" value="${n}" ${n===config.goal?'checked':''}><span>${n}</span></label>`).join('')}</div></fieldset>
        <p role="alert" class="error-text"></p>
        <button class="btn btn-primary full" type="submit">${icon('play')} Preparar partida</button>
        <button class="btn btn-outline full" type="button" data-duel="online">Jugar online con un amigo</button>
      </form>
    </div>`
    const form=$('form'), fields=form.elements
    const refresh=()=>{
      $('#duel-category').hidden=fields.theme.value!=='trivia'
      $('.duel-hint').textContent=({
        mix:'Predominan preguntas fáciles de distintas categorías, con un poco de cálculo básico, series y colores.',
        trivia:'Tienen 15 segundos para elegir la respuesta correcta.',
        numbers:'Sumas y restas de hasta 20, y tablas pequeñas del 1 al 5.',
        sequence:'Series fáciles: contar de uno en uno, de dos en dos o de cinco en cinco.',
        stroop:'Fíjense si se pide la palabra o la tinta.'
      })[fields.theme.value]
    }
    refresh()
    fields.theme.onchange=refresh
    form.onsubmit=async e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(form))
      const names=sides.map((side,i)=>data['name'+i].trim()||side)
      const alert=$('.error-text'),submit=$('[type=submit]')
      if(names[0].toLocaleLowerCase('es')===names[1].toLocaleLowerCase('es')){
        alert.textContent='Elijan nombres distintos.';return
      }
      config={names,theme:data.theme,category:data.theme==='mix'?'trivia':data.category,goal:+data.goal}
      submit.disabled=true;alert.textContent=''
      try{
        bank=[]
        if(config.theme==='trivia'){
          bank=curatedDuelBank(config.category)
          // Specific categories have an optional reserve of existing questions;
          // the default mixed mode needs no requests or large question banks.
          const extra=config.category==='naturaleza'?[]:await loadBank(config.category).catch(()=>[])
          const seen=new Set(bank.map(q=>q.q))
          bank.push(...extra.filter(q=>!seen.has(q.q)).map(q=>({...q,category:config.category})))
        }
        if(disposed||!form.isConnected)return
        series=[0,0]
        start()
      }catch{
        alert.textContent='No se pudo preparar esta partida. Vuelve a intentarlo.'
        submit.disabled=false
      }
    }
    focusScreen()
  }
  function start(){
    cancelAnimationFrame(frame)
    const prev=game?.recaps.map(r=>r.q)||[]
    game=newDuel(config.goal,deckFor(config.theme,bank,Math.floor(Math.random()*2147483647),prev))
    document.body.classList.add('in-match','duel-open')
    focusScreen()
    paint()
  }
  function head(i){
    return `<div class="seat-head">${avatar(i)}<strong>${esc(config.names[i])}</strong>
     <span class="dots" aria-hidden="true">${Array.from({length:game.goal},(_,j)=>`<i class="${j<game.scores[i]?'lit':''}"></i>`).join('')}</span>
     <b aria-label="${game.scores[i]} de ${game.goal} puntos">${game.scores[i]}/${game.goal}</b></div>`
  }
  function seat(i){
    const g=game, ready=g.phase==='ready', counting=g.phase==='countdown'
    let body=''
    if(ready){
      body=`<div class="seat-wait"><p>${g.index?'¿Seguimos?':g.ready[i]?'Esperando a '+esc(config.names[1-i]):'Toca tu lado para empezar'}</p>
        <button data-duel="ready" data-seat="${i}" ${g.ready[i]?'disabled':''}>${g.ready[i]?'✓ Listo':'Estoy listo'} <kbd>${keys[i][0]}</kbd></button>
        <small>${g.goal} puntos para ganar</small></div>`
    }else if(counting){
      body=`<div class="seat-wait"><div class="duel-count">3</div><b>¡Prepárate!</b></div>`
    }else{
      const q=questionOf(g), reveal=g.phase==='reveal', last=g.recaps.at(-1)
      const status=!reveal?'':last.point===null?'Se acabó el tiempo':last.point===i?
        (last.correct?'¡Acierto! +1':'¡Punto para ti! +1'):(last.correct?'Punto del rival':'Fallaste · Punto del rival')
      body=`<div class="duel-q ${q.kind}">
        ${reveal?`<div class="duel-outcome ${last.point===i?'win':''}" role="status">${status}</div>`:
          q.kind==='stroop'?`<small>${q.readWord?'Lee la palabra':'Color de la tinta'}</small><strong style="color:${q.ink}">${esc(q.word)}</strong>`:`<strong>${esc(q.prompt)}</strong>`}
      </div>
      <div class="duel-choices">${q.options.map((o,j)=>{
        const good=reveal&&q.answer===j, bad=reveal&&last.seat===i&&!last.correct&&last.value===j
        return `<button class="${good?'good':bad?'bad':''}" data-duel="choose" data-seat="${i}" data-choice="${j}" ${reveal?'disabled':''}>
          <kbd>${keys[i][j]}</kbd><span>${good?'✓ ':bad?'× ':''}${esc(o)}</span></button>`
      }).join('')}</div>`
    }
    return `<section class="seat seat-${i}" aria-label="${esc(config.names[i])}">${head(i)}${body}</section>`
  }
  function paint(){
    cancelAnimationFrame(frame)
    if(disposed||!game)return
    const g=game
    if(g.phase==='finish'){finish();return}
    if(g.phase==='pause'){
      root.innerHTML=`<div class="duel-pause panel"><div class="kind-label">Duelo en mesa</div><h1>Pausa</h1>
      <p>${esc(config.names[0])} <b>${g.scores.join(' – ')}</b> ${esc(config.names[1])}</p>
      <button data-duel="resume" class="btn btn-primary full">${icon('play')} Continuar</button>
      <button data-duel="leave" class="btn btn-text full">Terminar y salir</button></div>`
      return
    }
    root.innerHTML=`<div class="duel-board ${aligned?'aligned':''}">
      ${seat(0)}
      <div class="duel-center">
        <button class="center-button" aria-label="${g.phase==='ready'?'Salir del duelo':'Pausar duelo'}" data-duel="${g.phase==='ready'?'leave':'pause'}">${g.phase==='ready'?'×':icon('pause')}</button>
        <b class="duel-time">${g.phase==='ready'?'VS':g.phase==='play'?'':'Reto '+(g.index+1)}</b>
        <button class="center-button flip" data-duel="flip" aria-label="Girar el lado de arriba" aria-pressed="${aligned}">↻</button>
        <span class="desktop-goal">A ${g.goal} puntos</span>
        <div class="clock-line"><i></i></div>
      </div>${seat(1)}
    </div>`
    if(g.phase==='reveal'){
      const last=g.recaps.at(-1)
      Audio.sfx(last.point===null?'finish':last.correct?'correct':'wrong')
    }
    if(g.phase==='play')Audio.sfx('go')
    if(g.phase!=='ready')run()
  }
  function run(){
    if(disposed||!game)return
    const g=game,t=now(),phase=g.phase
    advanceDuel(g,t)
    if(g.phase!==phase){paint();return}
    const left=g.deadline-t
    if(phase==='countdown'){
      const count=Math.ceil(left/800)
      if(count!==previousCount)Audio.sfx('count')
      previousCount=count
      root.querySelectorAll('.duel-count').forEach(el=>{if(el.textContent!==String(count))el.textContent=count})
    }else if(phase==='play'){
      const time=Math.ceil(left/1000)+' s'
      const clock=$('.duel-time')
      if(clock.textContent!==time)clock.textContent=time
      $('.clock-line i').style.setProperty('--remaining',left/g.duration)
      clock.classList.toggle('low',left<3000)
    }
    frame=requestAnimationFrame(run)
  }
  function finish(){
    document.body.classList.remove('duel-open')
    const g=game,i=g.winner
    series[i]++
    const row={date:Date.now(),names:config.names,theme:config.theme,scores:g.scores,rounds:g.recaps.length}
    recordTableDuel(row);storage.set(resultsKey,[row,...results()].slice(0,20))
    const summary=g.recaps.map(r=>`<li><span>${esc(r.q.kind==='stroop'?(r.q.readWord?'Palabra «':'Tinta de «')+r.q.word+'»':r.q.prompt)}<b>${esc(r.q.options[r.q.answer])}</b></span>
      <span>${r.point===null?'Sin punto':'+1 '+esc(config.names[r.point])}</span></li>`).join('')
    root.innerHTML=`<section class="duel-finish">
      <img class="cup-prize" src="arcade/media/trophy.webp" alt="">
      <h1>¡Ganó ${esc(config.names[i])}!</h1>
      <div class="series">Duelos ganados · ${series.join(' – ')}</div>
      <div class="duel-summary">${config.names.map((name,j)=>`<div class="panel side-${j}">
        ${avatar(j)}<strong>${esc(name)}</strong><b>${g.scores[j]}</b>
        <span>Mejor tiempo</span><strong>${timing(g.fastest[j])}</strong></div>`).join('')}</div>
      <div class="dialog-actions"><button class="btn btn-primary" data-duel="again">Revancha</button>
        <button type="button" class="btn btn-outline" data-dare="duel">Compartir juego</button><button class="btn btn-outline" data-duel="setup">Cambiar duelo</button><button class="btn btn-text" data-duel="leave">Inicio</button></div>
      <details class="panel"><summary>Revisar respuestas</summary><ol>${summary}</ol></details>
    </section>`
    Audio.sfx('win')
    celebrate(reduced);focusScreen()
  }
  function play(i,j){
    const old=game.phase
    if(old==='ready')readyUp(game,i,now())
    else if(old==='play')choose(game,i,j,now())
    if(old==='ready'||old!==game.phase)paint()
  }
  function pause(){
    if(game&&['play','countdown','reveal'].includes(game.phase)){freeze(game,now());paint()}
  }
  // Two-finger taps on iOS can suppress both compatibility click events.
  on(root,'pointerdown',e=>{
    const b=e.target.closest('[data-duel="choose"],[data-duel="ready"]')
    if(!b||b.disabled||(e.pointerType==='mouse'&&e.button!==0)||!root.contains(b))return
    e.preventDefault()
    Audio.unlock()
    play(+b.dataset.seat,+b.dataset.choice)
  })
  on(root,'click',e=>{
    const b=e.target.closest('[data-duel]')
    if(!b||b.disabled||!root.contains(b))return
    Audio.unlock();if(b.dataset.duel!=='choose')Audio.sfx('tap')
    const {duel,seat,choice}=b.dataset
    switch(duel){
      case 'online':onOnline?.();break;
      case 'ready': case 'choose':if(!window.PointerEvent||e.detail===0)play(+seat,+choice);break
      case 'flip':aligned=!aligned;$('.duel-board').classList.toggle('aligned',aligned);b.setAttribute('aria-pressed',String(aligned));break
      case 'leave':exit();break
      case 'pause':pause();break
      case 'resume':resume(game,now());previousCount=0;paint();break
      case 'again':start();break
      case 'setup':setup();break
    }
  })
  on(document,'keydown',e=>{
    if(!game||e.repeat||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return
    if(e.key==='Escape'){pause();return}
    if(!['ready','play'].includes(game.phase))return
    const key=e.key.toUpperCase()
    const seat=keys.findIndex(row=>row.includes(key))
    if(seat>=0){e.preventDefault();if(game.phase==='ready')Audio.unlock();play(seat,keys[seat].indexOf(key))}
  })
  on(document,'visibilitychange',()=>{if(document.hidden)pause()})
  setup()
  return {destroy(){disposed=true;listen.abort();cancelAnimationFrame(frame);document.body.classList.remove('duel-open')}}
}
