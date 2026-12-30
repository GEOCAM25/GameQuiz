import {BINGO_FORMATS,cardStatus,BINGO_MANUAL_MS,bingoNumberWord,bingoLetter} from './bingo-modern.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
const label=(s,id)=>s.players.find(p=>p.id===id)?.name||'Jugador'
const balls=(called)=>called.slice(-5).reverse()
const colour=(n,format)=>['ruby','gold','mint','blue','violet'][Math.min(4,Math.floor((n-1)/(format/5)))]
export function createModernBingoView(root,initial,{send,onExit,now=()=>Date.now()}){
 let s=initial,selected=0,pending=false,disposed=false,voice=storage.get('gq-bingo-voice',false)===true,last=undefined,lastLine=undefined,boardKey='',statsKey='',lastBallKey='',timer
 const $=q=>root.querySelector(q)
 root.innerHTML=`<div class="game-shell bingo-v2"><header class="bv-top"><button id="bv-exit" class="back" aria-label="Salir del bingo">← Salir</button><span class="bv-tag">CLUB · SIN DINERO</span><button id="bv-pause" class="back" aria-label="Pausar el bingo">Ⅱ Pausa</button></header>
 <section class="bv-stage"><div class="bv-title"><small>LA SALA DE LAS BOLITAS</small><h1 id="bv-format"></h1><p id="bv-subtitle"></p></div><img src="arcade/media/bingo-machine.webp" class="bv-machine" id="bv-machine" alt="" width="400" height="400">
 <div class="bv-draw"><div class="bv-ball" data-color="blue" id="bv-ball" aria-live="polite">?</div><div><small>ÚLTIMO NÚMERO</small><b class="bv-spoken" id="bv-spoken">Esperando…</b><strong id="bv-clock">Preparando…</strong><span id="bv-remaining"></span></div></div><div class="bv-recent" id="bv-recent"></div><div class="bv-stage-controls"><button id="bv-draw" class="bv-main">Sacar bolita</button><button id="bv-voice" class="bv-secondary" aria-pressed="false">🔊 Cantar números</button></div></section>
 <section class="bv-panel"><div class="bv-panel-head"><div><small>EN TU MESA</small><h2>Tu cartón</h2></div><div class="bv-live"><small id="bv-mini" aria-live="off">Última: —</small><strong id="bv-count"></strong></div></div><nav id="bv-tabs" class="bv-tabs" aria-label="Tus cartones"></nav><div id="bv-card" class="bv-card" role="group" aria-label="Cartón de bingo"></div><div id="bv-quick" class="bv-quick" aria-label="Números disponibles para marcar"></div><div class="bv-legend"><span><i></i> Por salir</span><span><i></i> Disponible</span><span><i></i> Marcado</span></div><div class="bv-track"><span id="bv-progress"></span></div><p id="bv-guide" class="bv-guide" aria-live="polite"></p><div class="bv-actions"><button id="bv-line" class="bv-secondary">¡Línea! <small>300 pts</small></button><button id="bv-bingo" class="bv-main">¡Bingo! <small>1000 pts</small></button></div><button class="bv-autotoggle" id="bv-auto" aria-pressed="false">Marcar automáticamente: no</button><p id="bv-announcement" class="bv-announcement" aria-live="polite"></p></section>
 <details class="bv-panel bv-details" open><summary>Bolitas sorteadas <span id="bv-drawn-count"></span></summary><div class="bv-called" id="bv-called"></div></details>
 <details class="bv-panel bv-details"><summary>Jugadores y progreso</summary><div id="bv-players"></div></details><details class="bv-panel bv-details"><summary>¿Cómo se juega?</summary><p>1. Espera una bolita. Si aparece en tu cartón, márcala. 2. Completa una línea y pulsa «¡Línea!» si ese premio está disponible. 3. Completa todo un cartón y pulsa «¡Bingo!». Los premios son puntos, sin apuestas ni dinero. Si hay varias reclamaciones válidas dentro del mismo plazo, se comparten los puntos. La ayuda automática marca números, pero tú debes reclamar el premio.</p></details></div>`
 const say=n=>{if(!voice||!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance||document.hidden)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(typeof n==='number'?(s.bingo.settings.bingoFormat===75?({B:'be',I:'i',N:'ene',G:'ge',O:'o'}[bingoLetter(n)]+', '):'Número ')+bingoNumberWord(n):'Voz del bingo activada');u.lang='es-CL';u.rate=.93;speechSynthesis.speak(u)}catch{}}
 function voiceLabel(){$('#bv-voice').setAttribute('aria-pressed',String(voice));$('#bv-voice').textContent=voice?'🔊 Voz activa':'🔇 Cantar números';$('#bv-voice').hidden=!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance}
 function clock(){
  if(disposed)return;const b=s.bingo;if(!b)return;const t=s.pause?.at??now()
  const secs=end=>Math.max(0,Math.ceil((end-t)/1000))
  $('#bv-clock').textContent=s.pause?'En pausa':b.claim?'Verificando premio · '+secs(b.claim.until)+' s':!b.remaining?'Último aviso · '+secs(b.expiresAt)+' s':b.settings.bingoCaller==='auto'?'Próxima bolita en '+secs(b.nextDrawAt)+' s':'Sorteo manual'
  $('#bv-draw').disabled=pending||!!s.pause||!!b.claim||!b.remaining||(b.lastDraw!==null&&t-b.lastDraw<BINGO_MANUAL_MS)
 }
 function paint(){
  if(disposed)return;const b=s.bingo,f=BINGO_FORMATS[b.settings.bingoFormat],cards=b.cards
  if(!cards.length)return
  selected=Math.min(selected,cards.length-1)
  const card=cards[selected],marks=b.marksByCard[selected],status=cardStatus(card,marks,b.called,f.total),number=b.called.at(-1)||null
  $('#bv-format').textContent=f.label
  $('#bv-subtitle').textContent=f.total+' bolitas · '+cards.length+(cards.length>1?' cartones':' cartón')+' · '+(b.settings.bingoCaller==='auto'?'automático':'manual')
  $('#bv-remaining').textContent=b.remaining+' por salir'
  const ball=$('#bv-ball')
  if(number!==last){ball.textContent=number||'?';ball.dataset.color=number?colour(number,f.total):'blue';$('#bv-spoken').textContent=number?(f.total===75?bingoLetter(number)+' · ':'')+bingoNumberWord(number):'Esperando…';if(number&&last!==undefined){if(!document.body.classList.contains('reduced')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)ball.animate?.([{transform:'translateY(-18px) rotate(-22deg)',opacity:.4},{transform:'translateY(4px) scale(1.08,.94)'},{transform:'none',opacity:1}],{duration:420,easing:'ease-out'});if(!document.body.classList.contains('reduced')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#bv-machine')?.animate?.([{transform:'rotate(8deg)'},{transform:'rotate(15deg) translateY(-3px)'},{transform:'rotate(8deg)'}],{duration:380});Audio.sfx('bingo-ball');say(number)}last=number}
  const recentKey=b.called.join(',')
  if(lastBallKey!==recentKey||!$('#bv-called').childElementCount){lastBallKey=recentKey;$('#bv-recent').innerHTML=balls(b.called).map(n=>`<span data-color="${colour(n,f.total)}">${n}</span>`).join('')||'<small>Las últimas cinco bolitas aparecerán aquí</small>';$('#bv-called').innerHTML=Array.from({length:f.total},(_,i)=>`<span class="${b.called.includes(i+1)?'drawn':''} ${number===i+1?'latest':''}">${i+1}</span>`).join('')}
  $('#bv-drawn-count').textContent=b.called.length+'/'+f.total
  $('#bv-draw').hidden=b.settings.bingoCaller!=='manual'||s.me!==s.hostId
  $('#bv-pause').hidden=s.code==='SOLO';$('#bv-pause').disabled=!s.canPause||pending
  const k=JSON.stringify([selected,card,b.marksByCard,b.called,b.auto,pending,!!s.pause,!!b.claim?.mine])
  if(k!==boardKey){
   boardKey=k;const focus=root.querySelector(':focus')?.dataset.ball
   $('#bv-tabs').hidden=cards.length===1;$('#bv-tabs').innerHTML=cards.map((c,i)=>`<button class="${i===selected?'active':''}" data-card="${i}" aria-pressed="${i===selected}">Cartón ${i+1} <small>${b.marksByCard[i].length}/${f.numbers}${!b.auto&&cardStatus(c,b.marksByCard[i],b.called,f.total).available?' · ✦ '+cardStatus(c,b.marksByCard[i],b.called,f.total).available:''}</small></button>`).join('')
   const grid=$('#bv-card');grid.style.setProperty('--cols',f.cols)
   grid.innerHTML=(f.total===75?'BINGO'.split('').map(t=>'<b class="bv-letter">'+t+'</b>').join(''):'')+card.flat().map(n=>n===null?'<span class="bv-empty" aria-hidden="true">◆</span>':n===0?'<span class="bv-free" aria-label="Casilla libre">★<small>Libre</small></span>':`<button data-ball="${n}" aria-label="Número ${n}${marks.includes(n)?', marcado':b.called.includes(n)?', disponible':', aún no sale'}" aria-pressed="${marks.includes(n)}" class="${marks.includes(n)?'marked':b.called.includes(n)?'ready':''}" ${!b.called.includes(n)||b.auto||pending||s.pause||b.claim?.mine?'disabled':''}>${n}${marks.includes(n)?'<small aria-hidden="true">✓</small>':''}</button>`).join('')
   const available=card.flat().filter(n=>n&&b.called.includes(n)&&!marks.includes(n))
   const quick=$('#bv-quick');quick.hidden=b.auto||!available.length;quick.innerHTML=available.length?'<small>Marca rápido</small>'+available.map(n=>'<button data-ball="'+n+'" '+(pending||s.pause||b.claim?.mine?'disabled':'')+' aria-label="Marcar rápido '+n+'">'+n+'</button>').join(''):''
   if(focus)grid.querySelector('[data-ball="'+focus+'"]')?.focus({preventScroll:true})
  }
  $('#bv-count').textContent=status.count+'/'+status.total;$('#bv-mini').textContent='Última: '+(number||'—')
  $('#bv-progress').style.width=status.count/status.total*100+'%'
  const claim=b.claim
  if(lastLine!==undefined&&b.lineWinners.length>lastLine&&b.lineWinners.includes(s.me))Audio.sfx('bingo-line');lastLine=b.lineWinners.length
  $('#bv-line').hidden=b.settings.bingoPrize==='full'
  $('#bv-line').disabled=pending||!!s.pause||!!b.lineWinners.length||!status.line||!!claim&&(claim.kind!=='line'||claim.mine)
  $('#bv-bingo').disabled=pending||!!s.pause||!status.full||!!claim&&(claim.kind!=='bingo'||claim.mine)
  root.querySelector('.bv-actions').classList.toggle('ready-claim',(!$('#bv-line').hidden&&!$('#bv-line').disabled)||!$('#bv-bingo').disabled)
  $('#bv-auto').disabled=pending||!!s.pause;$('#bv-auto').setAttribute('aria-pressed',String(b.auto));$('#bv-auto').textContent='Marcar automáticamente: '+(b.auto?'sí ✓':'no')
  $('#bv-guide').textContent=status.full?'¡Cartón completo! Pulsa Bingo para reclamarlo.':status.line&&!b.lineWinners.length&&b.settings.bingoPrize==='both'?'¡Tienes una línea! Pulsa Línea para reclamarla.':status.available?status.available+' número'+(status.available===1?' disponible':'s disponibles')+' para marcar.':!b.remaining?'Revisa tus cartones antes de que termine.':'Espera el siguiente número. Los disponibles se iluminan.'
  $('#bv-announcement').textContent=claim?'Comprobando '+(claim.kind==='line'?'línea':'bingo')+' · '+claim.count+' reclamación(es)':b.lineWinners.length?'Línea: '+(b.lineNames?.length?b.lineNames:b.lineWinners.map(id=>label(s,id))).join(' · '):'Los premios son puntos recreativos.'
  const sk=JSON.stringify([b.marked,s.players.map(p=>[p.id,p.name,p.score,p.connected])])
  if(sk!==statsKey){statsKey=sk;$('#bv-players').innerHTML=b.marked.map(p=>`<div class="bv-player"><b>${esc(label(s,p.id))}${p.cpu?' · Máquina':''}${p.id===s.me?' · tú':''}</b><span>${p.count}/${p.total} marcados</span><strong>${s.players.find(x=>x.id===p.id)?.score||0} pts</strong></div>`).join('')}
  voiceLabel();clock()
 }
 async function act(a){
  if(pending||disposed)return;pending=true;paint()
  try{await send({type:'bingo',roundId:s.bingo.roundId,...a});if(!disposed&&a.kind==='mark'&&a.marked)Audio.sfx('bingo-mark')}
  catch(e){if(!disposed)toast(e.message)}
  finally{pending=false;if(!disposed)paint()}
 }
 const onClick=e=>{
  const btn=e.target.closest('button');if(!btn||btn.disabled||disposed)return
  if(btn.dataset.ball){const n=+btn.dataset.ball;act({kind:'mark',card:selected,number:n,marked:!s.bingo.marksByCard[selected].includes(n)})}
  else if(btn.dataset.card!==undefined){selected=+btn.dataset.card;paint()}
  else if(btn.id==='bv-draw')act({kind:'draw'})
  else if(btn.id==='bv-line')act({kind:'line',card:selected})
  else if(btn.id==='bv-bingo')act({kind:'bingo',card:selected})
  else if(btn.id==='bv-auto')act({kind:'auto',enabled:!s.bingo.auto})
  else if(btn.id==='bv-exit')onExit()
  else if(btn.id==='bv-pause')send({type:'pause'}).catch(e=>toast(e.message))
  else if(btn.id==='bv-voice'){voice=!voice;storage.set('gq-bingo-voice',voice);if(voice)say(s.bingo.called.at(-1)||'listo');else globalThis.speechSynthesis?.cancel();voiceLabel()}
 }
 root.addEventListener('click',onClick);timer=setInterval(clock,200);paint()
 return {update(state){s=state;paint()},destroy(){disposed=true;clearInterval(timer);root.removeEventListener('click',onClick);if(voice)globalThis.speechSynthesis?.cancel()}}
}
