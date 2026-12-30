import {BLIND_ROWS,BLIND_RACE_MS,BLIND_ROUND_MS} from './blind.mjs'
import {esc,storage} from './ui.mjs'
import {BLIND_DIFFICULTIES,blindNormalize} from './blind-content.mjs'
import {avatarBadge} from './characters.mjs'
import {Audio} from './audio.mjs'
const pts=n=>(Number(n)||0).toLocaleString('es-CL')
const metricsHTML=m=>m?'<div class="blind-metric-grid"><span><b>'+m.wpm+'</b> ppm</span><span><b>'+(m.accuracy==null?'—':m.accuracy+'%')+'</b> precisión de intentos</span><span><b>'+m.chars+'</b> caracteres</span></div>':'';
const seconds=ms=>Math.max(0,Math.ceil(ms/1000))
export function blindView(root,initial,{send,onExit,now}){
 let s=initial,g=s.blind,query='',value='',busy=false,disposed=false,notice='',lastFeedback='',lastCount=-1,finished=false,boardSig='',renderedResult=false,showAll=false,draftKey=null,draftUnavailable=false,theme=storage.get('gq-blind-theme-v2','neon');
 const $=q=>root.querySelector(q)
 const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
 root.innerHTML=`<section class="blind-shell">
 <header class="blind-header"><button type="button" class="blind-close" aria-label="Salir del juego">×</button><div><small>GAMEQUIZ / MEMORIA Y VELOCIDAD</small><h1>Teclado Ciego</h1></div><span class="blind-clock" id="blind-clock">0:00</span><button id="blind-pause" class="blind-close" aria-label="Pausar grupo" hidden>Ⅱ</button></header>
 <div class="blind-top"><span id="blind-mode"></span><button id="blind-theme" aria-label="Cambiar tema del teclado">Neón</button><b id="blind-score">0 pts</b><span id="blind-streak" aria-label="Racha">🔥 0</span></div><div class="blind-timer-track"><i id="blind-timer-bar"></i></div>
 <div class="blind-steps" aria-label="Cinco desafíos">${Array.from({length:5},(_,i)=>`<i data-step="${i}"><span>${i+1}</span></i>`).join('')}</div>
 <div class="blind-game" id="blind-game">
 <div class="blind-target"><span id="blind-label">ESCRIBE SIN MIRAR</span><h2 id="blind-word"></h2><p id="blind-sub"></p></div>
 <div class="blind-entry" id="blind-entry" role="status" aria-label="Tu respuesta"></div><div class="blind-meta"><span id="blind-live" aria-hidden="true"></span><span id="blind-length" aria-hidden="true"></span></div><div id="blind-draft" class="blind-draft" hidden role="status">Sin copia local: no cierres el juego.</div>
 <div class="blind-feedback" id="blind-feedback" role="status" aria-live="polite"></div>
 <div class="blind-keyboard" aria-label="Teclado QWERTY sin letras">
 ${BLIND_ROWS.map((row,i)=>`<div class="blind-keyrow row-${i}">${[...row].map((key,j)=>`<button type="button" class="blind-key" data-key="${key}" aria-label="Fila ${i+1}, tecla ${j+1}"></button>`).join('')}${i===2?'<button type="button" class="blind-key blind-back" data-key="back" aria-label="Borrar último carácter">⌫</button>':''}</div>`).join('')}
 <div class="blind-keyrow blind-last"><button type="button" class="blind-key blind-clear" data-key="clear" aria-label="Borrar toda la respuesta">Borrar</button><button type="button" class="blind-key blind-space" data-key=" " aria-label="Espacio">ESPACIO</button></div>
 </div>
 <button class="blind-submit" type="button" id="blind-submit">Enviar <span>↵</span></button>
 <p class="blind-help">Las teclas están en su posición QWERTY española. Usa espacio para las frases y ⌫ para corregir. No necesitas tildes.</p>
 </div>
 <div class="blind-wait" id="blind-wait" hidden><div class="blind-wait-icon">✓</div><h2 id="blind-wait-title"></h2><p id="blind-wait-desc"></p><div class="blind-pulse"></div></div>
 <div class="blind-board"><div class="blind-board-head"><h3><span>🏆</span> Clasificación en vivo</h3><button id="blind-board-toggle" hidden>Ver todos</button></div><div id="blind-board"></div></div>
 <div id="blind-results" hidden></div>
 </section>`;
 const shell=$('.blind-shell'),game=$('#blind-game'),wait=$('#blind-wait'),results=$('#blind-results');
 const keys=new AbortController(),themeNames={neon:'Neón',terminal:'Terminal',classic:'Clásico'};
 function applyTheme(){if(!Object.hasOwn(themeNames,theme))theme='neon';shell.dataset.theme=theme;$('#blind-theme').textContent=themeNames[theme]}
 applyTheme();$('#blind-theme').onclick=()=>{const list=Object.keys(themeNames);theme=list[(list.indexOf(theme)+1)%list.length];storage.set('gq-blind-theme-v2',theme);applyTheme()};
 $('#blind-pause').onclick=async()=>{try{await send({type:'pause'})}catch(e){setNotice(e.message||'No se pudo pausar.','bad')}};
 $('#blind-board-toggle').onclick=()=>{showAll=!showAll;boardSig='';board()};
 function keyFor(id){return 'gq-blind-draft-v2:'+s.code+':'+s.me+':'+id}
 function persist(){if(s.code==='SOLO'||!draftKey)return;if(value)storage.set(draftKey,value);else storage.remove(draftKey);draftUnavailable=storage.get(draftKey,'')!==value;$('#blind-draft').hidden=!draftUnavailable}
 function restore(id){if(s.code==='SOLO'||!id)return '';const stored=storage.get(keyFor(id),'');return typeof stored==='string'&&/^[a-zñ ]{0,60}$/i.test(stored)?stored:''}
 function pressed(k){const b=[...shell.querySelectorAll('[data-key]')].find(x=>x.dataset.key===k);if(!b)return;b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),95)}

 function isReady(){return !disposed&&!busy&&!s.pause&&s.phase==='blind'&&!!g.question&&now()>=g.wordAt&&now()<g.deadline&&!g.done&&!g.wait}
 function entry(){const el=$('#blind-entry');text(el,value||'Escribe aquí…');el.classList.toggle('empty',!value);el.classList.toggle('long-text',value.length>22);$('#blind-length').textContent=g.question&&now()>=g.wordAt?value.length+' / '+g.question.prompt.length+' caracteres':'';$('#blind-submit').disabled=!value.trim()||!isReady();}
 function setNotice(text,kind=''){notice=text;const el=$('#blind-feedback');if(el.textContent!==text)el.textContent=text;el.dataset.tone=kind;}
 function key(k){if(!isReady())return;pressed(k);Audio.sfx(k==='back'||k==='clear'?'blind-back':'blind-key');if(k==='back')value=value.slice(0,-1);else if(k==='clear')value='';else if(value.length<Math.max(30,(g.question?.prompt.length||0)+8))value+=k;setNotice('');persist();entry();}
 async function submit(){
  if(!isReady()||!value.trim())return;
  const id=g.question.id;busy=true;entry();setNotice('Comprobando…');
  try{await send({type:'blind',roundId:id,value});}
  catch(e){setNotice(e.message||'No se pudo enviar. Intenta de nuevo.','bad');}
  finally{busy=false;refresh();}
 }
 shell.querySelector('.blind-close').onclick=onExit;
 shell.querySelector('.blind-keyboard').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-key]');if(!b||e.button!==0)return;e.preventDefault();key(b.dataset.key)});
 shell.querySelector('.blind-keyboard').addEventListener('click',e=>{const b=e.target.closest('[data-key]');if(b&&e.detail===0)key(b.dataset.key)});
 $('#blind-submit').onclick=submit;
 window.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||document.querySelector('dialog[open]'))return;
  if(!isReady())return;
  if(e.key==='Enter'){if(e.target?.closest('.blind-key'))return;e.preventDefault();if(!e.repeat)submit();}
  else if(e.key==='Backspace'){e.preventDefault();key('back');}
  else if(/^[a-zñáéíóúü ]$/iu.test(e.key)){e.preventDefault();if(!e.repeat)key(e.key===' '?' ':blindNormalize(e.key));}
 },{signal:keys.signal});
 function board(){
  const signature=JSON.stringify([showAll,g.board]);
  if(signature===boardSig)return;boardSig=signature;
  const all=g.board||[],visible=showAll||all.length<=5?all:[...all.slice(0,5),...all.slice(5).filter(r=>r.id===s.me)];$('#blind-board-toggle').hidden=all.length<=5;$('#blind-board-toggle').textContent=showAll?'Ver menos':'Ver todos · '+all.length;$('#blind-board').innerHTML=visible.map(r=>{
   const p=s.players.find(p=>p.id===r.id);
   return `<div class="blind-rank ${r.id===s.me?'mine':''}"><span class="blind-place">${r.rank}</span>${avatarBadge(p?.look)}<div><b>${esc(r.name)}${r.id===s.me?' · tú':''}</b><small>${r.finish?'Meta · '+(r.elapsed/1000).toFixed(1)+' s':r.timedOut?'Tiempo agotado':r.done?'Terminado':r.connected?r.correct+'/5 aciertos':'Reconectando'}</small></div><strong>${pts(r.score)} pts</strong></div>`
  }).join('');
 }
 function finish(){
  if(renderedResult)return;renderedResult=true;game.hidden=true;wait.hidden=true;results.hidden=false;
  const mine=g.board.find(r=>r.id===s.me),solo=s.code==='SOLO',champ=g.board[0];
  const validLeader=g.variant==='rounds'?(g.rules!==2||champ?.correct>0):!!champ?.finish;
  const winner=solo?(s.settings.target!=null?mine.score>s.settings.target:mine.correct===5):g.variant==='race'?(g.rules===2?mine.finish>0&&mine.rank===1&&!mine.timedOut:mine.finish===1):validLeader&&mine.rank===1;
  const tied=validLeader&&!solo&&g.board.filter(r=>r.rank===1&&(g.variant==='rounds'||r.finish)).length>1;
  const title=solo?(s.settings.target!=null?(winner?'¡Superaste la marca!':mine.score===s.settings.target?'¡Igualaste la marca!':'¡A por la revancha!'):(winner?'¡Completaste los 5 retos!':'¡Desafío terminado!')):winner?(tied?'¡Empate en el primer lugar!':'¡Ganaste!'):'¡Partida terminada!';
  Audio.sfx(winner&&!tied?'blind-finish':'blind-done');
  results.innerHTML=`<div class="blind-result-card">
  <div class="blind-result-summary"><div class="blind-result-heading"><div class="blind-result-medal" aria-hidden="true">${winner?'🏆':'⌨'}</div><h2 id="blind-result-title" tabindex="-1">${title}</h2></div><div class="blind-final-score">${pts(mine.score)} <small>pts</small></div><p>${mine.correct}/5 aciertos · ${g.mistakes} intento${g.mistakes===1?'':'s'} incorrecto${g.mistakes===1?'':'s'}${!solo?(validLeader?' · Puesto '+mine.rank:' · Sin ganador'):''}${mine.elapsed!=null?' · '+(mine.elapsed/1000).toFixed(1)+' s':''}</p>${!solo&&!validLeader?'<p>'+(g.variant==='race'?'Nadie llegó a la meta.':'Nadie acertó un reto.')+'</p>':!solo&&!winner&&validLeader?(tied?'<p>Empate en el primer lugar.</p>':'<p>Ganó '+esc(champ.name)+'</p>'):''}
  ${metricsHTML(g.metrics)}</div>
  <div class="blind-result-actions"><button class="blind-submit" id="blind-share" data-action="dare">${solo?'Compartir desafío':'Compartir juego'}</button>
  ${solo||s.hostId===s.me?'<button class="btn btn-primary full" id="blind-replay">Jugar otra vez</button>':'<p>El anfitrión puede iniciar una revancha.</p>'}<button class="btn btn-outline full" id="blind-home">Salir</button></div>
  <div class="blind-result-detail"><h3>Tu partida · 5 retos</h3><div class="blind-recap">${g.rows.map(r=>`<div><span>${r.correct?'✓':'—'} ${esc(r.prompt)}</span><small>${r.correct?(r.elapsed/1000).toFixed(1)+' s':'Sin completar'}</small><b>+${pts(r.points)}</b></div>`).join('')}</div></div></div>`;
  shell.classList.add('blind-finished');shell.dataset.solo=String(solo);$('#blind-result-title').focus({preventScroll:true});window.scrollTo(0,0);
  if($('#blind-replay'))$('#blind-replay').onclick=async()=>{try{await send({type:'replay'})}catch(e){setNotice(e.message,'bad')}};
  $('#blind-home').onclick=onExit;
 }
 function refresh(){
  if(disposed)return;const t=now(),mine=g.board.find(r=>r.id===s.me);
  $('#blind-mode').textContent=(g.variant==='race'?'⚡ Reloj':'◈ Rondas')+(g.rules===2?' · '+(BLIND_DIFFICULTIES[g.difficulty]||'Normal'):'');const pb=$('#blind-pause');pb.hidden=s.code==='SOLO'||g.rules!==2||s.phase!=='blind'||g.done;pb.disabled=!!s.pause||!s.canPause||busy;
  $('#blind-score').textContent=pts(mine?.score)+' pts';$('#blind-streak').textContent='🔥 '+(s.players.find(p=>p.id===s.me)?.streak||0);
  root.querySelectorAll('[data-step]').forEach(el=>{const i=+el.dataset.step;const row=g.rows.find(r=>r.step===i);el.className=row?(row.correct?'hit':'miss'):i===(g.variant==='race'?g.step:g.round)?'current':'';});
  board();
  $('#blind-live').textContent=(s.code!=='SOLO'&&mine?'#'+mine.rank+'/'+g.board.length:'')+(g.metrics?.attempts?(s.code!=='SOLO'?' · ':'')+g.metrics.accuracy+'% precisión':'');
  if(s.phase==='results'){if(draftKey)storage.remove(draftKey);draftKey=null;value='';finish();return;}
  const next=g.question?.id||'';if(next!==query){if(draftKey)storage.remove(draftKey);query=next;draftKey=next?keyFor(next):null;value=restore(next);draftUnavailable=false;$('#blind-draft').hidden=true;setNotice('');}
  if(g.feedback){const signature=g.feedback.at+':'+g.feedback.step+':'+g.feedback.kind;if(signature!==lastFeedback){lastFeedback=signature;
    if(g.feedback.kind==='wrong'){Audio.sfx('blind-miss');setNotice('No coincide. Puedes corregir e intentar otra vez.','bad');}
    else {Audio.sfx('blind-success');setNotice('¡Correcto! +'+pts(g.feedback.points)+' puntos','good');}
  }}
  const countdown=t<g.wordAt;
  game.hidden=g.wait||g.done;wait.hidden=!(g.wait||g.done);
  if(g.wait||g.done){
    const latest=g.rows.at(-1);
    $('#blind-wait-title').textContent=g.done?'¡Llegaste a la meta!':'¡Palabra completada!';
    $('#blind-wait-desc').textContent=g.done?'Puesto '+mine.rank+' · Esperando los demás resultados.':(latest?.points?'+'+pts(latest.points)+' pts · ':'')+'Esperando a que todos terminen. '+g.board.filter(x=>x.step>g.round).length+'/'+g.board.length+' listos.';
  }else{
    $('#blind-label').textContent=countdown?'PREPÁRATE':(g.variant==='race'?'DESAFÍO '+(g.step+1)+' DE 5':'RONDA '+(g.round+1)+' DE 5');
    $('#blind-word').textContent=countdown?'':g.question?.prompt||'';$('.blind-target').classList.toggle('long-target',(g.question?.prompt.length||0)>22);
    $('#blind-sub').textContent=countdown?'Siguiente desafío en '+seconds(g.wordAt-t)+'…':g.question?'Localiza las letras sin verlas.':'Sincronizando desafío…';
    entry();
  }
  for(const b of shell.querySelectorAll('[data-key]'))b.disabled=!isReady();
 }
 function frame(){
  if(disposed)return;const t=s.pause?.at||now();const remain=s.phase==='results'?0:Math.min((g.variant==='race'?BLIND_RACE_MS:BLIND_ROUND_MS)/1000,seconds(g.deadline-t));
  $('#blind-clock').textContent=Math.floor(remain/60)+':'+String(remain%60).padStart(2,'0');$('#blind-timer-bar').style.width=Math.max(0,Math.min(1,(g.deadline-t)/(g.variant==='race'?BLIND_RACE_MS:BLIND_ROUND_MS)))*100+'%';
  $('.blind-clock').classList.toggle('urgent',remain<=10&&s.phase!=='results');
  if(s.pause){refresh();return}if(s.phase==='blind'&&t<g.wordAt){const count=seconds(g.wordAt-t);if(count!==lastCount){lastCount=count;Audio.sfx('count');refresh();}}
  else if(lastCount>=0){lastCount=-1;Audio.sfx('go');refresh();}
  if(s.phase==='blind'&&t>=g.deadline)refresh();
 }
 function update(state){s=state;g=s.blind;refresh();frame();}
 update(initial);window.scrollTo(0,0);const timer=setInterval(frame,100);
 return {update,destroy(){disposed=true;clearInterval(timer);persist();keys.abort();}};
}
