// Local, free name draws. All randomness comes from the device; no names,
// prizes or results are sent to any server.
import {esc} from './ui.mjs';

export const MAX_RAFFLE_PARTICIPANTS=1000;
export const MAX_RAFFLE_WINNERS=100;
const KEY='gamequiz-raffle-v1';
const MAX_LABEL=100;
const MAX_TEXT=50000;

function cleanLabel(value){return String(value).trim().replace(/[\s\u00a0]+/g,' ');}
function normalizedName(value){return cleanLabel(value).normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es');}

/** One person per non-empty line. Accents, case and repeated spaces do not
 * create an extra ticket. Keep the first spelling, with an explicit warning. */
export function parseRaffleNames(value){
 const names=[],duplicates=[],seen=new Set();let invalid=0;
 for(const line of String(value??'').slice(0,MAX_TEXT).split(/\r?\n|\r/)){
  const name=cleanLabel(line);if(!name)continue;
  if(name.length>MAX_LABEL){invalid++;continue;}
  const key=normalizedName(name);if(!key){invalid++;continue;}
  if(seen.has(key)){duplicates.push(name);continue;}
  seen.add(key);names.push(name);
 }
 return {names,duplicates,invalid};
}
export function parseRafflePrizes(value){
 const prizes=[],invalid=[];
 for(const line of String(value??'').slice(0,MAX_TEXT).split(/\r?\n|\r/)){
  const prize=cleanLabel(line);if(!prize)continue;
  if(prize.length>MAX_LABEL){invalid.push(prize);continue;}
  prizes.push(prize);
 }
 return {prizes,invalid};
}

/** Uniform integer [0,max): reject the incomplete interval at the end of
 * Uint32's range rather than simply modulo-reducing all values. */
export function raffleRandomIndex(max,random=globalThis.crypto){
 if(!Number.isSafeInteger(max)||max<1||max>2**32)throw new RangeError('Cantidad fuera de rango.');
 if(!random||typeof random.getRandomValues!=='function')throw new Error('Tu navegador no permite un sorteo seguro.');
 const limit=2**32-(2**32%max),buffer=new Uint32Array(1);
 do{random.getRandomValues(buffer)}while(buffer[0]>=limit);
 return buffer[0]%max;
}
export function drawRaffle(names,count,prizes=[],random=globalThis.crypto){
 if(!Array.isArray(names)||!Array.isArray(prizes)||names.length>MAX_RAFFLE_PARTICIPANTS||
    !Number.isInteger(count)||count<1||count>Math.min(names.length,MAX_RAFFLE_WINNERS))
  throw new RangeError('Elige una cantidad válida de ganadores.');
 if(names.some(n=>typeof n!=='string'||!cleanLabel(n)||cleanLabel(n).length>MAX_LABEL)||
    new Set(names.map(normalizedName)).size!==names.length||
    prizes.some(p=>typeof p!=='string'||!cleanLabel(p)||cleanLabel(p).length>MAX_LABEL))
  throw new Error('Revisa los nombres y premios antes de sortear.');
 const pool=[...names],results=[];
 // Partial Fisher–Yates. Every unique participant has the same probability
 // of being any ordered winner and can appear only once per draw.
 for(let i=0;i<count;i++){
  const j=i+raffleRandomIndex(pool.length-i,random);
  [pool[i],pool[j]]=[pool[j],pool[i]];
  results.push({position:i+1,name:pool[i],prize:prizes[i]??''});
 }
 return results;
}
export function raffleText(results){
 return ['Sorteo · GameQuiz',...results.map(r=>r.position+'. '+r.name+(r.prize?' · '+r.prize:''))].join('\n');
}
function csvCell(value){
 // Spreadsheet-safe, including formula and delimiter injection.
 let s=String(value);
 if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}
export function raffleCSV(results){
 return '\ufeff'+[['Puesto','Nombre','Premio'],...results.map(r=>[r.position,r.name,r.prize])].map(row=>row.map(csvCell).join(';')).join('\r\n');
}
function emptyDraft(){return {names:'',prizes:'',count:1,results:[]};}
function sanitizeDraft(raw){
 const draft=emptyDraft();
 if(!raw||typeof raw!=='object')return draft;
 draft.names=typeof raw.names==='string'?raw.names.slice(0,MAX_TEXT):'';
 draft.prizes=typeof raw.prizes==='string'?raw.prizes.slice(0,MAX_TEXT):'';
 draft.count=Number.isInteger(raw.count)&&raw.count>=1&&raw.count<=MAX_RAFFLE_WINNERS?raw.count:1;
 if(Array.isArray(raw.results)&&raw.results.length===draft.count){
  const pool=parseRaffleNames(draft.names).names,prizes=parseRafflePrizes(draft.prizes).prizes;
  const names=new Set(pool);
  if(raw.results.every((r,i)=>r&&r.position===i+1&&names.has(r.name)&&r.prize===(prizes[i]??''))&&
     new Set(raw.results.map(r=>r.name)).size===raw.results.length)
   draft.results=raw.results.map(r=>({position:r.position,name:r.name,prize:r.prize}));
 }
 return draft;
}
function readDraft(){
 try{return sanitizeDraft(JSON.parse(globalThis.localStorage.getItem(KEY)));}catch{return emptyDraft();}
}
function saveDraft(draft){try{globalThis.localStorage.setItem(KEY,JSON.stringify(draft));return true;}catch{return false;}}
function clearDraft(){try{globalThis.localStorage.removeItem(KEY);}catch{}}

function resultHTML(results){
 if(!results.length)return '<li class="raffle-empty">Cuando realices el sorteo, aquí aparecerán los ganadores.</li>';
 return results.map(r=>`<li class="raffle-winner"><span class="raffle-place" aria-label="Puesto ${r.position}">${r.position===1?'🏆':r.position}</span><span class="raffle-winner-copy"><strong>${esc(r.name)}</strong><small>${r.prize?esc(r.prize):'Ganador '+r.position}</small></span><span class="raffle-winner-mark" aria-hidden="true">✓</span></li>`).join('');
}
function drawPresentation(){
 return '<span class="raffle-ticket r-ticket-left" aria-hidden="true">★</span><span class="raffle-ticket r-ticket-mid" aria-hidden="true">✦</span><span class="raffle-ticket r-ticket-right" aria-hidden="true">★</span>';
}
function downloadCSV(results){
 const blob=new Blob([raffleCSV(results)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='GameQuiz-sorteo.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}

/** Mount inside Herramientas. Returned cleanup cancels a pending animation.
 * The actual selection is secure and saved as soon as the user starts it. */
export function renderRaffleTool(root,options={}){
 let draft=readDraft(),busy=false,timer=null,active=true;
 let results=draft.results;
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
     <div class="raffle-warning" id="raffle-validation" role="status" aria-live="polite" hidden></div>
     <button class="btn btn-primary full raffle-start" id="raffle-draw" type="submit"><span aria-hidden="true">🎉</span> Sortear ahora</button>
     <button class="raffle-text-button raffle-reset" id="raffle-reset" type="button">Borrar lista y resultados</button>
    </form>
   </div>
   <div class="raffle-results">
    <div class="raffle-stage" id="raffle-stage">
     <div class="raffle-stage-head"><span>GRAN SORTEO</span><span id="raffle-name-count">0 participantes</span></div>
     <div class="raffle-tickets" aria-hidden="true">${drawPresentation()}</div>
     <p class="raffle-stage-result" id="raffle-stage-result">¡Que decida el azar!</p>
     <p class="raffle-stage-caption" id="raffle-stage-caption">Cada participante tiene un solo boleto.</p>
    </div>
    <section class="raffle-result-card" aria-labelledby="raffle-result-title">
     <header class="raffle-result-header"><h3 id="raffle-result-title">Ganadores</h3><span id="raffle-winner-count">0 de 1</span></header>
     <ol class="raffle-winners" id="raffle-winners"></ol>
     <div class="raffle-export"><button class="btn btn-outline" id="raffle-copy" type="button" disabled>Copiar</button><button class="btn btn-outline" id="raffle-download" type="button" disabled>Descargar CSV</button></div>
    </section>
   </div>
  </div>
  <p class="raffle-status" id="raffle-status" role="status" aria-live="polite" aria-atomic="true"></p>
  <p class="raffle-privacy">🔒 Sorteo gratuito, sin pagos. Los nombres y resultados se guardan solo en este dispositivo. Comparte el resultado únicamente si lo deseas.</p>
 </section>`;
 const q=id=>root.querySelector('#'+id),panel=root.querySelector('.raffle-tool-card');
 const form=q('raffle-form'),names=q('raffle-names'),prizes=q('raffle-prizes'),count=q('raffle-count');
 const minus=q('raffle-minus'),plus=q('raffle-plus'),example=q('raffle-example'),reset=q('raffle-reset'),draw=q('raffle-draw');
 const stage=q('raffle-stage'),stageResult=q('raffle-stage-result'),stageCaption=q('raffle-stage-caption'),status=q('raffle-status');
 const validation=q('raffle-validation'),nameCount=q('raffle-name-count'),winnerCount=q('raffle-winner-count'),winners=q('raffle-winners'),copy=q('raffle-copy'),download=q('raffle-download');
 const isCurrent=()=>active&&root.contains(panel);
 names.value=draft.names;prizes.value=draft.prizes;count.value=String(draft.count);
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
 function persist(){
  draft={names:names.value.slice(0,MAX_TEXT),prizes:prizes.value.slice(0,MAX_TEXT),count:Math.max(1,Math.min(MAX_RAFFLE_WINNERS,Number.isInteger(Number(count.value))?Number(count.value):1)),results:[...results]};
  if(!saveDraft(draft))status.textContent='Tu navegador no permite guardar el borrador; puedes utilizar la herramienta igualmente.';
 }
 function change(){
  if(busy)return;
  if(results.length){results=[];status.textContent='Lista modificada. Realiza otro sorteo cuando estés listo.';}
  inspect();displayResults();persist();
 }
 names.oninput=prizes.oninput=count.oninput=change;
 minus.onclick=()=>{if(busy)return;count.value=String(Math.max(1,Number(count.value)-1));change();};
 plus.onclick=()=>{if(busy)return;const max=Math.max(1,Math.min(MAX_RAFFLE_WINNERS,parseRaffleNames(names.value).names.length));count.value=String(Math.min(max,(Number(count.value)||0)+1));change();};
 example.onclick=()=>{
  if(busy)return;
  if((names.value.trim()||prizes.value.trim())&&!globalThis.confirm?.('¿Reemplazar la lista actual por un ejemplo?'))return;
  names.value='Ana\nPedro\nCamila\nJavier\nPaz\nDiego';prizes.value='Caja de chocolates\nTazón personalizado';count.value='2';change();
 };
 function setBusy(value){
  busy=value;
  [names,prizes,count,example,reset].forEach(el=>el.disabled=value);
  stage.classList.toggle('raffle-drawing',value);stage.setAttribute('aria-busy',String(value));
  draw.innerHTML=value?'🎟️ Sorteando…':'<span aria-hidden="true">🎉</span> Sortear ahora';
  inspect();copy.disabled=download.disabled=value||!results.length;
 }
 function finish(next){
  timer=null;if(!isCurrent())return;
  results=next;setBusy(false);displayResults();
  status.textContent=next.length===1?'Ganador: '+next[0].name+'.':'Sorteo terminado: '+next.length+' ganadores distintos.';
  // The same result was already saved when the draw started.
 }
 form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const config=inspect();if(!config.valid)return;
  try{
   const next=drawRaffle(config.names,config.n,config.prizes,options.random??globalThis.crypto);
   results=next;persist(); // Navigating away won't discard a decided result.
   const reduced=options.reducedMotion??!!root.closest?.('.reduced');
   const prefersReduced=reduced||(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false);
   if(prefersReduced){finish(next);return;}
   setBusy(true);stage.classList.remove('raffle-revealed');stageResult.textContent='Mezclando los boletos…';stageCaption.textContent='Todos tienen las mismas oportunidades.';
   winners.innerHTML='<li class="raffle-empty">Preparando el resultado…</li>';winnerCount.textContent='—';status.textContent='Sorteando…';
   timer=setTimeout(()=>finish(next),1050);
  }catch(err){setBusy(false);status.textContent=err?.message??'No se pudo realizar el sorteo.';}
 };
 reset.onclick=()=>{
  if(busy)return;
  if((names.value.trim()||prizes.value.trim()||results.length)&&!globalThis.confirm?.('¿Borrar los nombres, premios y resultados de este dispositivo?'))return;
  names.value=prizes.value='';count.value='1';results=[];draft=emptyDraft();clearDraft();inspect();displayResults();status.textContent='Sorteo y borrador eliminados.';
 };
 copy.onclick=async()=>{
  if(busy||!results.length)return;
  const str=raffleText(results);let ok=false;
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(str);ok=true;}}catch{}
  if(!isCurrent())return;
  if(!ok){
   const area=document.createElement('textarea');area.className='input raffle-copy-fallback';area.value=str;area.readOnly=true;area.setAttribute('aria-label','Resultados para copiar');area.rows=4;status.after(area);area.focus();area.select();
   try{ok=!!document.execCommand?.('copy');}catch{}
   if(ok)area.remove();
  }
  status.textContent=ok?'Resultados copiados.':'Selecciona y copia los resultados manualmente.';
 };
 download.onclick=()=>{if(!busy&&results.length){downloadCSV(results);status.textContent='Archivo CSV descargado.';}};
 inspect();displayResults();
 return {destroy(){active=false;if(timer!==null)clearTimeout(timer);timer=null;}};
}
