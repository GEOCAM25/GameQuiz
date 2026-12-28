import {avatarBadge} from './characters.mjs'
import {icon,esc} from './ui.mjs'
import { MODES } from './catalog.mjs'
const num=n=>n.toLocaleString('es-CL')
const local=room=>room.code==='SOLO'

export function header(room) {
  const player=room.players.find(x=>x.id===room.me)
  const title=room.settings.practice?'Repaso':room.settings.day?'Copa Relámpago':local(room)?'Individual':'Sala '+room.code
  const count=room.index+1
  const pause=['countdown','playing'].includes(room.phase)&&(['trivia','party'].includes(room.settings.mode)?room.canPause!==false:local(room)&&!['motor','race','golf'].includes(room.settings.mode))
  return `<div class="round-head">
    <button class="round-exit" data-action="leave" aria-label="Salir de la partida">×</button>
    <b>${esc(title)}</b>
    <span class="round-no">Ronda ${count}/${room.total}</span>
    ${avatarBadge(player.look)}
    <span class="hud-score" title="Puntos">${icon('star')} ${num(player.score)}</span>
    ${player.streak>1?`<span class="streak" title="Racha">${icon('flame')}${player.streak}</span>`:''}
    ${pause?`<button class="round-exit" data-action="pause" aria-label="Pausar">${icon('pause')}</button>`:''}
  </div>
  <div class="steps" aria-hidden="true">${Array.from({length:room.total},(_,i)=>`<i class="${room.history[i]?room.history[i].mine?.correct?'hit':'miss':i===room.index?'current':''}"></i>`).join('')}</div>`
}
function tiles(q) {
  return `<div class="study-grid">${q.study.map((e,i)=>`<div class="memory-tile" style="animation-delay:${i*.055}s">${esc(e)}<small>${i+1}</small></div>`).join('')}</div>`
}

export function answerShortcut(e) {
  if(!e.key||e.key.length!==1||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target?.isContentEditable)return -1
  return '1234'.includes(e.key)?Number(e.key)-1:'abcd'.indexOf(e.key.toLowerCase())
}

export function roundHTML(room,studying) {
  const q=room.question, revealing=room.phase==='reveal', mine=room.myAnswer
  const kind=MODES.find(m=>m.id===q.kind)
  const disabled=mine||revealing?'disabled':''
  const streak=room.players.find(p=>p.id===room.me)?.streak||0
  let game=''
  if(studying)game=`<p class="muted">Memoriza las fichas de izquierda a derecha.</p>${tiles(q)}<span class="hint" id="memory-hint"></span>`
  else if(q.kind==='words')game=`<p class="muted">${esc(q.subtitle)}</p><div class="sentence-tray" id="sentence-tray"></div><div class="token-pool" id="token-pool"></div><button class="btn btn-primary" id="check-sentence" ${disabled}>Comprobar frase</button>`
  else if(q.kind==='reaction')game=`<button class="reaction-pad" id="reaction-pad" ${disabled}>${icon('zap')}<b id="reaction-label">${revealing?(mine?.early?'Antes de la señal':mine?.correct?mine.elapsed+' ms':'Intento terminado'):'Espera…'}</b><small>${revealing?'Tiempo de reacción':'Toca solo cuando veas «¡Ahora!»'}</small></button>`
  else game=`<div class="answer-grid">${q.options.map((o,i)=>{
    const hit=revealing&&i===q.answer, miss=revealing&&mine?.value===i&&!mine.correct
    return `<button class="answer ${hit?'correct':miss?'wrong':mine?.value===i?'picked':''}" style="--order:${i}" data-answer="${i}" aria-keyshortcuts="${i+1} ${'ABCD'[i]}" ${disabled}>
      <span class="letter">${hit?'✓':miss?'×':'ABCD'[i]}</span><span>${esc(o)}</span></button>`
  }).join('')}</div>`
  const feedback=revealing?`<section class="feedback ${mine?.correct?'':'fail'}" aria-live="polite">
      <div><h3>${mine?.correct?(streak>1?`¡${streak} seguidas!`:'¡Correcto!'):mine?.early?'Te adelantaste':mine?'¡Casi!':'Se acabó el tiempo'}</h3>
      <span class="gain">+${num(mine?.points||0)} pts</span></div>
      <p>${esc(q.explanation)}</p>
      ${q.kind==='memory'?tiles(q):''}
      ${mine?.correct?`<div class="breakdown"><span>Acierto <b>+${mine.basePoints}</b></span><span>Rapidez <b>+${mine.speedBonus}</b></span><span>Racha <b>+${mine.streakBonus}</b></span></div>`:''}
      ${room.hostId===room.me?`<button class="btn btn-primary" data-action="next">${room.index+1===room.total?'Ver resultados':'Siguiente reto'} ${icon('play')}</button>`:'<p class="hint">Esperando al anfitrión…</p>'}
      ${!room.settings.study?'<p class="hint" id="auto-next"></p>':''}
    </section>`:''
  return `<div class="game-shell quiz ${revealing?'revealing':'asking'}">
    ${header(room)}
    ${!revealing?'<div class="timer-row" id="timer-row"><div class="timer-track"><i id="timer-fill"></i></div><span class="timer-label" id="timer-label"></span></div>':''}
    <section class="stage kind-${q.kind}${q.kind==='trivia'&&q.options.every(o=>String(o).length<=24)?' short-choices':''}">
      <div class="kind-label"><img src="arcade/media/${kind.id}.webp" alt="">${kind.name}</div>
      <h2>${studying?'Recuerda el orden':esc(q.prompt)}</h2>
      ${q.kind==='stroop'?`<div class="stroop-word" style="color:${q.ink}">${esc(q.word)}</div>`:''}
      ${q.kind==='trivia'&&q.img?`<figure class="quiz-visual"><img class="quiz-photo" alt="${esc(q.imgAlt||'Imagen temática')}" src="${esc(q.img)}" data-fallback="arcade/reference/${esc(room.settings.category)}.svg">${q.imgCredit&&q.imgSource?`<figcaption>Imagen temática · <a href="${esc(q.imgSource)}" target="_blank" rel="noopener noreferrer">${esc(q.imgCredit)}</a>${q.imgLicense?' · '+(q.imgLicenseUrl?`<a href="${esc(q.imgLicenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(q.imgLicense)}</a>`:esc(q.imgLicense)):''}</figcaption>`:''}</figure>`:''}
      ${game}
      ${mine&&!revealing?'<div class="waiting-answer">✓ Respuesta recibida. Esperando al grupo…</div>':''}
    </section>${feedback}
    ${local(room)?'':'<div class="game-bottom"><span id="answered-count"></span></div><div class="live-board" id="live-board"></div>'}
    </div>`
}
