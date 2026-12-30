import {TRIVIA_SKILLS,TRIVIA_TOPICS} from './trivia-modern.mjs';
import {PARTY_KINDS,PARTY_PACKS} from './party-modern.mjs';
import {balanceStage} from './balance-view.mjs';
import {STROOP_PALETTES} from './stroop-modern.mjs';
import {avatarBadge} from './characters.mjs'
import {icon,esc} from './ui.mjs'
import { MODES } from './catalog.mjs'
const num=n=>n.toLocaleString('es-CL')
const local=room=>room.code==='SOLO'

export function header(room) {
  const player=room.players.find(x=>x.id===room.me)
  const title=room.settings.practice?'Repaso':room.settings.day?'Copa Relámpago':local(room)?'Individual':'Sala '+room.code
  const count=room.index+1
  const pause=['countdown','playing'].includes(room.phase)&&!((room.settings.stroopRules===2||room.settings.balanceRules===2||room.settings.partyRules===2||room.settings.triviaRules===2)&&room.myAnswer)&&(['trivia','party'].includes(room.settings.mode)||room.settings.mode==='stroop'&&room.settings.stroopRules===2||room.settings.mode==='balance'&&room.settings.balanceRules===2?room.canPause!==false:local(room)&&!['motor','race','golf'].includes(room.settings.mode))
  const party=room.party,playlistOffset=party?Math.min(Math.max(0,room.index-3),Math.max(0,party.playlist.length-8)):0,partyHud=party?`<div class="party-playlist" aria-label="Lista de disciplinas">${party.playlist.slice(playlistOffset,playlistOffset+8).map((k,i)=>`<span class="${i+playlistOffset===room.index?'current':i+playlistOffset<room.index?'done':''}" style="--kind:${PARTY_KINDS[k].color}" title="${esc(PARTY_KINDS[k].name)}">${PARTY_KINDS[k].icon}</span>`).join('')}</div>`:'';
  return `<div class="round-head">
    <button class="round-exit" data-action="leave" aria-label="Salir de la partida">×</button>
    <b>${esc(title)}</b>
    <span class="round-no">Ronda ${count}/${room.total}</span>
    ${avatarBadge(player.look)}
    <span class="hud-score" title="Puntos">${icon('star')} ${num(player.score)}</span>
    ${player.streak>1?`<span class="streak" title="Racha">${icon('flame')}${player.streak}</span>`:''}
    ${pause?`<button class="round-exit" data-action="pause" aria-label="Pausar">${icon('pause')}</button>`:''}
  </div>
  <div class="steps" aria-hidden="true">${Array.from({length:room.total},(_,i)=>`<i class="${room.history[i]?room.history[i].mine?.correct?'hit':'miss':i===room.index?'current':''}"></i>`).join('')}</div>${partyHud}`
}
function tiles(q) {
  return `<div class="study-grid">${q.study.map((e,i)=>`<div class="memory-tile" style="animation-delay:${i*.055}s">${esc(e)}<small>${i+1}</small></div>`).join('')}</div>`
}

export function answerShortcut(e,limit=4) {
  if(!e.key||e.key.length!==1||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target?.isContentEditable)return -1
  const keys='123456'.slice(0,Math.min(6,limit)),letters='abcdef'.slice(0,Math.min(6,limit));return keys.includes(e.key)?Number(e.key)-1:letters.indexOf(e.key.toLowerCase())
}

