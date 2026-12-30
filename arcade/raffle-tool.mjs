// Free name draws. Secure selection is independent of the visual mode.
import {esc} from './ui.mjs';

import {MAX_RAFFLE_PARTICIPANTS,MAX_RAFFLE_WINNERS,RAFFLE_STORAGE_KEY,RAFFLE_MODES,MAX_LABEL,MAX_TEXT,cleanLabel,normalizedName,parseRaffleNames,parseRafflePrizes,raffleRandomIndex,drawRaffle,raffleText,raffleCSV,emptyRaffleDraft,safeHistoryResults,sanitizeRaffleDraft} from './raffle-data.mjs';
export {MAX_RAFFLE_PARTICIPANTS,MAX_RAFFLE_WINNERS,RAFFLE_STORAGE_KEY,RAFFLE_MODES,MAX_LABEL,MAX_TEXT,cleanLabel,normalizedName,parseRaffleNames,parseRafflePrizes,raffleRandomIndex,drawRaffle,raffleText,raffleCSV,emptyRaffleDraft,safeHistoryResults,sanitizeRaffleDraft};
const KEY=RAFFLE_STORAGE_KEY;
const MODE_INFO={wheel:['🎡','Ruleta','Gira hacia el nombre ganador'],scratch:['✨','Raspa y gana','Destapa el premio con el dedo'],tombola:['🎟️','Tómbola','Mezcla los bolitos y saca uno'],race:['🏁','Carrera de esferas','Las esferas compiten hasta revelar un ganador']};
export function readRaffleDraft(){
 try{return sanitizeRaffleDraft(JSON.parse(globalThis.localStorage.getItem(KEY)));}catch{return emptyRaffleDraft();}
}
export function saveRaffleDraft(raw,{notify=true}={}){
 const draft=sanitizeRaffleDraft(raw);
 try{
  globalThis.localStorage.setItem(KEY,JSON.stringify(draft));
  if(notify&&globalThis.window?.dispatchEvent)window.dispatchEvent(new Event('gamequiz:raffle-updated'));
  return true;
 }catch{return false;}
}
// Display only a sample for large groups, never reducing the eligible pool.
export function raffleShowPlan(names,count,prizes,mode='wheel',random=globalThis.crypto,fast=false){
 if(!RAFFLE_MODES.includes(mode))throw Error('Modo de sorteo desconocido.');
 const results=drawRaffle(names,count,prizes,random),winner=results[0].name;
 const display=names.length<=12?[...names]:names.slice(0,11).concat(names.slice(11).includes(winner)?winner:names[11]);
 return {mode,results,display,winnerIndex:display.indexOf(winner),durationMs:fast?500:8000,sampled:display.length<names.length||(mode==='race'&&display.length>6)};
}
export function commitRaffleDraw(draft,plan,now=Date.now()){
 const d=sanitizeRaffleDraft(draft),results=plan.results;
 return sanitizeRaffleDraft({...d,mode:plan.mode,updatedAt:now,results,history:[{at:now,mode:plan.mode,results},...d.history].slice(0,12)});
}

