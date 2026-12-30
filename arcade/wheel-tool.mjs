import {esc} from './ui.mjs';

export const MAX_WHEEL_OPTIONS=24;
export const MAX_WHEEL_LABEL=48;
const HISTORY_LIMIT=20;
const STORAGE_KEY='gq-wheel-tool-v1';
const DEFAULT_OPTIONS=['Pizza','Sushi','Hamburguesas','Tacos','Empanadas','Completo'];
const COLORS=['#6448d4','#e7467a','#178d82','#e78624','#3d72c7','#b04ab9','#29668b','#d34849','#3d9c53','#5261df','#b95f23','#267d91'];
const PRESETS={comida:DEFAULT_OPTIONS,actividad:['Película','Juegos de mesa','Paseo','Karaoke','Cocinar','Videojuegos'],turnos:['Jugador 1','Jugador 2','Jugador 3','Jugador 4']};
const normalized=value=>value.normalize('NFC').toLocaleLowerCase('es').trim();
const truncate=(value,max)=>{const chars=[...value];return chars.length>max?chars.slice(0,max-1).join('')+'…':value};
export function parseWheelEntries(raw){
 const input=Array.isArray(raw)?raw:String(raw??'').split(/\r?\n/);
 const options=[],seen=new Set();
 let duplicates=0,long=0,overflow=0;
 for(const entry of input){
  if(typeof entry!=='string')continue;
  const label=entry.trim().replace(/[\x00-\x1f\x7f]/g,' ');
  if(!label)continue;
  if([...label].length>MAX_WHEEL_LABEL){long++;continue;}
  const key=normalized(label);
  if(seen.has(key)){duplicates++;continue;}
  seen.add(key);
  if(options.length>=MAX_WHEEL_OPTIONS){overflow++;continue;}
  options.push(label);
 }
 return {options,duplicates,long,overflow};
}
export function secureWheelIndex(count,random=globalThis.crypto){
 if(!Number.isInteger(count)||count<1||count>MAX_WHEEL_OPTIONS)throw new RangeError('Cantidad de opciones inválida.');
 if(!random||typeof random.getRandomValues!=='function')throw new Error('Tu navegador no permite generar un resultado seguro.');
 const total=2**32,limit=total-total%count,buffer=new Uint32Array(1);
 do{random.getRandomValues(buffer)}while(buffer[0]>=limit);
 return buffer[0]%count;
}
export function wheelAngle(index,count,current=0,turns=5){
 if(!Number.isInteger(count)||count<2||count>MAX_WHEEL_OPTIONS||!Number.isInteger(index)||index<0||index>=count||!Number.isFinite(current)||!Number.isInteger(turns)||turns<0)throw new RangeError('Giro inválido.');
 const norm=((current%360)+360)%360;
 const target=(360-(index+.5)*360/count)%360;
 return current+360*turns+((target-norm+360)%360);
}
export function cleanWheelState(raw){
 const parsed=parseWheelEntries(Array.isArray(raw?.options)?raw.options:DEFAULT_OPTIONS);
 const history=Array.isArray(raw?.history)?raw.history.filter(e=>e&&typeof e.label==='string'&&e.label.trim()&&[...e.label].length<=MAX_WHEEL_LABEL&&Number.isInteger(e.count)&&e.count>=2&&e.count<=MAX_WHEEL_OPTIONS&&Number.isFinite(e.at)&&e.at>=0&&e.at<=8.64e15).slice(0,HISTORY_LIMIT).map(e=>({label:e.label,count:e.count,at:e.at})):[];
 return {options:parsed.options,remove:raw?.remove===true,history};
}
export function wheelResult(options,index,remove=false,at=Date.now()){
 if(!Array.isArray(options)||options.length<2||options.length>MAX_WHEEL_OPTIONS||!Number.isInteger(index)||index<0||index>=options.length)throw new RangeError('Necesitas al menos dos opciones para girar.');
 const label=options[index];
 return {winner:label,options:remove?options.filter((_,i)=>i!==index):[...options],entry:{label,count:options.length,at}};
}
function savedState(){try{return cleanWheelState(JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY)))}catch{return cleanWheelState(null)}}
function persist(state){try{globalThis.localStorage?.setItem(STORAGE_KEY,JSON.stringify(state))}catch{}}
const point=(radius,angle)=>{const r=angle*Math.PI/180;return [200+radius*Math.cos(r),200+radius*Math.sin(r)]};
function wheelSVG(options){
 const n=options.length;
 if(n<2)return '<circle cx="200" cy="200" r="190" fill="#d7cefa" stroke="#ffffff" stroke-width="8"/><circle cx="200" cy="200" r="166" stroke="#a798da" fill="none" stroke-width="3" stroke-dasharray="7 8"/>';
 const step=360/n,maxLabel=n<=6?14:n<=10?12:n<=15?10:8;
 return options.map((label,i)=>{
  const start=-90+i*step,end=start+step,mid=(start+end)/2;
  const [x1,y1]=point(190,start),[x2,y2]=point(190,end),[x,y]=point(n>15?137:128,mid);
  const flip=Math.cos(mid*Math.PI/180)<0;
  return `<path d="M200 200 L${x1.toFixed(3)} ${y1.toFixed(3)} A190 190 0 ${step>180?1:0} 1 ${x2.toFixed(3)} ${y2.toFixed(3)} Z" fill="${COLORS[i%COLORS.length]}" stroke="#ffffffb0" stroke-width="2" stroke-linejoin="round"/><text x="${x.toFixed(2)}" y="${y.toFixed(2)}" transform="rotate(${mid+(flip?180:0)},${x.toFixed(2)},${y.toFixed(2)})" fill="#fff" text-anchor="middle" dominant-baseline="central" font-weight="850" font-size="${n>15?12:n>10?14:16}" stroke="#21194d70" stroke-width=".6" paint-order="stroke">${esc(truncate(label,maxLabel))}</text>`;
 }).join('')+'<circle cx="200" cy="200" r="190" stroke="#fff" stroke-width="6" fill="none"/>';
}
const formatTime=at=>new Date(at).toLocaleString('es-CL',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
export function renderWheelTool(root,config={}){
 let state=savedState(),busy=false,timer=null,angle=0,dirty=false,destroyed=false;
 root.innerHTML=`<section class="wheel-card" aria-labelledby="wheel-title">
  <header class="wheel-header"><span class="wheel-emblem" aria-hidden="true">🎡</span><div><span class="wheel-kicker">TOMA UNA DECISIÓN</span><h2 id="wheel-title">¡Que decida la ruleta!</h2><p>Añade tus opciones y deja que el azar elija una por ti.</p></div><span class="wheel-offline">✓ Sin conexión</span></header>
  <div class="wheel-layout">
   <div class="wheel-play">
    <div class="wheel-stage">
     <div class="wheel-stage-info"><span>RULETA PERSONALIZABLE</span><strong id="wheel-stage-count">0 opciones</strong></div>
     <div class="wheel-disc" id="wheel-disc" aria-label="Ruleta de opciones">
      <div class="wheel-halo" aria-hidden="true"></div><div class="wheel-pointer" aria-hidden="true"></div>
      <svg viewBox="0 0 400 400" class="wheel-spinning-svg" id="wheel-svg" aria-hidden="true"></svg>
      <div class="wheel-hub" aria-hidden="true"><span>✦</span></div>
      <span id="wheel-placeholder" class="wheel-placeholder" hidden>Agrega al menos<br>dos opciones</span>
     </div>
     <div class="wheel-result" id="wheel-result"><span class="wheel-kicker">RESULTADO</span><output id="wheel-winner">—</output><span id="wheel-result-sub">Listo para decidir</span></div>
    </div>
    <button class="btn btn-primary full wheel-spin" type="button" id="wheel-spin">🎡 Girar ruleta</button>
    <p id="wheel-notice" class="wheel-notice" role="status" aria-live="polite" aria-atomic="true">Cada opción tiene la misma probabilidad.</p>
   </div>
   <div class="wheel-editor">
    <div class="wheel-editor-panel"><div class="wheel-editor-title"><div><span class="wheel-kicker">PERSONALIZA</span><h3>Tus opciones</h3></div><button class="wheel-quiet" type="button" id="wheel-default">Restablecer</button></div>
     <label class="wheel-label" for="wheel-entries">Una opción por línea</label>
     <textarea id="wheel-entries" class="wheel-entries" rows="7" maxlength="2400" spellcheck="true" placeholder="Una opción\nOtra opción"></textarea>
     <div class="wheel-editor-meta"><span id="wheel-options-count">0 / ${MAX_WHEEL_OPTIONS}</span><span>Máx. ${MAX_WHEEL_LABEL} caracteres por opción</span></div>
     <p id="wheel-error" class="wheel-error" role="alert" hidden></p>
     <div class="wheel-presets"><span>Ideas rápidas:</span><div><button type="button" data-wheel-preset="comida">🍕 Comida</button><button type="button" data-wheel-preset="actividad">🎲 Actividades</button><button type="button" data-wheel-preset="turnos">👥 Turnos</button></div></div>
     <label class="wheel-remove"><input id="wheel-remove" type="checkbox"><span><b>Quitar la opción elegida</b><small>Cada ganador se elimina antes del siguiente giro.</small></span></label>
    </div>
    <aside class="wheel-history" aria-labelledby="wheel-history-title"><header><div><span class="wheel-kicker">ÚLTIMOS GIROS</span><h3 id="wheel-history-title">Historial</h3></div><button class="wheel-quiet" type="button" id="wheel-clear-history">Limpiar</button></header><ol id="wheel-history" class="wheel-history-list"></ol><p>Las opciones y el historial se conservan solo en este dispositivo.</p></aside>
   </div>
  </div></section>`;
 const q=s=>root.querySelector(s),panel=q('.wheel-card'),svg=q('#wheel-svg'),disc=q('#wheel-disc'),entries=q('#wheel-entries'),remove=q('#wheel-remove'),spin=q('#wheel-spin'),notice=q('#wheel-notice'),winner=q('#wheel-winner'),resultSub=q('#wheel-result-sub'),historyList=q('#wheel-history'),clearHistory=q('#wheel-clear-history'),restore=q('#wheel-default'),error=q('#wheel-error');
 const presets=[...root.querySelectorAll('[data-wheel-preset]')];
 entries.value=state.options.join('\n');remove.checked=state.remove;
 let parsed=parseWheelEntries(entries.value);
 const alive=()=>!destroyed&&root.contains(panel);
 const canSpin=()=>state.options.length>=2&&!parsed.long&&!parsed.overflow;
 function showWheel(){
  angle=0;dirty=false;svg.style.transition='none';svg.style.transform='rotate(0deg)';
  svg.innerHTML=wheelSVG(state.options);
  disc.classList.toggle('empty',state.options.length<2);q('#wheel-placeholder').hidden=state.options.length>=2;
 }
 function showHistory(){
  historyList.innerHTML=state.history.length?state.history.map((entry,i)=>`<li><span class="wheel-history-num">${i+1}</span><div><strong>${esc(entry.label)}</strong><small>${entry.count} opciones · ${esc(formatTime(entry.at))}</small></div></li>`).join(''):'<li class="wheel-history-empty">Aún no has girado. ¡Prueba la ruleta!</li>';
  clearHistory.disabled=busy||!state.history.length;
 }
 function showMeta(){
  const n=state.options.length;
  q('#wheel-stage-count').textContent=n+' '+(n===1?'opción':'opciones');
  q('#wheel-options-count').textContent=n+' / '+MAX_WHEEL_OPTIONS;
  const messages=[];
  if(parsed.long)messages.push('Hay opciones de más de '+MAX_WHEEL_LABEL+' caracteres.');
  if(parsed.overflow)messages.push('La ruleta admite hasta '+MAX_WHEEL_OPTIONS+' opciones.');
  if(parsed.duplicates)messages.push('Las opciones repetidas solo cuentan una vez.');
  if(n<2)messages.push('Añade al menos dos opciones distintas.');
  error.textContent=messages.join(' ');error.hidden=!messages.length;
  spin.disabled=busy||!canSpin();
 }
 function changeOptions(){
  if(busy)return;
  parsed=parseWheelEntries(entries.value);state.options=parsed.options;
  persist(state);showWheel();showMeta();
  winner.textContent='—';resultSub.textContent='Listo para decidir';notice.textContent='Cada opción tiene la misma probabilidad.';
  q('#wheel-result').classList.remove('revealed');
 }
 entries.addEventListener('input',changeOptions);
 remove.onchange=()=>{state.remove=remove.checked;persist(state)};
 presets.forEach(b=>b.onclick=()=>{if(!busy){entries.value=PRESETS[b.dataset.wheelPreset].join('\n');changeOptions();}});
 restore.onclick=()=>{if(!busy){entries.value=DEFAULT_OPTIONS.join('\n');remove.checked=false;state.remove=false;changeOptions();notice.textContent='Opciones y ajustes restablecidos.';}};
 clearHistory.onclick=()=>{if(!busy){state.history=[];persist(state);showHistory();notice.textContent='Historial limpio.';}};
 function setBusy(next){
  busy=next;spin.disabled=next||!canSpin();entries.disabled=next;remove.disabled=next;presets.forEach(b=>b.disabled=next);restore.disabled=next;clearHistory.disabled=next||!state.history.length;
  spin.textContent=next?'🎡 Girando…':'🎡 Girar ruleta';
  disc.setAttribute('aria-busy',String(next));disc.classList.toggle('spinning',next);
 }
 function finish(selected){
  timer=null;if(!alive())return;
  angle=((angle%360)+360)%360;svg.style.transition='none';svg.style.transform='rotate('+angle+'deg)';
  state.options=selected.options;state.history=[selected.entry,...state.history].slice(0,HISTORY_LIMIT);
  persist(state);winner.textContent=selected.winner;q('#wheel-result').classList.add('revealed');
  resultSub.textContent=state.remove?'Opción removida para el siguiente giro':'¡Opción elegida!';
  notice.textContent='Resultado: '+selected.winner+'.'+(state.remove?(state.options.length<2?' Queda menos de dos opciones. Añade otra para volver a girar.':' La próxima vuelta tendrá '+state.options.length+' opciones.'):'');
  if(state.remove){entries.value=state.options.join('\n');parsed=parseWheelEntries(entries.value);dirty=true;}
  setBusy(false);showMeta();showHistory();
 }
 spin.onclick=()=>{
  if(busy||!canSpin())return;
  try{
   const index=secureWheelIndex(state.options.length,config.random??globalThis.crypto);
   const selected=wheelResult(state.options,index,state.remove);
   if(dirty)showWheel();
   // Reflow so that removing the prior winner never changes the spin geometry.
   void svg.getBoundingClientRect();
   setBusy(true);winner.textContent='…';resultSub.textContent='La suerte está decidiendo';notice.textContent='Girando la ruleta…';q('#wheel-result').classList.remove('revealed');
   const reduced=config.reducedMotion??(document.body.classList.contains('reduced')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
   angle=wheelAngle(index,state.options.length,angle,reduced?0:5);
   svg.style.transition=reduced?'none':'transform 3.2s cubic-bezier(.16,.73,.11,1)';
   svg.style.transform='rotate('+angle+'deg)';
   if(reduced)finish(selected);else timer=setTimeout(()=>finish(selected),3250);
  }catch(err){setBusy(false);notice.textContent=err.message||'No se pudo girar.';}
 };
 showWheel();showMeta();showHistory();
 return {destroy(){destroyed=true;if(timer!==null)clearTimeout(timer);timer=null;}};
}
