import {avatarThumbnail} from './characters.mjs'
import {Audio} from './audio.mjs'
import {esc} from './ui.mjs'

const number=n=>(Number(n)||0).toLocaleString('es-CL')
const secs=ms=>Math.max(0,Math.ceil(ms/1000))
const img=(p,cls='')=>`<img class="${cls}" src="${avatarThumbnail(p?.look)}" alt="" aria-hidden="true" loading="lazy">`
const person=(g,id)=>g.players.find(p=>p.id===id)
const themeIcons={animales:'🐾',comida:'🍎',letras:'🔤',numeros:'🔢',formas:'🔷',caras:'😎',emoji:'🔎'}
const difficultyNames=['Novato','Explorador','Experto','Ojos de águila']
const progressDots=(n,total)=>Array.from({length:total},(_,i)=>`<i class="${i<n?'filled':i===n?'current':''}"></i>`).join('')
export function socialRushView(root,initial,{id,send,now=Date.now,reduced=false}={}){
 let state=initial,disposed=false,busy=false,lastSeen='',boardSig='',voteSig='',rankingSig='',nextAllowed=0,keyboard=false;
 const $=q=>root.querySelector(q),ac=new AbortController();
 root.innerHTML=`<section class="rush-social ${state.mode==='vote'?'rush-vote':'rush-odd'} ${reduced?'rush-social-reduced':''}">
  <div class="rush-social-kicker"><span>${state.mode==='odd'?'👀':'💭'}</span><span>${state.mode==='odd'?'MIRADA DE LINCE':'LA PANDILLA DECIDE'}</span></div>
  <h2 class="rush-social-title">${state.mode==='odd'?'Encuentra al diferente':'¿Quién es más probable?'}</h2>
  <div class="rush-social-sub" id="rush-social-sub"></div>
  <div class="rush-social-metrics">${state.mode==='odd'?'<div><small>Puntos</small><b id="rs-score">0</b></div><div><small>Racha</small><b id="rs-streak">🔥 0</b></div><div><small>Aciertos</small><b id="rs-hits">0</b></div>':'<div><small>Pregunta</small><b id="rs-round">—</b></div><div><small>Tiempo</small><b id="rs-time">—</b></div><div><small>Votos</small><b id="rs-votes">0</b></div>'}</div>
  <div class="rush-social-progress" aria-hidden="true"><i></i></div>
  <div id="rs-stage" class="rush-social-stage"></div>
  <div class="rush-social-panel" id="rs-panel"></div>
  <div class="rush-social-feedback" id="rs-feedback" role="status" aria-live="polite"></div>
  <div class="rush-social-ranking" id="rs-ranking"></div>
 </section>`;
 const panel=$('#rs-panel'),feedback=$('#rs-feedback');
 const tell=(message,tone='')=>{if(disposed)return;feedback.textContent=message;feedback.dataset.tone=tone}
 const mine=()=>person(state,id);
 function canPick(){
  return !disposed&&!busy&&!state.finished&&state.board&&now()>=state.startAt&&now()<state.endAt&&now()>=Math.max(state.my?.readyAt||0,nextAllowed);
 }
 function canVote(){
  return !disposed&&!busy&&!state.finished&&state.vote?.stage==='vote'&&!state.vote.myTarget&&now()>=state.vote.at&&now()<state.vote.voteEnds;
 }
 function controls(){
  if(disposed)return;
  panel.querySelectorAll('[data-pick]').forEach(b=>{const blocked=!canPick();b.setAttribute('aria-disabled',String(blocked));b.classList.toggle('locked',blocked)});
  panel.querySelectorAll('[data-target]').forEach(b=>{b.setAttribute('aria-disabled',String(!canVote()));b.classList.toggle('locked',!canVote())});
 }
 function paintFeedback(){
  if(state.mode!=='odd')return;
  const last=state.my?.last;
  if(!last)return;
  const sig=last.at+':'+last.board+':'+last.index;
  if(sig===lastSeen)return;
  lastSeen=sig;
  if(last.kind==='correct'){
   Audio.sfx('correct');const streak=mine()?.streak||0;
   const phrase=last.bonus?'¡Ficha dorada!':streak>=6?'¡Imparable!':streak>=3?'¡Combo!':'¡Lo encontraste!';
   tell(`${phrase} +${number(last.points)} puntos${streak>=3?' · ×'+streak+' racha':''}`,'good');
   feedback.classList.remove('pop');void feedback.offsetWidth;feedback.classList.add('pop');
   if(last.bonus||streak%3===0){panel.classList.remove('celebrate');void panel.offsetWidth;panel.classList.add('celebrate');}
  }
  else if(last.kind==='wrong'){Audio.sfx('wrong');tell('¡Casi! −40 puntos y pierdes tu racha.','bad')}
 }
 function paintRanking(){
  if(state.mode!=='odd')return;
  const players=state.players.filter(p=>!p.left).slice().sort((a,b)=>b.score-a.score||b.correct-a.correct||a.name.localeCompare(b.name,'es'));
  const shown=players.slice(0,4),p=mine();if(p&&!shown.some(q=>q.id===p.id))shown.push(p);
  const signature=JSON.stringify(shown.map(q=>[q.id,q.score,q.correct]));
  if(signature===rankingSig)return;rankingSig=signature;
  $('#rs-ranking').innerHTML=state.players.length>1?`<h3>🏆 Marcador en vivo</h3><div class="rush-social-rank-list">${shown.map(q=>`<div class="rush-social-rank ${q.id===id?'mine':''}"><span>#${players.indexOf(q)+1}</span>${img(q)}<strong>${esc(q.name)}${q.id===id?' · tú':''}</strong><b>${number(q.score)}</b></div>`).join('')}</div>`:'';
 }
 function odd(){
  const b=state.board,p=mine();$('#rs-score').textContent=number(p?.score);$('#rs-streak').textContent='🔥 '+number(p?.streak);$('#rs-hits').textContent=number(p?.correct);
  const level=Math.max(0,Math.min(3,(b?.size||3)-3)),stage=$('#rs-stage'),cycle=(b?.board||0)%5;
  const stageSig=level+':'+cycle;
  if(stage.dataset.sig!==stageSig){stage.dataset.sig=stageSig;stage.innerHTML=`<div><b>${difficultyNames[level]}</b><small> · Nivel ${level+1}/4</small></div><div class="rush-bonus-steps" aria-label="Progreso hacia el reto doble">${progressDots(cycle,5)}<span>×2</span></div>`;}
  $('#rush-social-sub').textContent='Toca la única ficha que no es igual. Encadena aciertos, pero no te apures demasiado.';
  const sig=b?b.board+':'+b.size+':'+b.theme:'wait';
  if(sig!==boardSig){
   const focused=panel.contains(document.activeElement);boardSig=sig;
   if(!b){panel.innerHTML='<div class="rush-social-idle"><span>🔎</span><b>¡A buscar!</b><p>La cuadrícula aparecerá al iniciar.</p></div>'}
   else{
    const theme=Object.hasOwn(themeIcons,b.theme)?b.theme:'emoji';
    panel.classList.toggle('bonus-board',!!b.bonus);
    panel.innerHTML=`<div class="rush-odd-top"><b>RETO ${b.board+1}</b><span>${b.size} × ${b.size}</span></div>
      <div class="rush-odd-theme"><span>${themeIcons[theme]} ${esc(b.label||'Figuras')}</span>${b.bonus?'<b class="rush-bonus-badge">⭐ PUNTOS DOBLES</b>':''}</div>
      <div class="rush-odd-grid rush-odd-${theme}" style="--cols:${b.size}" role="group" aria-label="Tablero de fichas">${b.tiles.map((tile,i)=>`<button type="button" class="rush-odd-tile" aria-label="Ficha ${i+1}: ${esc(tile)}" data-pick="${i}" tabindex="${i===0?'0':'-1'}"><span>${esc(tile)}</span></button>`).join('')}</div>`;
    if(focused&&keyboard)panel.querySelector('[data-pick]')?.focus({preventScroll:true});
   }
  }
  const last=state.my?.last;
  // Highlight only a missed tile on the still-current puzzle. Never mark a
  // correct tile in the next grid or leak the answer through styling.
  panel.querySelectorAll('[data-pick]').forEach(btn=>btn.classList.toggle('miss',last?.kind==='wrong'&&last.board===b?.board&&last.index===+btn.dataset.pick&&now()<last.at+650));
  paintFeedback();paintRanking();controls();
 }
 function vote(){
  const v=state.vote,active=state.players.filter(p=>!p.left);
  $('#rush-social-sub').textContent=state.solo?'Modo práctica con avatares simulados. Las decisiones de los bots son ficticias.':'Rían juntos: elige a una persona. Las votaciones se revelan en conjunto, sin mostrar quién votó por quién.';
  $('#rs-round').textContent=v?(v.round+1)+'/'+v.total:'—';
  $('#rs-votes').textContent=(v?.submitted??0)+'/'+active.length;
  $('#rs-time').textContent=v?secs((v.stage==='vote'?v.voteEnds:v.end)-now())+' s':'—';
  const stage=$('#rs-stage'),stageSig=(v?.round??-1)+':'+(v?.stage||'wait');
  if(stage.dataset.sig!==stageSig){stage.dataset.sig=stageSig;stage.innerHTML=`<div><b>${v?.stage==='reveal'?'¡Revelación!':'🔒 Voto secreto'}</b><small> · ${v?.stage==='reveal'?'En breve la siguiente':'Nadie verá tu elección'}</small></div><div class="rush-round-steps">${progressDots(v?.round??-1,v?.total||4)}</div>`;}
  const sig=JSON.stringify([v?.round,v?.stage,v?.myTarget,v?.counts,active.map(p=>p.id)]);
  if(sig!==voteSig){
   voteSig=sig;
   if(!v){panel.innerHTML='<div class="rush-social-idle"><span>💭</span><b>¡Elige a alguien!</b><p>Esperando la primera pregunta.</p></div>'}
   else if(v.stage==='vote'){
    panel.innerHTML=`<article class="rush-vote-prompt"><small><span>${esc(v.icon||'💭')} ${esc(v.label||'La pandilla')}</span><span>VOTACIÓN SECRETA</span></small><h3>${esc(v.prompt)}</h3></article>
    <div class="rush-vote-grid" role="group" aria-label="Candidatos">${active.map(p=>`<button type="button" data-target="${esc(p.id)}" class="rush-vote-person ${v.myTarget===p.id?'voted':''}" aria-pressed="${v.myTarget===p.id}">${img(p)}<strong>${esc(p.name)}${p.id===id?' · tú':''}</strong><span>${v.myTarget===p.id?'✓ Tu voto':'Elegir'}</span></button>`).join('')}</div>
    <p class="rush-vote-private">🔒 ${v.myTarget?'Tu voto se guardó de forma privada.':'Sólo se mostrarán los votos totales.'}</p>`;
    tell(v.myTarget?'¡Voto guardado! Ahora espera la revelación.':'Elige a quien mejor le queda la descripción.','');
   }else{
    const leaders=(v.leaders||[]).map(i=>person(state,i)).filter(Boolean);
    panel.innerHTML=`<article class="rush-vote-prompt"><small><span>${esc(v.icon||'💭')} ${esc(v.label||'La pandilla')}</span><span>RESULTADO</span></small><h3>${esc(v.prompt)}</h3></article>
     <div class="rush-vote-reveal"><span class="rush-vote-medal">${leaders.length?'✨':'💭'}</span><b>${leaders.length>1?'¡Hubo empate!':leaders.length?'¡La pandilla eligió!':'Sin votos esta vez'}</b>
      <div class="rush-vote-leaders">${leaders.map(p=>`<div>${img(p)}<strong>${esc(p.name)}${p.id===id?' · tú':''}</strong><small>${(v.counts||[]).find(c=>c.id===p.id)?.count||0} votos</small></div>`).join('')}</div></div>
      <div class="rush-vote-results">${(v.counts||[]).filter(x=>x.count>0).map(x=>{const p=person(state,x.id);return `<div><label>${esc(p?.name||'Jugador')}<b>${x.count} ${x.count===1?'voto':'votos'}</b></label><i style="--vote:${Math.round(x.count/Math.max(1,v.submitted)*100)}%"></i></div>`}).join('')}</div>`;
    tell(v.round+1===v.total?'¡Última revelación!':'¡La siguiente pregunta ya viene!','good');Audio.sfx('correct');
   }
  }
  controls();
 }
 function draw(){
  if(disposed)return;
  if(state.mode==='odd')odd();else vote();
 }
 async function pick(b){
  if(!canPick())return;
  const current=state.board.board,index=+b.dataset.pick;
  busy=true;nextAllowed=now()+180;controls();Audio.sfx('tap');
  try{await send({kind:'pick',board:current,index})}catch(e){tell(e?.message||'No se pudo enviar tu ficha.','bad')}
  finally{busy=false;draw();}
 }
 async function choose(b){
  if(!canVote())return;
  busy=true;controls();Audio.sfx('tap');
  try{await send({kind:'vote',round:state.vote.round,targetId:b.dataset.target})}catch(e){tell(e?.message||'No se pudo guardar tu voto.','bad')}
  finally{busy=false;draw();}
 }
 panel.addEventListener('pointerdown',()=>{keyboard=false},{signal:ac.signal});
 panel.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-pick'))pick(b);
  if(b.hasAttribute('data-target'))choose(b);
 },{signal:ac.signal});
 panel.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' ')keyboard=true;
  const b=e.target.closest('[data-pick]');
  if(!b||!state.board)return;
  const i=+b.dataset.pick,n=state.board.size,delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[e.key];
  if(!delta)return;e.preventDefault();keyboard=true;
  let at=(i+delta+n*n)%(n*n);
  const next=panel.querySelector('[data-pick="'+at+'"]');if(next){b.tabIndex=-1;next.tabIndex=0;next.focus({preventScroll:true})}
 },{signal:ac.signal});
 function timer(){
  if(disposed)return;
  const v=state.vote,at=state.mode==='vote'&&v?v.at:state.startAt,end=state.mode==='vote'&&v?(v.stage==='vote'?v.voteEnds:v.end):state.endAt;
  $('.rush-social-progress i').style.width=Math.max(0,Math.min(100,(end-now())/Math.max(1,end-at)*100))+'%';
  if(state.mode==='vote'&&v){const left=secs(end-now());$('#rs-time').textContent=left+' s';$('.rush-social-metrics').classList.toggle('rush-vote-urgent',v.stage==='vote'&&left<=3);}
  if(state.mode==='odd'){const b=state.board,last=state.my?.last;panel.querySelectorAll('[data-pick]').forEach(btn=>btn.classList.toggle('miss',last?.kind==='wrong'&&last.board===b?.board&&last.index===+btn.dataset.pick&&now()<last.at+650))}
  controls();
 }
 draw();timer();const interval=setInterval(timer,150);
 return {update(g){if(disposed||!g)return;state=g;draw();timer()},destroy(){disposed=true;clearInterval(interval);ac.abort();root.innerHTML=''}};
}