function resultHTML(results){
 if(!results.length)return '<li class="raffle-empty">Cuando realices el sorteo, aquí aparecerán los ganadores.</li>';
 return results.map(r=>`<li class="raffle-winner"><span class="raffle-place" aria-label="Puesto ${r.position}">${r.position===1?'🏆':r.position}</span><span class="raffle-winner-copy"><strong>${esc(r.name)}</strong><small>${r.prize?esc(r.prize):'Ganador '+r.position}</small></span><span class="raffle-winner-mark" aria-hidden="true">✓</span></li>`).join('');
}
const COLORS=['#7b55e7','#e8b94a','#31b09e','#ed779a','#4f91dd','#ef9961','#884bc2','#5bc597','#c466d0','#5e7be0','#e5ca53','#d95c70'];
function drawPresentation(mode,plan=null){
 const labels=plan?.display||['A','B','C','D','E','F'],winner=plan?.winnerIndex??0,step=360/labels.length,duration=plan?.durationMs??8000;
 const dots=labels.map((name,i)=>`<span class="raffle-ball ${i===winner?'raffle-ball-winner':''}" style="--c:${COLORS[i%COLORS.length]};--i:${i};--x:${15+(i%4)*22}%;--y:${18+Math.floor(i/4)*26}%;--delay:${i*-.17}s"><b>${esc(name.slice(0,10))}</b></span>`).join('');
 if(mode==='wheel'){
  const gradient=labels.map((_,i)=>`${COLORS[i%COLORS.length]} ${i*step}deg ${(i+1)*step}deg`).join(',');
  return `<div class="raffle-wheel-scene" style="--duration:${duration}ms"><span class="raffle-wheel-pointer" aria-hidden="true"></span><div class="raffle-wheel-disc" style="--gradient:conic-gradient(from ${-step/2}deg,${gradient});--end:${1800-winner*step}deg">${labels.map((name,i)=>{const angle=i*step*Math.PI/180;return `<span class="raffle-wheel-label" style="left:${50+33*Math.sin(angle)}%;top:${50-33*Math.cos(angle)}%;--label-angle:${i*step}deg">${esc(name.length>15?name.slice(0,14)+'…':name)}</span>`}).join('')}<b class="raffle-wheel-hub">★</b></div></div>`;
 }
 if(mode==='scratch')return `<div class="raffle-scratch-scene"><div class="raffle-scratch-prize" aria-hidden="true"><small>PREMIO SORPRESA</small><b class="raffle-scratch-name">${plan?esc(plan.results[0].name):'¿?'}</b><span>${plan?esc(plan.results[0].prize||'¡Tenemos ganador!'):'Tu nombre ganador'}</span></div><canvas class="raffle-scratch-canvas" aria-label="Tarjeta para raspar"></canvas></div>`;
 if(mode==='tombola')return `<div class="raffle-tombola-scene"><div class="raffle-tombola-glass">${dots}</div><div class="raffle-tombola-base"><span>★</span><b>EXTRACCIÓN</b></div><div class="raffle-tombola-chute"></div></div>`;
 const runners=labels.length<=6?labels:[...labels.slice(0,5),labels.includes(labels[winner])&&winner>=5?labels[winner]:labels[5]],raceWinner=runners.indexOf(labels[winner]);
 return `<div class="raffle-race-scene"><div class="raffle-race-line">🏁 META</div>${runners.map((name,i)=>`<div class="raffle-lane"><span class="raffle-race-ball" style="--c:${COLORS[i]};--run:${i===raceWinner?'100%':60+(i%4)*8+'%'};--duration:${duration}ms"><b>${esc(name.slice(0,12))}</b></span></div>`).join('')}</div>`;
}
function celebrateHTML(){return Array.from({length:32},(_,i)=>`<i style="--x:${(i*37)%100}%;--delay:${(i%6)*.08}s;--conf:${COLORS[i%COLORS.length]};--spin:${(i%2?1:-1)*(180+i*24)}deg"></i>`).join('')}
function downloadCSV(results){
 const blob=new Blob([raffleCSV(results)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='GameQuiz-sorteo.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}

/** Mount inside Herramientas. Returned cleanup cancels a pending animation.
 * The actual selection is secure and saved as soon as the user starts it. */
export function renderRaffleTool(root,options={}){
 let draft=readRaffleDraft(),busy=false,timer=null,ticker=null,active=true,pendingCloud=false,activePlan=null,audioOn=false,accountEpoch=0;
 let results=draft.results,mode=draft.mode,fast=draft.fast;
 root.innerHTML=`<section class="raffle-tool-card" aria-labelledby="raffle-title">
  <header class="raffle-tool-header"><span class="raffle-icon" aria-hidden="true">🎟️</span><div><span class="raffle-kicker">UTILIDADES · GAMEQUIZ</span><h2 id="raffle-title">Sortea nombres y premios</h2><p>Elige ganadores distintos, con las mismas oportunidades para todos.</p></div><span class="raffle-offline">✓ Sin conexión</span></header>
  <div class="raffle-layout">
   <div class="raffle-settings">
    <form id="raffle-form" novalidate>
     <label class="raffle-label" for="raffle-names">1. Participantes</label>
     <textarea class="input raffle-input" id="raffle-names" rows="7" maxlength="${MAX_TEXT}" placeholder="Ej.: Ana&#10;Pedro&#10;Camila&#10;Javier"></textarea>
     <div class="raffle-small-row"><small>Un nombre por línea (hasta ${MAX_RAFFLE_PARTICIPANTS}).</small><button type="button" class="raffle-text-button" id="raffle-example">Ejemplo</button></div>
     <label class="raffle-label" for="raffle-count">2. Cantidad de ganadores</label>
     <div class="raffle-number"><button type="button" id="raffle-minus" aria-label="Restar un ganador">−</button><input type="number" id="raffle-count" class="input" min="1" max="${MAX_RAFFLE_WINNERS}" value="1" inputmode="numeric" step="1" aria-label="Cantidad de ganadores"><button type="button" id="raffle-plus" aria-label="Sumar un ganador">+</button></div>
     <label class="raffle-label" for="raffle-prizes">3. Premios <span>Opcional</span></label>
     <textarea class="input raffle-input raffle-prizes" id="raffle-prizes" rows="4" maxlength="${MAX_TEXT}" placeholder="Ej.: Caja de chocolates&#10;Tazón personalizado"></textarea>
     <small class="raffle-help">Un premio por línea, en el orden del sorteo.</small>
     <label class="raffle-label">4. Elige el espectáculo</label>
     <div class="raffle-modes" role="group" aria-label="Modo de sorteo">${RAFFLE_MODES.map(m=>`<button type="button" data-raffle-mode="${m}" aria-pressed="false"><span>${MODE_INFO[m][0]}</span><b>${MODE_INFO[m][1]}</b><small>${MODE_INFO[m][2]}</small></button>`).join('')}</div>
     <label class="raffle-quick"><input id="raffle-fast" type="checkbox"> Resultado rápido (sin espera)</label>
     <div class="raffle-warning" id="raffle-validation" role="status" aria-live="polite" hidden></div>
     <button class="btn btn-primary full raffle-start" id="raffle-draw" type="submit"><span aria-hidden="true">🎉</span> Sortear ahora</button>
     <button class="raffle-text-button raffle-reset" id="raffle-reset" type="button">Borrar lista y resultados</button>
    </form>
   </div>
   <div class="raffle-results">
    <div class="raffle-stage" id="raffle-stage">
     <div class="raffle-stage-head"><span>GRAN SORTEO</span><span id="raffle-name-count">0 participantes</span></div>
     <div class="raffle-show" id="raffle-show" aria-hidden="true"></div>
     <div class="raffle-confetti" aria-hidden="true"></div>
     <div class="raffle-progress" hidden id="raffle-progress"><span></span></div>
     <button class="raffle-reveal-button" id="raffle-reveal" type="button" hidden>Revelar resultado</button>
     <p class="raffle-stage-result" id="raffle-stage-result">¡Que decida el azar!</p>
     <p class="raffle-stage-caption" id="raffle-stage-caption">Cada participante tiene un solo boleto.</p>
    </div>
    <section class="raffle-result-card" aria-labelledby="raffle-result-title">
     <header class="raffle-result-header"><h3 id="raffle-result-title">Ganadores</h3><span id="raffle-winner-count">0 de 1</span></header>
     <ol class="raffle-winners" id="raffle-winners"></ol>
     <div class="raffle-export"><button class="btn btn-outline" id="raffle-copy" type="button" disabled>Copiar</button><button class="btn btn-outline" id="raffle-download" type="button" disabled>Descargar CSV</button></div>
    </section>
    <section class="raffle-result-card"><header class="raffle-result-header"><h3>Historial de sorteos</h3><span>Últimos 12</span></header><div id="raffle-history"></div></section>
   </div>
  </div>
  <p class="raffle-status" id="raffle-status" role="status" aria-live="polite" aria-atomic="true"></p>
  <div class="raffle-cloud-panel"><p id="raffle-cloud-status" role="status">Guardado en este dispositivo.</p><div id="raffle-cloud-conflict" hidden><b>Hay otra versión de tu lista en la nube.</b><p>Elige cuál conservar. La otra quedará como respaldo descargable en este dispositivo.</p><button type="button" id="raffle-keep-device" class="btn btn-outline">Conservar esta lista</button><button type="button" id="raffle-use-cloud" class="btn btn-primary">Cargar lista de la nube</button></div><button type="button" class="btn btn-outline" id="raffle-previous" hidden>Descargar versión anterior</button></div><p class="raffle-privacy">🔒 Sorteo gratuito, sin pagos. El resultado se decide y guarda antes de animar. El borrador queda en el dispositivo y, si tienes un perfil conectado, se sincroniza de forma privada. Comparte únicamente si lo deseas.</p>
 </section>`;
 const q=id=>root.querySelector('#'+id),panel=root.querySelector('.raffle-tool-card');
 const form=q('raffle-form'),names=q('raffle-names'),prizes=q('raffle-prizes'),count=q('raffle-count');
 const minus=q('raffle-minus'),plus=q('raffle-plus'),example=q('raffle-example'),reset=q('raffle-reset'),draw=q('raffle-draw');
 const stage=q('raffle-stage'),stageResult=q('raffle-stage-result'),stageCaption=q('raffle-stage-caption'),status=q('raffle-status');
 const show=q('raffle-show'),progress=q('raffle-progress'),reveal=q('raffle-reveal'),modeBtns=[...root.querySelectorAll('[data-raffle-mode]')],fastInput=q('raffle-fast'),history=q('raffle-history');
 const audio=()=>globalThis.window?.GameAudio;
 const validation=q('raffle-validation'),nameCount=q('raffle-name-count'),winnerCount=q('raffle-winner-count'),winners=q('raffle-winners'),copy=q('raffle-copy'),download=q('raffle-download');
 const isCurrent=()=>active&&root.contains(panel);
 names.value=draft.names;prizes.value=draft.prizes;count.value=String(draft.count);fastInput.checked=fast;
 function paintMode(){
  modeBtns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.raffleMode===mode)));
  show.innerHTML=drawPresentation(mode);stage.dataset.mode=mode;
 }
 function paintHistory(){
  history.innerHTML=draft.history.length?draft.history.map((h,i)=>`<details class="raffle-history-item"><summary><span>${MODE_INFO[h.mode][0]} ${esc(h.results[0].name)}${h.results.length>1?' y '+(h.results.length-1)+' más':''}</span><small>${new Date(h.at).toLocaleDateString('es-CL')}</small></summary><ol class="raffle-winners">${resultHTML(h.results)}</ol><button type="button" class="raffle-text-button" data-history="${i}">Descargar CSV</button></details>`).join(''):'<p class="raffle-empty">Todavía no hay sorteos guardados.</p>';
  history.querySelectorAll('[data-history]').forEach(b=>b.onclick=()=>downloadCSV(draft.history[Number(b.dataset.history)].results));
 }
 function displayResults(){
  winners.innerHTML=resultHTML(results);winnerCount.textContent=results.length+' de '+(Number(count.value)||1);
  copy.disabled=download.disabled=busy||!results.length;
  if(results.length){
   stage.classList.add('raffle-revealed');stageResult.textContent=results.length===1?results[0].name:'¡'+results.length+' ganadores!';
   stageCaption.textContent=results.length===1?(results[0].prize||'¡Tenemos ganador!'):'Todos distintos y seleccionados al azar.';
  }else{
   stage.classList.remove('raffle-revealed');stageResult.textContent='¡Que decida el azar!';stageCaption.textContent='Cada participante tiene un solo boleto.';
  }
 }
 function inspect(){
  const parsed=parseRaffleNames(names.value),p=parseRafflePrizes(prizes.value),n=Number(count.value),messages=[];
  if(parsed.duplicates.length)messages.push(parsed.duplicates.length+' nombre(s) repetido(s) ignorado(s). Se consideran iguales los nombres con cambios de mayúsculas, tildes o espacios. Añade un apellido o identificador para distinguir a personas distintas.');
  if(parsed.invalid||p.invalid.length)messages.push('Los nombres y premios deben tener hasta '+MAX_LABEL+' caracteres por línea.');
  if(parsed.names.length>MAX_RAFFLE_PARTICIPANTS)messages.push('El máximo es '+MAX_RAFFLE_PARTICIPANTS+' participantes.');
  if(!Number.isInteger(n)||n<1||n>MAX_RAFFLE_WINNERS)messages.push('Elige entre 1 y '+MAX_RAFFLE_WINNERS+' ganadores.');
  else if(parsed.names.length&&n>parsed.names.length)messages.push('No hay suficientes participantes diferentes para elegir '+n+' ganadores.');
  if(p.prizes.length>MAX_RAFFLE_WINNERS)messages.push('El máximo es '+MAX_RAFFLE_WINNERS+' premios.');
  else if(Number.isInteger(n)&&n>0&&p.prizes.length>n)messages.push('Se entregarán los primeros '+n+' premios, según la cantidad de ganadores.');
  const valid=parsed.names.length>0&&parsed.names.length<=MAX_RAFFLE_PARTICIPANTS&&!parsed.invalid&&!p.invalid.length&&p.prizes.length<=MAX_RAFFLE_WINNERS&&Number.isInteger(n)&&n>=1&&n<=Math.min(parsed.names.length,MAX_RAFFLE_WINNERS);
  nameCount.textContent=parsed.names.length+' participante'+(parsed.names.length===1?'':'s');
  validation.textContent=messages.join(' ');validation.hidden=!messages.length;
  validation.classList.toggle('raffle-invalid',!valid&&(parsed.names.length>0||parsed.invalid>0||p.invalid.length>0));
  draw.disabled=busy||!valid;
  minus.disabled=busy||!Number.isInteger(n)||n<=1;
  plus.disabled=busy||(Number.isInteger(n)&&n>=Math.min(MAX_RAFFLE_WINNERS,Math.max(1,parsed.names.length)));
  return {valid,n,names:parsed.names,prizes:p.prizes};
 }
 function snapshot(){return {names:names.value.slice(0,MAX_TEXT),prizes:prizes.value.slice(0,MAX_TEXT),count:Math.max(1,Math.min(MAX_RAFFLE_WINNERS,Number.isInteger(Number(count.value))?Number(count.value):1)),results:[...results],mode,fast,updatedAt:Math.max(Date.now(),draft.updatedAt+1),history:draft.history};}
 function persist(){
  draft=sanitizeRaffleDraft(snapshot());
  if(!saveRaffleDraft(draft))status.textContent='Tu navegador no permite guardar el borrador; puedes utilizar la herramienta igualmente.';
 }
 function change(){
  if(busy)return;
  if(results.length){results=[];status.textContent='Lista modificada. Realiza otro sorteo cuando estés listo.';}
  inspect();displayResults();persist();
 }
 names.oninput=prizes.oninput=count.oninput=change;
 modeBtns.forEach(b=>b.onclick=()=>{if(busy)return;mode=b.dataset.raffleMode;audio()?.sfx('tap');paintMode();persist();});
 fastInput.onchange=()=>{if(busy)return;fast=fastInput.checked;persist();};
 minus.onclick=()=>{if(busy)return;count.value=String(Math.max(1,Number(count.value)-1));change();};
 plus.onclick=()=>{if(busy)return;const max=Math.max(1,Math.min(MAX_RAFFLE_WINNERS,parseRaffleNames(names.value).names.length));count.value=String(Math.min(max,(Number(count.value)||0)+1));change();};
 example.onclick=()=>{
  if(busy)return;
  if((names.value.trim()||prizes.value.trim())&&!globalThis.confirm?.('¿Reemplazar la lista actual por un ejemplo?'))return;
  names.value='Ana\nPedro\nCamila\nJavier\nPaz\nDiego';prizes.value='Caja de chocolates\nTazón personalizado';count.value='2';change();
 };
 function setBusy(value){
  busy=value;
  [names,prizes,count,example,reset,fastInput,...modeBtns].forEach(el=>el.disabled=value);
  stage.classList.toggle('raffle-drawing',value);stage.setAttribute('aria-busy',String(value));
  draw.innerHTML=value?'🎟️ Sorteando…':'<span aria-hidden="true">🎉</span> Sortear ahora';
  inspect();copy.disabled=download.disabled=value||!results.length;
 }
 function stopShowAudio(){
  if(audioOn){audio()?.stop?.();audioOn=false;}
 }
 function finish(){
  if(!busy||!activePlan)return;
  clearTimeout(timer);clearInterval(ticker);timer=ticker=null;
  const next=activePlan.results;activePlan=null;stopShowAudio();
  if(!isCurrent())return;
  results=next;setBusy(false);displayResults();paintHistory();progress.hidden=true;reveal.hidden=true;
  stage.querySelector('.raffle-confetti').innerHTML=celebrateHTML();audio()?.sfx('win');audio()?.prize?.();
  status.textContent=next.length===1?'Ganador: '+next[0].name+'.':'Sorteo terminado: '+next.length+' ganadores distintos.';
  if(pendingCloud)syncFromCloud();
 }
 function scratchSetup(){
  const canvas=show.querySelector('canvas');if(!canvas)return;
  const rect=canvas.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height));
  canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return;
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#aab3c8');g.addColorStop(.45,'#e4e8f1');g.addColorStop(1,'#8192ad');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#526681';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText('RASPA AQUÍ',w/2,h/2);ctx.globalCompositeOperation='destination-out';
  let pressing=false,marks=0;
  const erase=e=>{if(!busy||!pressing)return;const r=canvas.getBoundingClientRect();ctx.beginPath();ctx.arc((e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height,23,0,Math.PI*2);ctx.fill();if(++marks%5===0){const data=ctx.getImageData(0,0,w,h).data;let total=0,clear=0;for(let i=3;i<data.length;i+=4*16){total++;if(data[i]<20)clear++;}if(clear/total>.55)finish();}};
  canvas.onpointerdown=e=>{pressing=true;canvas.setPointerCapture?.(e.pointerId);erase(e)};
  canvas.onpointermove=erase;canvas.onpointerup=canvas.onpointercancel=()=>{pressing=false};
 }
 reveal.onclick=()=>finish();
 form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const config=inspect();if(!config.valid)return;
  try{
   activePlan=raffleShowPlan(config.names,config.n,config.prizes,mode,options.random??globalThis.crypto,fast);
   const nextDraft=commitRaffleDraw(snapshot(),activePlan,Math.max(Date.now(),draft.updatedAt+1));
   if(!saveRaffleDraft(nextDraft))throw Error('No pudimos guardar el resultado de forma segura. Revisa el almacenamiento del navegador antes de sortear.');
   draft=nextDraft;results=draft.results;
   const reduced=options.reducedMotion??!!root.closest?.('.reduced');
   const prefersReduced=reduced||(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false);
   setBusy(true);stage.classList.remove('raffle-revealed');stage.querySelector('.raffle-confetti').innerHTML='';
   show.innerHTML=drawPresentation(mode,activePlan);stageResult.textContent=mode==='scratch'?'Raspa el recuadro…':'Preparando la gran revelación…';
   stageCaption.textContent=activePlan.sampled?'La animación muestra una muestra; todos participan en el sorteo.':'Resultado seguro y ya guardado.';
   winners.innerHTML='<li class="raffle-empty">Preparando el resultado…</li>';winnerCount.textContent='—';status.textContent='Sorteando…';
   if(prefersReduced){finish();return}
   if(globalThis.matchMedia?.('(max-width: 740px)').matches)stage.scrollIntoView?.({block:'center',behavior:'smooth'});
   const api=audio();api?.unlock?.();api?.sfx('count');
   if(!fast){api?.setScene('raffle-show');audioOn=true;}
   reveal.hidden=fast;progress.hidden=fast;progress.querySelector('span').style.animationDuration=activePlan.durationMs+'ms';
   if(mode==='scratch'&&!fast)scratchSetup();
   const started=Date.now();ticker=setInterval(()=>{if(!isCurrent()||!activePlan)return;const seconds=Math.ceil((activePlan.durationMs-(Date.now()-started))/1000);if(seconds>0&&seconds<=3){stageResult.textContent='¡'+seconds+'!';api?.sfx('count');}},1000);
   timer=setTimeout(finish,activePlan.durationMs);
  }catch(err){activePlan=null;stopShowAudio();setBusy(false);status.textContent=err?.message??'No se pudo realizar el sorteo.';}
 };
 reset.onclick=()=>{
  if(busy)return;
  if((names.value.trim()||prizes.value.trim()||results.length)&&!globalThis.confirm?.('¿Borrar los nombres, premios, resultados y el historial guardado?'))return;
  names.value=prizes.value='';count.value='1';results=[];const stamp=Math.max(Date.now(),draft.updatedAt+1);draft={...emptyRaffleDraft(),updatedAt:stamp};mode=draft.mode;fast=false;fastInput.checked=false;saveRaffleDraft(draft);paintMode();paintHistory();inspect();displayResults();status.textContent='Sorteo y borrador eliminados.';
 };
 copy.onclick=async()=>{
  if(busy||!results.length)return;
  const str=raffleText(results),ownEpoch=accountEpoch;let ok=false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(str);ok=true;}}catch{}
  if(!isCurrent()||ownEpoch!==accountEpoch)return;
  if(!ok){
   const area=document.createElement('textarea');area.className='input raffle-copy-fallback';area.value=str;area.readOnly=true;area.setAttribute('aria-label','Resultados para copiar');area.rows=4;status.after(area);area.focus();area.select();
   try{ok=!!document.execCommand?.('copy');}catch{}
   if(ok)area.remove();
  }
  status.textContent=ok?'Resultados copiados.':'Selecciona y copia los resultados manualmente.';
 };
 download.onclick=()=>{if(!busy&&results.length){downloadCSV(results);status.textContent='Archivo CSV descargado.';}};
 function editing(){return [names,prizes,count].includes(root.ownerDocument?.activeElement);}
 function syncFromCloud(event){
  const force=event?.detail?.force===true;
  if(!force&&(busy||editing())){pendingCloud=true;status.textContent='Hay una actualización privada pendiente. Se comprobará al terminar el sorteo o la edición.';return;}
  if(force){accountEpoch++;clearTimeout(timer);clearInterval(ticker);timer=ticker=null;activePlan=null;stopShowAudio();setBusy(false);progress.hidden=reveal.hidden=true;stage.querySelector('.raffle-confetti').innerHTML='';status.textContent='';root.querySelectorAll('.raffle-copy-fallback').forEach(el=>el.remove());}
  const incoming=readRaffleDraft();if(!force&&incoming.updatedAt<draft.updatedAt){pendingCloud=false;status.textContent='Tus cambios locales son más recientes.';return;}
  draft=incoming;results=draft.results;mode=draft.mode;fast=draft.fast;names.value=draft.names;prizes.value=draft.prizes;count.value=String(draft.count);fastInput.checked=fast;
  paintMode();paintHistory();inspect();displayResults();pendingCloud=false;
 }
 const onBlur=()=>{if(pendingCloud)setTimeout(()=>isCurrent()&&syncFromCloud(),0);};
 [names,prizes,count].forEach(el=>el.addEventListener('blur',onBlur));
 const cloudLabels={local:'Guardado en este dispositivo. Crea un perfil si quieres recuperarlo desde otro equipo.',connecting:'Consultando tu respaldo privado…',syncing:'Guardando en tu perfil privado…',pending:'Guardado en el teléfono; respaldo en línea pendiente.',synced:'✓ Guardado en tu teléfono y tu perfil privado.',offline:'Sin internet: se guarda en el teléfono y se sincronizará al volver.',login:'Tu sesión terminó. Inicia sesión para sincronizar.',conflict:'Hay dos versiones distintas de la lista.'};
 const cloudStatus=e=>{if(!active)return;const detail=e?.detail||{};q('raffle-cloud-status').textContent=cloudLabels[detail.status]||cloudLabels.local;q('raffle-cloud-conflict').hidden=detail.status!=='conflict';q('raffle-previous').hidden=!detail.hasPrevious};
 q('raffle-keep-device').onclick=()=>{if(!busy&&!editing())window.dispatchEvent(new CustomEvent('gamequiz:raffle-resolve',{detail:{choice:'local'}}))};
 q('raffle-use-cloud').onclick=()=>{if(!busy)window.dispatchEvent(new CustomEvent('gamequiz:raffle-resolve',{detail:{choice:'cloud'}}))};
 q('raffle-previous').onclick=()=>window.dispatchEvent(new Event('gamequiz:raffle-backup-previous'));
 globalThis.window?.addEventListener('gamequiz:raffle-cloud-updated',syncFromCloud);
 globalThis.window?.addEventListener('gamequiz:raffle-sync-status',cloudStatus);
 globalThis.window?.dispatchEvent(new Event('gamequiz:raffle-opened'));
 paintMode();paintHistory();inspect();displayResults();
 return {destroy(){active=false;clearTimeout(timer);clearInterval(ticker);timer=ticker=null;stopShowAudio();audio()?.stop?.();globalThis.window?.removeEventListener('gamequiz:raffle-cloud-updated',syncFromCloud);globalThis.window?.removeEventListener('gamequiz:raffle-sync-status',cloudStatus);}};
}
