import {BLIND_ROWS,BLIND_RACE_MS,BLIND_ROUND_MS} from './blind.mjs'
import {esc} from './ui.mjs'
import {avatarBadge} from './characters.mjs'
import {Audio} from './audio.mjs'
const pts=n=>(Number(n)||0).toLocaleString('es-CL')
const seconds=ms=>Math.max(0,Math.ceil(ms/1000))
export function blindView(root,initial,{send,onExit,now}){
 let s=initial,g=s.blind,query='',value='',busy=false,disposed=false,notice='',lastFeedback='',lastCount=-1,finished=false,boardSig='',renderedResult=false;
 const $=q=>root.querySelector(q)
 root.innerHTML=`<section class="blind-shell">
 <header class="blind-header"><button type="button" class="blind-close" aria-label="Salir del juego">×</button><div><small>GAMEQUIZ / MEMORIA Y VELOCIDAD</small><h1>Teclado Ciego</h1></div><span class="blind-clock" id="blind-clock">0:00</span></header>
 <div class="blind-top"><span id="blind-mode"></span><b id="blind-score">0 pts</b><span id="blind-streak" aria-label="Racha">🔥 0</span></div><div class="blind-timer-track"><i id="blind-timer-bar"></i></div>
 <div class="blind-steps" aria-label="Cinco desafíos">${Array.from({length:5},(_,i)=>`<i data-step="${i}"><span>${i+1}</span></i>`).join('')}</div>
 <div class="blind-game" id="blind-game">
 <div class="blind-target"><span id="blind-label">ESCRIBE SIN MIRAR</span><h2 id="blind-word"></h2><p id="blind-sub"></p></div>
 <div class="blind-entry" id="blind-entry" role="status" aria-label="Tu respuesta"></div><div id="blind-length" class="blind-length" aria-hidden="true"></div>
 <div class="blind-feedback" id="blind-feedback" role="status" aria-live="polite"></div>
 <div class="blind-keyboard" aria-label="Teclado QWERTY sin letras">
 ${BLIND_ROWS.map((row,i)=>`<div class="blind-keyrow row-${i}">${[...row].map((key,j)=>`<button type="button" class="blind-key" data-key="${key}" aria-label="Fila ${i+1}, tecla ${j+1}"></button>`).join('')}${i===2?'<button type="button" class="blind-key blind-back" data-key="back" aria-label="Borrar último carácter">⌫</button>':''}</div>`).join('')}
 <div class="blind-keyrow blind-last"><button type="button" class="blind-key blind-clear" data-key="clear" aria-label="Borrar toda la respuesta">Borrar</button><button type="button" class="blind-key blind-space" data-key=" " aria-label="Espacio">ESPACIO</button></div>
 </div>
 <button class="blind-submit" type="button" id="blind-submit">Enviar <span>↵</span></button>
 <p class="blind-help">Las teclas están en su posición QWERTY española. Usa espacio para las frases y ⌫ para corregir. No necesitas tildes.</p>
 </div>
 <div class="blind-wait" id="blind-wait" hidden><div class="blind-wait-icon">✓</div><h2 id="blind-wait-title"></h2><p id="blind-wait-desc"></p><div class="blind-pulse"></div></div>
 <div class="blind-board"><h3><span>🏆</span> Clasificación en vivo</h3><div id="blind-board"></div></div>
 <div id="blind-results" hidden></div>
 </section>`;
 const shell=$('.blind-shell'),game=$('#blind-game'),wait=$('#blind-wait'),results=$('#blind-results');
 const keys=new AbortController();
 function isReady(){return !disposed&&!busy&&s.phase==='blind'&&!!g.question&&now()>=g.wordAt&&now()<g.deadline&&!g.done&&!g.wait}
 function entry(){const el=$('#blind-entry');el.textContent=value||'Escribe aquí…';el.classList.toggle('empty',!value);$('#blind-length').textContent=g.question?value.length+' / '+g.question.prompt.length+' caracteres':'';$('#blind-submit').disabled=!value.trim()||!isReady();}
 function setNotice(text,kind=''){notice=text;const el=$('#blind-feedback');el.textContent=text;el.dataset.tone=kind;}
 function key(k){if(!isReady())return;Audio.sfx('tap');if(k==='back')value=value.slice(0,-1);else if(k==='clear')value='';else if(value.length<Math.max(30,(g.question?.prompt.length||0)+8))value+=k;setNotice('');entry();}
 async function submit(){
  if(!isReady()||!value.trim())return;
  const id=g.question.id;busy=true;entry();setNotice('Comprobando…');
  try{await send({type:'blind',roundId:id,value});}
  catch(e){setNotice(e.message||'No se pudo enviar. Intenta de nuevo.','bad');}
  finally{busy=false;refresh();}
 }
 shell.querySelector('.blind-close').onclick=onExit;
 shell.querySelector('.blind-keyboard').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b)key(b.dataset.key)});
 $('#blind-submit').onclick=submit;
 window.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||document.querySelector('dialog[open]'))return;
  if(!isReady())return;
  if(e.key==='Enter'){if(e.target?.closest('.blind-key'))return;e.preventDefault();if(!e.repeat)submit();}
  else if(e.key==='Backspace'){e.preventDefault();key('back');}
  else if(/^[a-zñ ]$/i.test(e.key)){e.preventDefault();if(!e.repeat)key(e.key.toLowerCase());}
 },{signal:keys.signal});
 function board(){
  const signature=JSON.stringify(g.board);
  if(signature===boardSig)return;boardSig=signature;
  $('#blind-board').innerHTML=g.board.map(r=>{
   const p=s.players.find(p=>p.id===r.id);
   return `<div class="blind-rank ${r.id===s.me?'mine':''}"><span class="blind-place">${r.rank}</span>${avatarBadge(p?.look)}<div><b>${esc(r.name)}${r.id===s.me?' · tú':''}</b><small>${r.finish?'Meta · '+(r.elapsed/1000).toFixed(1)+' s':r.timedOut?'Tiempo agotado':r.done?'Terminado':r.connected?r.correct+'/5 aciertos':'Reconectando'}</small></div><strong>${pts(r.score)} pts</strong></div>`
  }).join('');
 }
 function finish(){
  if(renderedResult)return;renderedResult=true;game.hidden=true;wait.hidden=true;results.hidden=false;
  const mine=g.board.find(r=>r.id===s.me),solo=s.code==='SOLO',champ=g.board[0];
  const winner=solo?(s.settings.target!=null?mine.score>s.settings.target:mine.correct===5):g.variant==='race'?mine.finish===1:mine.rank===1;
  const tied=!solo&&g.variant==='rounds'&&g.board.filter(r=>r.rank===1).length>1;
  const title=solo?(s.settings.target!=null?(winner?'¡Superaste la marca!':mine.score===s.settings.target?'¡Igualaste la marca!':'¡A por la revancha!'):(winner?'¡Completaste los 5 retos!':'¡Desafío terminado!')):winner?(tied?'¡Empate en el primer lugar!':'¡Ganaste!'):'¡Partida terminada!';
  Audio.sfx(winner?'win':'finish');
  results.innerHTML=`<div class="blind-result-card"><div class="blind-result-medal">${winner?'🏆':'⌨'}</div><h2>${title}</h2><div class="blind-final-score">${pts(mine.score)} <small>pts</small></div><p>${mine.correct}/5 aciertos · ${g.mistakes} intento${g.mistakes===1?'':'s'} incorrecto${g.mistakes===1?'':'s'}${!solo?' · Puesto '+mine.rank:''}${mine.elapsed!=null?' · '+(mine.elapsed/1000).toFixed(1)+' s':''}</p>${!solo&&!winner&&champ?.finish||!solo&&!winner&&g.variant==='rounds'?'<p>Ganó '+esc(champ.name)+'</p>':''}
  <div class="blind-recap">${g.rows.map(r=>`<div><span>${r.correct?'✓':'—'} ${esc(r.prompt)}</span><small>${(r.elapsed/1000).toFixed(1)} s</small><b>+${pts(r.points)}</b></div>`).join('')}</div>
  <button class="blind-submit" id="blind-share" data-action="dare">Compartir desafío</button>
  ${solo||s.hostId===s.me?'<button class="btn btn-primary full" id="blind-replay">Jugar otra vez</button>':'<p>El anfitrión puede iniciar una revancha.</p>'}<button class="btn btn-outline full" id="blind-home">Salir</button></div>`;
  if($('#blind-replay'))$('#blind-replay').onclick=async()=>{try{await send({type:'replay'})}catch(e){setNotice(e.message,'bad')}};
  $('#blind-home').onclick=onExit;
 }
 function refresh(){
  if(disposed)return;const t=now(),mine=g.board.find(r=>r.id===s.me);
  $('#blind-mode').textContent=g.variant==='race'?'⚡ Contrarreloj':'◈ Por rondas';
  $('#blind-score').textContent=pts(mine?.score)+' pts';$('#blind-streak').textContent='🔥 '+(s.players.find(p=>p.id===s.me)?.streak||0);
  root.querySelectorAll('[data-step]').forEach(el=>{const i=+el.dataset.step;const row=g.rows.find(r=>r.step===i);el.className=row?(row.correct?'hit':'miss'):i===(g.variant==='race'?g.step:g.round)?'current':'';});
  board();
  if(s.phase==='results'){finish();return;}
  const next=g.question?.id||'';if(next!==query){query=next;value='';setNotice('');}
  if(g.feedback){const signature=g.feedback.at+':'+g.feedback.step+':'+g.feedback.kind;if(signature!==lastFeedback){lastFeedback=signature;
    if(g.feedback.kind==='wrong'){Audio.sfx('wrong');setNotice('No coincide. Puedes corregir e intentar otra vez.','bad');}
    else {Audio.sfx('correct');setNotice('¡Correcto! +'+pts(g.feedback.points)+' puntos','good');}
  }}
  const countdown=t<g.wordAt;
  game.hidden=g.wait||g.done;wait.hidden=!(g.wait||g.done);
  if(g.wait||g.done){
    const latest=g.rows.at(-1);
    $('#blind-wait-title').textContent=g.done?'¡Llegaste a la meta!':'¡Palabra completada!';
    $('#blind-wait-desc').textContent=g.done?'Puesto '+mine.rank+' · Esperando los demás resultados.':(latest?.points?'+'+pts(latest.points)+' pts · ':'')+'Esperando a que todos terminen. '+g.board.filter(x=>x.step>g.round).length+'/'+g.board.length+' listos.';
  }else{
    $('#blind-label').textContent=countdown?'PREPÁRATE':(g.variant==='race'?'DESAFÍO '+(g.step+1)+' DE 5':'RONDA '+(g.round+1)+' DE 5');
    $('#blind-word').textContent=countdown?'':g.question?.prompt||'';
    $('#blind-sub').textContent=countdown?'Siguiente desafío en '+seconds(g.wordAt-t)+'…':'Localiza las letras sin verlas.';
    entry();
  }
  for(const b of shell.querySelectorAll('[data-key]'))b.disabled=!isReady();
 }
 function frame(){
  if(disposed)return;const t=now();const remain=s.phase==='results'?0:seconds(g.deadline-t);
  $('#blind-clock').textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0');$('#blind-timer-bar').style.width=Math.max(0,Math.min(1,(g.deadline-t)/(g.variant==='race'?BLIND_RACE_MS:BLIND_ROUND_MS)))*100+'%';
  $('.blind-clock').classList.toggle('urgent',remain<=10&&s.phase!=='results');
  if(s.phase==='blind'&&t<g.wordAt){const count=seconds(g.wordAt-t);if(count!==lastCount){lastCount=count;Audio.sfx('count');refresh();}}
  else if(lastCount>=0){lastCount=-1;Audio.sfx('go');refresh();}
  if(s.phase==='blind'&&t>=g.deadline)refresh();
 }
 function update(state){s=state;g=s.blind;refresh();frame();}
 update(initial);const timer=setInterval(frame,100);
 return {update,destroy(){disposed=true;clearInterval(timer);keys.abort();}};
}
