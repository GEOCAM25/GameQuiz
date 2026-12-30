// Simula dados de seis caras sin sesgo de módulo ni conexión al servidor.
const LIMIT=2**32-(2**32%6);
const HISTORY_KEY='gamequiz-dice-history-v1';
const COUNT_KEY='gamequiz-dice-count-v1';
const MAX_HISTORY=12;
const SIDES=[
 {value:1,side:'front',rotation:['0deg','0deg']},
 {value:6,side:'back',rotation:['0deg','180deg']},
 {value:3,side:'right',rotation:['0deg','-90deg']},
 {value:4,side:'left',rotation:['0deg','90deg']},
 {value:2,side:'top',rotation:['-90deg','0deg']},
 {value:5,side:'bottom',rotation:['90deg','0deg']},
];
const PIPS={
 1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8],
};

export function isDiceCount(count){return [1,2,3].includes(count);}

export function secureDie(random=globalThis.crypto){
 if(!random||typeof random.getRandomValues!=='function')throw new Error('Tu navegador no permite generar un lanzamiento seguro.');
 const buffer=new Uint32Array(1);
 // 2^32 no es divisible por 6: descartar los cuatro valores sobrantes.
 do{random.getRandomValues(buffer)}while(buffer[0]>=LIMIT);
 return buffer[0]%6+1;
}

export function rollDice(count,random=globalThis.crypto){
 if(!isDiceCount(count))throw new RangeError('Elige uno, dos o tres dados.');
 const values=Array.from({length:count},()=>secureDie(random));
 return {values,total:values.reduce((a,b)=>a+b,0)};
}

export function pipsFor(value){
 if(!Number.isInteger(value)||value<1||value>6)throw new RangeError('Cara de dado inválida.');
 return [...PIPS[value]];
}

export function cleanDiceHistory(raw){
 if(!Array.isArray(raw))return [];
 return raw.filter(entry=>entry&&Array.isArray(entry.values)&&isDiceCount(entry.values.length)&&
   entry.values.every(v=>Number.isInteger(v)&&v>=1&&v<=6))
   .slice(0,MAX_HISTORY).map(entry=>({values:[...entry.values],
    total:entry.values.reduce((a,b)=>a+b,0)}));
}

function readSaved(key,fallback){
 try{return JSON.parse(globalThis.localStorage.getItem(key))??fallback;}catch{return fallback;}
}
function save(key,value){try{globalThis.localStorage.setItem(key,JSON.stringify(value));}catch{}}
let sessionHistory=cleanDiceHistory(readSaved(HISTORY_KEY,[]));
let sessionCount=readSaved(COUNT_KEY,2);
if(!isDiceCount(sessionCount))sessionCount=2;

function diceHTML(value,index){
 const {rotation:[rx,ry]}=SIDES.find(s=>s.value===value);
 const faceHTML=SIDES.map(({value:sideValue,side})=>{
  const pips=pipsFor(sideValue);
  return `<span class="dice-face dice-face--${side}" aria-hidden="true">${Array.from({length:9},(_,spot)=>`<i class="dice-pip${pips.includes(spot)?' face-pip':''}"></i>`).join('')}</span>`;
 }).join('');
 return `<div class="dice-item" style="--die-index:${index};--rx:${rx};--ry:${ry}">
 <div class="dice-object" role="img" aria-label="Dado ${index+1}: ${value}"><div class="dice-perspective"><div class="dice-cube">${faceHTML}</div></div></div>
 <span class="dice-value" aria-hidden="true">${value}</span></div>`;
}

function historyHTML(history){
 if(!history.length)return '<li class="dice-empty">Aún no hay tiradas. ¡Lanza los dados!</li>';
 return history.map(({values,total},i)=>`<li class="dice-history-row">
 <span class="dice-history-number">${i===0?'Última tirada':`Anterior ${i}`}</span>
 <span class="dice-history-values">${values.map(value=>`<span class="mini-die" aria-label="${value}">${value}</span>`).join('')}</span>
 <strong aria-label="Total ${total}">${total}</strong></li>`).join('');
}

/**
 * Monta la herramienta en un contenedor proporcionado por renderTools.
 * No usa sonidos ni red; los resultados recientes se guardan solo en el
 * dispositivo. Se devuelve destroy() para cancelar cualquier animación.
 */