const shapePaths={circle:'<circle cx="120" cy="80" r="68"/>',square:'<rect x="35" y="8" width="170" height="144" rx="8"/>',triangle:'<path d="M120 9 230 151 10 151Z"/>',diamond:'<path d="M120 5 232 80 120 155 8 80Z"/>',star:'<path d="M120 5 149 52 231 50 175 93 202 151 120 119 38 151 65 93 9 50 91 52Z"/>',hexagon:'<path d="M52 12 188 12 233 80 188 148 52 148 7 80Z"/>'};
export function stroopStimulus(q){
 const shape=q.stroopStyle==='shape',pal=STROOP_PALETTES[q.stroopStyle]||STROOP_PALETTES.color,stim=pal.find(x=>x.id===q.stimulusId),color=/^#[0-9a-f]{6}$/i.test(q.ink)?q.ink:'#24324c';
 return `<div class="stroop-lab"><div class="stroop-rule ${q.readWord?'read-word':'read-ink'} ${q.switched?'is-switch':''}"><span aria-hidden="true">${q.readWord?'Aa':shape?'◆':'●'}</span><b>${esc(q.stroopPrompt)}</b><small>${q.switched?'↻ Cambió la regla':'Mira primero la consigna'}</small></div><div class="stroop-stimulus ${shape?'shape-stimulus':'color-stimulus'}" aria-label="${shape?'Figura '+esc(stim?.label||''):'Palabra escrita'}">${shape?`<svg viewBox="0 0 240 160" aria-hidden="true">${shapePaths[q.stimulusShape]||shapePaths.circle}</svg>`:''}<strong style="color:${shape?'#24324c':color}">${esc(q.word)}</strong></div><p class="stroop-cue">${q.readWord?'Lee el nombre, ignora lo visual.':shape?'Mira la figura, ignora el nombre.':'Mira la tinta, ignora lo que dice.'}</p></div>`;
}
export function stroopAnswerMark(q,o){
 if(q.stroopRules!==2)return '';
 const p=STROOP_PALETTES[q.stroopStyle]?.find(x=>x.label===o);
 return q.stroopStyle==='shape'&&p?`<svg class="stroop-option-shape" viewBox="0 0 240 160" aria-hidden="true">${shapePaths[p.id]||''}</svg>`:p&&/^#[0-9a-f]{6}$/i.test(p.hex||'')?`<i class="stroop-option-dot" style="--swatch:${p.hex}" aria-hidden="true"></i>`:'';
}
export function roundHTML(room,studying) {
  const q=room.question, revealing=room.phase==='reveal', mine=room.myAnswer
  const kind=MODES.find(m=>m.id===q.kind)
  const disabled=mine||revealing?'disabled':''
  const modern=q.stroopRules===2,modernBalance=q.balanceRules===2,modernTrivia=q.triviaRules===2;const streak=room.players.find(p=>p.id===room.me)?.streak||0
  let game=''
  if(studying)game=`<p class="muted">Memoriza las fichas de izquierda a derecha.</p>${tiles(q)}<span class="hint" id="memory-hint"></span>`
  else if(q.kind==='words')game=`<p class="muted">${esc(q.subtitle)}</p><div class="sentence-tray" id="sentence-tray"></div><div class="token-pool" id="token-pool"></div><button class="btn btn-primary" id="check-sentence" ${disabled}>Comprobar frase</button>`
  else if(q.kind==='reaction')game=`<button class="reaction-pad" id="reaction-pad" ${disabled}>${icon('zap')}<b id="reaction-label">${revealing?(mine?.early?'Antes de la señal':mine?.correct?mine.elapsed+' ms':'Intento terminado'):'Espera…'}</b><small>${revealing?'Tiempo de reacción':'Toca solo cuando veas «¡Ahora!»'}</small></button>`
  else game=`<div class="answer-grid">${q.options.map((o,i)=>{
    const hit=revealing&&i===q.answer, miss=revealing&&mine?.value===i&&!mine.correct
    return `<button class="answer ${hit?'correct':miss?'wrong':mine?.value===i?'picked':''}" style="--order:${i}" data-answer="${i}" aria-keyshortcuts="${i+1} ${'ABCDEF'[i]}" ${disabled}>
      <span class="letter">${hit?'✓':miss?'×':'ABCDEF'[i]}</span>${stroopAnswerMark(q,o)}<span>${esc(o)}</span></button>`
  }).join('')}</div>`
  const feedback=revealing?`<section class="feedback ${mine?.correct?'':'fail'}" aria-live="polite">
      <div><h3>${mine?.correct?(streak>1?`¡${streak} seguidas!`:'¡Correcto!'):mine?.early?'Te adelantaste':mine?'¡Casi!':'Se acabó el tiempo'}</h3>
      <span class="gain">+${num(mine?.points||0)} pts</span></div>
      <p>${esc(q.explanation)}</p>${modernTrivia?'<div class="trivia-feedback-meta"><span>'+ (q.triviaFresh?'Pregunta nueva':'Repaso de un hecho anterior')+'</span>'+(mine?'<b>'+((mine.elapsed||0)/1000).toFixed(2)+' s</b>':'')+'</div>':''}${modernBalance&&mine?.balanceStats?'<div class="balance-feedback-meta"><b>'+((mine.elapsed||0)/1000).toFixed(2)+' s</b><span>'+(mine.balanceStats.difference===0?'Equilibrio exacto':mine.balanceStats.difference>0?'Sobran '+mine.balanceStats.difference+' u':'Faltan '+(-mine.balanceStats.difference)+' u')+'</span></div>':''}${modern&&mine?.stroopStats?'<div class="stroop-feedback-meta"><b>'+((mine.elapsed||0)/1000).toFixed(2)+' s</b><span>'+(mine.stroopStats.switched?'Cambio de regla':'Misma regla')+'</span>'+(mine.stroopStats.distractor?'<span>Te atrapó la interferencia.</span>':'')+'</div>':''}
      ${q.kind==='memory'?tiles(q):''}
      ${mine?.correct?`<div class="breakdown"><span>Acierto <b>+${mine.basePoints}</b></span><span>Rapidez <b>+${mine.speedBonus}</b></span><span>Racha <b>+${mine.streakBonus}</b></span></div>`:''}
      ${room.hostId===room.me?`<button class="btn btn-primary" data-action="next">${room.index+1===room.total?'Ver resultados':'Siguiente reto'} ${icon('play')}</button>`:'<p class="hint">Esperando al anfitrión…</p>'}
      ${!room.settings.study?'<p class="hint" id="auto-next"></p>':''}
    </section>`:''
  return `<div class="game-shell quiz ${room.party?'party-v2 party-'+room.party.partyTheme:''} ${modernTrivia?'trivia-v2 trivia-'+q.triviaTheme:''} ${modern?'stroop-v2':modernBalance?'balance-v2':''} ${revealing?'revealing':'asking'}">
    ${header(room)}
    ${!revealing?'<div class="timer-row" id="timer-row"><div class="timer-track"><i id="timer-fill"></i></div><span class="timer-label" id="timer-label"></span></div>':''}
    <section class="stage kind-${q.kind}${q.kind==='trivia'&&q.options.every(o=>String(o).length<=24)?' short-choices':''}">
      <div class="kind-label" ${room.party?'style="--kind:'+PARTY_KINDS[q.kind].color+'"':''}><img src="arcade/media/${kind.id}.webp" alt="">${kind.name}</div>
      ${modernTrivia?`<div class="trivia-question-meta"><span class="trivia-topic">${q.triviaVisual?'🔎 OBSERVACIÓN':esc(TRIVIA_TOPICS[q.triviaTopic]||'Conocimiento')}</span><span class="trivia-level">${esc(TRIVIA_SKILLS[q.triviaLevel]||'Normal')}</span>${q.triviaFresh?'<span class="trivia-new">NUEVA</span>':''}</div>`:''}<h2>${studying?'Recuerda el orden':esc(q.prompt)}</h2>
      ${modernBalance?balanceStage(q,mine,revealing):''}
      ${q.kind==='stroop'?(modern?stroopStimulus(q):`<div class="stroop-word" style="color:${q.ink}">${esc(q.word)}</div>`):''}
      ${q.kind==='trivia'&&q.img?`<figure class="quiz-visual ${modernTrivia?'trivia-figure':''}"><img class="quiz-photo" alt="${esc(q.imgAlt||'Imagen temática')}" src="${esc(q.img)}" data-fallback="arcade/reference/${esc(room.settings.category)}.svg">${modernTrivia&&q.triviaVisual?'<figcaption>Ilustración original · observa y responde.</figcaption>':q.imgCredit&&q.imgSource?`<figcaption>Imagen temática · <a href="${esc(q.imgSource)}" target="_blank" rel="noopener noreferrer">${esc(q.imgCredit)}</a>${q.imgLicense?' · '+(q.imgLicenseUrl?`<a href="${esc(q.imgLicenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(q.imgLicense)}</a>`:esc(q.imgLicense)):''}</figcaption>`:''}</figure>`:''}
      ${game}
      ${mine&&!revealing?'<div class="waiting-answer">✓ Respuesta recibida. Esperando al grupo…</div>':''}
    </section>${feedback}
    ${local(room)?'':'<div class="game-bottom"><span id="answered-count"></span></div><div class="live-board" id="live-board"></div>'}
    </div>`
}
