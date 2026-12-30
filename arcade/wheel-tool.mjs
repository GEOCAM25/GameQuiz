import {esc} from './ui.mjs';

export const MAX_WHEEL_OPTIONS=24;
export const MAX_WHEEL_LABEL=48;
const HISTORY_LIMIT=20;
const STORAGE_KEY='gq-wheel-tool-v1';
const DEFAULT_OPTIONS=['Pizza','Sushi','Hamburguesas','Tacos','Empanadas','Completo'];
const COLORS=['#9c3af4','#ed366d','#008a82','#d67616','#2759d7','#c139ad','#046a93','#bc274b','#26834c','#5249d6','#a75220','#157b91'];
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
 return {options:parsed.options,remove:raw?.remove===true,mode:raw?.mode==='quick'?'quick':'show',history,last:raw?.last&&history.some(e=>e.at===raw.last.at&&e.label===raw.last.label&&e.count===raw.last.count)?history.find(e=>e.at===raw.last.at&&e.label===raw.last.label&&e.count===raw.last.count):null};
}
export function wheelResult(options,index,remove=false,at=Date.now()){
 if(!Array.isArray(options)||options.length<2||options.length>MAX_WHEEL_OPTIONS||!Number.isInteger(index)||index<0||index>=options.length)throw new RangeError('Necesitas al menos dos opciones para girar.');
 const label=options[index];
 return {winner:label,options:remove?options.filter((_,i)=>i!==index):[...options],entry:{label,count:options.length,at}};
}
// Piecewise integrated velocity: smoothly accelerates, then slows continuously to zero.
export function spinProgress(t){
 t=Math.max(0,Math.min(1,t));if(t===1)return 1;
 const a=.18,m=1/(a/2+(1-a)/3);
 if(t<=a)return m*t*t/(2*a);
 const u=(t-a)/(1-a);
 return Math.min(1,m*a/2+m*(1-a)*(1-(1-u)**3)/3);
}
export function pointerSector(angle,count){
 if(!Number.isFinite(angle)||!Number.isInteger(count)||count<2||count>MAX_WHEEL_OPTIONS)throw new RangeError('Giro inválido.');
 return Math.floor((((-angle%360)+360)%360)/(360/count))%count;
}
export function commitWheelSpin(state,selected){
 const history=[selected.entry,...state.history].slice(0,HISTORY_LIMIT);
 return {...state,options:[...selected.options],history,last:selected.entry};
}
function savedState(){try{return cleanWheelState(JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY)))}catch{return cleanWheelState(null)}}
function persist(state){try{globalThis.localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true}catch{return false}}
const point=(radius,angle)=>{const r=angle*Math.PI/180;return [200+radius*Math.cos(r),200+radius*Math.sin(r)]};
function wheelSVG(options){
 const n=options.length;
 if(n<2)return '<circle cx="200" cy="200" r="190" fill="#483a76" stroke="#d5ac5b" stroke-width="8"/><circle cx="200" cy="200" r="166" stroke="#a798da" fill="none" stroke-width="3" stroke-dasharray="7 8"/>';
 const step=360/n,maxLabel=n<=6?15:n<=10?12:n<=15?10:8;
 const defs='<defs><radialGradient id="wheel-sector-sheen" cx=".34" cy=".25" r=".72"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#080016" stop-opacity=".25"/></radialGradient><linearGradient id="wheel-rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff2af"/><stop offset=".35" stop-color="#d18b2f"/><stop offset=".65" stop-color="#fff6c3"/><stop offset="1" stop-color="#a96418"/></linearGradient></defs>';
 return defs+options.map((label,i)=>{
  const start=-90+i*step,end=start+step,mid=(start+end)/2;
  const [x1,y1]=point(184,start),[x2,y2]=point(184,end),[x,y]=point(n>15?139:132,mid),[px,py]=point(186,start);
  const flip=Math.cos(mid*Math.PI/180)<0,d=`M200 200 L${x1.toFixed(3)} ${y1.toFixed(3)} A184 184 0 ${step>180?1:0} 1 ${x2.toFixed(3)} ${y2.toFixed(3)} Z`;
  return `<g data-wheel-sector="${i}"><path d="${d}" fill="${COLORS[i%COLORS.length]}" stroke="#eebf62" stroke-width="2.2"/><path d="${d}" fill="url(#wheel-sector-sheen)"/><text x="${x.toFixed(2)}" y="${y.toFixed(2)}" transform="rotate(${mid+(flip?180:0)},${x.toFixed(2)},${y.toFixed(2)})" fill="#fff" text-anchor="middle" dominant-baseline="central" font-weight="900" font-size="${n>15?11:n>10?13:15}" stroke="#161127a0" stroke-width="1.1" paint-order="stroke">${esc(truncate(label,maxLabel))}</text><circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="4.5" fill="#fff2b4" stroke="#a26c25" stroke-width="1.5"/></g>`;
 }).join('')+'<circle cx="200" cy="200" r="189" stroke="url(#wheel-rim)" stroke-width="9" fill="none"/><circle cx="200" cy="200" r="183" stroke="#492341" stroke-width="2" fill="none"/>';
}
const formatTime=at=>new Date(at).toLocaleString('es-CL',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
export function renderWheelTool(root,config={}){
 let state=savedState(),busy=false,frame=null,confettiTimer=null,angle=0,dirty=false,destroyed=false,audioOn=false;
 root.innerHTML=`<section class="wheel-card" aria-labelledby="wheel-title">
  <header class="wheel-header"><span class="wheel-emblem" aria-hidden="true">✦</span><div><span class="wheel-kicker">EL GRAN GIRO</span><h2 id="wheel-title">¡Que decida la ruleta!</h2><p>Añade tus opciones y deja que el azar elija una por ti.</p></div><span class="wheel-offline">✓ Sin conexión</span></header>
  <div class="wheel-layout">
   <div class="wheel-play">
    <div class="wheel-stage">
     <div class="wheel-stage-info"><span><i class="wheel-live-dot"></i> RULETA SHOW</span><strong id="wheel-stage-count">0 opciones</strong></div>
     <div class="wheel-spotlights" aria-hidden="true"></div><div class="wheel-disc" id="wheel-disc" aria-label="Ruleta de opciones">
      <div class="wheel-halo" aria-hidden="true"></div><div class="wheel-pointer" aria-hidden="true"></div>
      <svg viewBox="0 0 400 400" class="wheel-spinning-svg" id="wheel-svg" aria-hidden="true"></svg>
      <div class="wheel-hub" aria-hidden="true"><span id="wheel-hub-icon">✦</span></div><div class="wheel-confetti" aria-hidden="true"></div>
      <span id="wheel-placeholder" class="wheel-placeholder" hidden>Agrega al menos<br>dos opciones</span>
     </div>
     <div class="wheel-pedestal" aria-hidden="true"></div><div class="wheel-result" id="wheel-result"><span class="wheel-kicker">RESULTADO</span><output id="wheel-winner">—</output><span id="wheel-result-sub">Listo para decidir</span></div>
    </div>
    <div class="wheel-mode" role="group" aria-label="Duración del giro"><button type="button" data-wheel-mode="show"><span>✦</span> Normal <small>Show completo</small></button><button type="button" data-wheel-mode="quick"><span>⚡</span> Rápida <small>Giro corto</small></button></div><button class="btn btn-primary full wheel-spin" type="button" id="wheel-spin">🎡 Girar ruleta</button>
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
 const presets=[...root.querySelectorAll('[data-wheel-preset]')],modes=[...root.querySelectorAll('[data-wheel-mode]')],stage=q('.wheel-stage'),hub=q('#wheel-hub-icon'),pointer=q('.wheel-pointer');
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
 function showMode(){modes.forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.wheelMode===state.mode));b.disabled=busy;});}
 function clearCelebration(){clearTimeout(confettiTimer);q('.wheel-confetti').replaceChildren();stage.classList.remove('celebrating');}
 function changeOptions(){
  if(busy)return;
  parsed=parseWheelEntries(entries.value);state.options=parsed.options;state.last=null;clearCelebration();
  persist(state);showWheel();showMeta();
  winner.textContent='—';resultSub.textContent='Listo para decidir';notice.textContent='Cada opción tiene la misma probabilidad.';
  q('#wheel-result').classList.remove('revealed');
 }
 entries.addEventListener('input',changeOptions);
 remove.onchange=()=>{state.remove=remove.checked;persist(state)};modes.forEach(b=>b.onclick=()=>{if(!busy){state.mode=b.dataset.wheelMode;persist(state);showMode();}});
 presets.forEach(b=>b.onclick=()=>{if(!busy){entries.value=PRESETS[b.dataset.wheelPreset].join('\n');changeOptions();}});
 restore.onclick=()=>{if(!busy){entries.value=DEFAULT_OPTIONS.join('\n');remove.checked=false;state.remove=false;state.mode='show';changeOptions();showMode();notice.textContent='Opciones y ajustes restablecidos.';}};
 clearHistory.onclick=()=>{if(!busy){state.history=[];state.last=null;persist(state);showHistory();notice.textContent='Historial limpio.';}};
 function setBusy(next){
  busy=next;showMode();spin.disabled=next||!canSpin();entries.disabled=next;remove.disabled=next;presets.forEach(b=>b.disabled=next);restore.disabled=next;clearHistory.disabled=next||!state.history.length;
  spin.textContent=next?'🎡 Girando…':'🎡 Girar ruleta';
  disc.setAttribute('aria-busy',String(next));disc.classList.toggle('spinning',next);
 }
 function reveal(selected,animation=true){
  if(!alive())return;
  winner.textContent=selected.winner;q('#wheel-result').classList.add('revealed');
  resultSub.textContent=state.remove?'Opción removida para el siguiente giro':'¡Tenemos una decisión!';
  if(animation){
   stage.classList.add('celebrating');
   const colors=['#f7c650','#f26c9f','#95f0dc','#fff7c3','#b6a4ff'];
   q('.wheel-confetti').innerHTML=Array.from({length:32},(_,i)=>`<i style="--x:${(i*53%190)-95}px;--y:${(i*17%130)-65}px;--rot:${i*77}deg;--delay:${(i%5)*22}ms;background:${colors[i%5]}"></i>`).join('');
   confettiTimer=setTimeout(clearCelebration,1700);
  }
 }
 function finish(selected,reduced,saved){
  frame=null;if(!alive())return;
  angle=((angle%360)+360)%360;svg.style.transform='rotate('+angle+'deg)';
  hub.textContent='✦';stage.classList.remove('anticipation','rolling','slowing');pointer.classList.remove('tick');
  if(state.remove){entries.value=state.options.join('\n');parsed=parseWheelEntries(entries.value);dirty=true;}
  setBusy(false);reveal(selected,!reduced);showMeta();showHistory();
  notice.textContent='Resultado: '+selected.winner+'.'+(state.remove?(state.options.length<2?' Queda menos de dos opciones. Añade otra para volver a girar.':' La próxima vuelta tendrá '+state.options.length+' opciones.'):'')+(!saved?' No se pudo guardar el resultado en este dispositivo.':'');
  globalThis.GameAudio?.sfx('win');
  if(audioOn){globalThis.GameAudio?.stop();audioOn=false;}
  globalThis.GameAudio?.prize?.();
 }
 spin.onclick=()=>{
  if(busy||!canSpin())return;
  try{
   const n=state.options.length,index=secureWheelIndex(n,config.random??globalThis.crypto);
   const selected=wheelResult(state.options,index,state.remove);
   if(dirty)showWheel();
   clearCelebration();
   setBusy(true);
   // Commit exactly one result before animation; closing or reloading cannot discard it.
   state=commitWheelSpin(state,selected);const saved=persist(state);
   winner.textContent='…';resultSub.textContent='Preparando el gran giro';notice.textContent='Girando la ruleta…';q('#wheel-result').classList.remove('revealed');
   const reduced=config.reducedMotion??(document.body.classList.contains('reduced')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches),quick=state.mode==='quick';
   const from=angle,target=wheelAngle(index,n,from,reduced?0:quick?3:7);
   globalThis.GameAudio?.unlock();globalThis.GameAudio?.setScene('wheel-show');audioOn=true;
   if(reduced){angle=target;svg.style.transform='rotate('+angle+'deg)';finish(selected,true,saved);return;}
   const countdown=quick?600:1800,duration=quick?2400:6800;
   let started=null,lastCount=null,lastStep=Math.floor(from/(360/n)),lastSfx=-Infinity;
   stage.classList.add('anticipation');
   function animate(ts){
    if(!alive())return;
    if(started===null)started=ts;
    const elapsed=ts-started;
    if(elapsed<countdown){
     const count=3-Math.floor(elapsed/(countdown/3));
     if(count!==lastCount){hub.textContent=String(count);resultSub.textContent='El giro comienza en '+count;globalThis.GameAudio?.sfx('count');lastCount=count;}
    }else{
     if(lastCount!==0){lastCount=0;stage.classList.remove('anticipation');stage.classList.add('rolling');hub.textContent='✦';resultSub.textContent='¡Que gire la suerte!';globalThis.GameAudio?.sfx('go');}
     const t=Math.min(1,(elapsed-countdown)/duration);
     angle=from+(target-from)*spinProgress(t);
     svg.style.transform='rotate('+angle+'deg)';
     const step=Math.floor(angle/(360/n));
     if(step!==lastStep){
      pointer.classList.remove('tick');void pointer.offsetWidth;pointer.classList.add('tick');lastStep=step;
      if(ts-lastSfx>58){globalThis.GameAudio?.sfx('tap');lastSfx=ts;}
     }
     if(t>.67&&!stage.classList.contains('slowing')){stage.classList.add('slowing');resultSub.textContent='Ya casi… ¿qué saldrá?';}
     if(t>=1){angle=target;finish(selected,false,saved);return;}
    }
    frame=requestAnimationFrame(animate);
   }
   frame=requestAnimationFrame(animate);
  }catch(err){setBusy(false);notice.textContent=err.message||'No se pudo girar.';if(audioOn){globalThis.GameAudio?.stop();audioOn=false;}}
 };
 showWheel();showMeta();showHistory();showMode();
 if(state.last){
  const index=state.options.indexOf(state.last.label);
  if(index>=0&&state.options.length>=2){angle=wheelAngle(index,state.options.length,0,0);svg.style.transform='rotate('+angle+'deg)';}
  reveal({winner:state.last.label},false);resultSub.textContent='Último resultado guardado';notice.textContent='Último resultado: '+state.last.label+'.';
 }
 return {destroy(){globalThis.GameAudio?.stop?.();destroyed=true;if(frame!==null)cancelAnimationFrame(frame);clearTimeout(confettiTimer);if(audioOn){globalThis.GameAudio?.stop();audioOn=false;}}};
}