export function renderDiceTool(root,options={}){
 const random=options.random??globalThis.crypto;
 let count=sessionCount,history=cleanDiceHistory(sessionHistory),busy=false,result=null,timer=null;
 root.innerHTML=`<section class="dice-tool-card" aria-labelledby="dice-tool-title">
 <header class="dice-tool-header">
   <span class="dice-tool-icon" aria-hidden="true">⚄</span>
   <div><span class="dice-kicker">UTILIDADES · GAMEQUIZ</span><h2 id="dice-tool-title">Dados virtuales</h2><p>Lanza hasta tres dados y obtén un resultado al azar.</p></div>
   <span class="dice-offline">✓ Sin conexión</span>
 </header>
 <div class="dice-tool-layout">
   <div class="dice-play">
    <div class="dice-select" role="group" aria-label="Cantidad de dados">
      <span>¿Cuántos dados?</span><div class="dice-select-options">${[1,2,3].map(n=>`<button type="button" class="dice-option" data-dice-count="${n}" aria-pressed="${n===count}">${n} ${n===1?'dado':'dados'}</button>`).join('')}</div>
    </div>
    <div class="dice-table">
       <div class="dice-table-top"><span>🎲 MESA DE JUEGO</span><span id="dice-count-label">${count} ${count===1?'dado':'dados'}</span></div>
       <div id="dice-tray" class="dice-tray" aria-label="Dados en la mesa"></div>
       <div class="dice-result"><span class="dice-result-label">TOTAL</span><output id="dice-total">—</output><span id="dice-equation" class="dice-equation">Listos para lanzar</span></div>
    </div>
    <button type="button" class="btn btn-primary full dice-roll" id="dice-roll"><span aria-hidden="true">🎲</span> Lanzar dados</button>
    <p id="dice-notice" class="dice-notice" role="status" aria-live="polite" aria-atomic="true">Cada cara tiene las mismas probabilidades.</p>
   </div>
   <aside class="dice-history" aria-labelledby="dice-history-title">
    <header><div><span class="dice-kicker">REGISTRO</span><h3 id="dice-history-title">Historial</h3></div><button type="button" id="dice-clear" class="dice-clear">Limpiar</button></header>
    <ol id="dice-history" class="dice-history-list"></ol>
    <p class="dice-history-foot">Tus últimas tiradas quedan guardadas en este dispositivo.</p>
   </aside>
 </div>
 </section>`;
 const panel=root.querySelector('.dice-tool-card'),tray=root.querySelector('#dice-tray');
 const total=root.querySelector('#dice-total'),equation=root.querySelector('#dice-equation');
 const roll=root.querySelector('#dice-roll'),clear=root.querySelector('#dice-clear');
 const historyList=root.querySelector('#dice-history'),notice=root.querySelector('#dice-notice');
 const countLabel=root.querySelector('#dice-count-label');
 const optionsEls=Array.from(root.querySelectorAll('[data-dice-count]'));
 const isCurrent=()=>root.contains(panel);

 const drawTray=(values,rolling=false)=>{
  tray.classList.toggle('rolling',rolling);
  tray.classList.toggle('unrolled',!result&&!rolling);
  tray.innerHTML=values.map(diceHTML).join('');
 };
 const drawHistory=()=>{
  historyList.innerHTML=historyHTML(history);clear.disabled=history.length===0;
 };
 const setIdle=()=>{
  drawTray(Array.from({length:count},(_,i)=>i+1));
  total.textContent='—';equation.textContent='Listos para lanzar';
  notice.textContent='Cada cara tiene las mismas probabilidades.';
 };
 const setBusy=value=>{
  busy=value;roll.disabled=value;optionsEls.forEach(b=>b.disabled=value);clear.disabled=value||history.length===0;
  roll.innerHTML=value?'<span aria-hidden="true">🎲</span> Lanzando…':'<span aria-hidden="true">🎲</span> Lanzar dados';
  tray.setAttribute('aria-busy',String(value));
 };
 const finish=next=>{
  timer=null;
  if(!isCurrent())return; // La sección pudo cambiar durante el lanzamiento.
  result=next;globalThis.GameAudio?.sfx("land");
  tray.classList.remove('rolling');tray.classList.remove('unrolled');
  history=cleanDiceHistory([next,...history]);
  sessionHistory=history;save(HISTORY_KEY,history);
  total.textContent=String(result.total);
  equation.textContent=result.values.length===1?`Cara: ${result.values[0]}`:`${result.values.join(' + ')} = ${result.total}`;
  notice.textContent=`Resultado: ${result.values.join(', ')}. Total ${result.total}.`;
  setBusy(false);drawHistory();
 };
 optionsEls.forEach(button=>button.onclick=()=>{
  if(busy)return;
  const next=Number(button.dataset.diceCount);if(!isDiceCount(next)||next===count)return;
  count=next;sessionCount=count;save(COUNT_KEY,count);result=null;
  optionsEls.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.diceCount)===count)));
  countLabel.textContent=`${count} ${count===1?'dado':'dados'}`;setIdle();
 });
 roll.onclick=()=>{
  if(busy)return;
  try{
   const next=rollDice(count,random);
   globalThis.GameAudio?.unlock();globalThis.GameAudio?.sfx("dice");setBusy(true);total.textContent='…';equation.textContent='Los dados están rodando';notice.textContent='Lanzando los dados…';
   const reduced=options.reducedMotion??globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
   drawTray(next.values,!reduced);
   if(reduced){finish(next);return}
   timer=setTimeout(()=>finish(next),760);
  }catch(error){
   notice.textContent=error.message||'No se pudo lanzar. Inténtalo de nuevo.';
   setBusy(false);
  }
 };
 clear.onclick=()=>{
  if(busy)return;history=[];sessionHistory=[];save(HISTORY_KEY,[]);drawHistory();
  notice.textContent='Historial de tiradas borrado.';
 };
 drawHistory();setIdle();
 return {destroy(){if(timer!==null)clearTimeout(timer);timer=null;}};
}
