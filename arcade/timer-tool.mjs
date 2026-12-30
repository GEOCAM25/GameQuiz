// Local wall-clock timer. No remote requests; dates and elapsed values are
// persisted instead of counting intervals, so throttled background tabs
// cannot make a timer lose time.
const TIMER_KEY='gq-tool-clock-v1'
export const MAX_TIMER_MS=(99*3600+59*60+59)*1000
const MAX_STOPWATCH_MS=365*24*3600*1000
const MAX_LAPS=60
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const int=(value,fallback=0)=>Number.isFinite(Number(value))?Math.floor(Number(value)):fallback
const stamp=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null
export function timerDuration(hours,minutes,seconds){
 const h=Number(hours),m=Number(minutes),s=Number(seconds)
 if(![h,m,s].every(Number.isInteger)||h<0||h>99||m<0||m>59||s<0||s>59)return null
 const ms=(h*3600+m*60+s)*1000
 return ms>0&&ms<=MAX_TIMER_MS?ms:null
}
export function durationParts(ms){
 const sec=Math.floor(clamp(int(ms),0,MAX_TIMER_MS)/1000)
 return {hours:Math.floor(sec/3600),minutes:Math.floor(sec/60)%60,seconds:sec%60}
}
export function timerDefault(){return {mode:'countdown',vibrate:false,countdown:{duration:300000,remaining:300000,startedAt:null,finished:false},stopwatch:{elapsed:0,startedAt:null,laps:[]}}}
export function cleanTimerState(raw){
 const d=timerDefault(),src=raw&&typeof raw==='object'?raw:{},c=src.countdown||{},s=src.stopwatch||{}
 const duration=clamp(int(c.duration,d.countdown.duration),1000,MAX_TIMER_MS)
 const remaining=clamp(int(c.remaining,duration),0,duration)
 const elapsed=clamp(int(s.elapsed),0,MAX_STOPWATCH_MS)
 const laps=[]
 if(Array.isArray(s.laps))for(const entry of s.laps.slice(0,MAX_LAPS)){
   const lap=int(entry,-1)
   if(lap>=0&&lap<=MAX_STOPWATCH_MS&&lap>=(laps.at(-1)??0))laps.push(lap)
 }
 // Keep the stopwatch's lap values consistent with its stored elapsed time:
 // while it runs, the stored baseline can be earlier than its latest lap.
 const base=s.startedAt===null?Math.max(elapsed,laps.at(-1)??0):elapsed
 const timerStarted=remaining>0?stamp(c.startedAt):null
 return {mode:src.mode==='stopwatch'?'stopwatch':'countdown',vibrate:src.vibrate===true,
   countdown:{duration,remaining,startedAt:timerStarted,finished:remaining===0},
   stopwatch:{elapsed:base,startedAt:stamp(s.startedAt),laps}}
}
const delta=(startedAt,now)=>startedAt===null?0:Math.max(0,Number(now)-startedAt)
export function stopwatchElapsed(stopwatch,now=Date.now()){return clamp(int(stopwatch.elapsed)+delta(stopwatch.startedAt,now),0,MAX_STOPWATCH_MS)}
export function countdownRemaining(countdown,now=Date.now()){return clamp(int(countdown.remaining)-delta(countdown.startedAt,now),0,countdown.duration)}
export function settleTimer(saved,now=Date.now()){
 const next=cleanTimerState(saved),remaining=countdownRemaining(next.countdown,now)
 const completed=next.countdown.startedAt!==null&&remaining===0
 if(completed){next.countdown.remaining=0;next.countdown.startedAt=null;next.countdown.finished=true}
 if(stopwatchElapsed(next.stopwatch,now)>=MAX_STOPWATCH_MS){next.stopwatch.elapsed=MAX_STOPWATCH_MS;next.stopwatch.startedAt=null}
 return {state:next,completed}
}
export function toggleStopwatch(state,now=Date.now()){
 const next=cleanTimerState(state),s=next.stopwatch
 if(s.startedAt!==null){s.elapsed=stopwatchElapsed(s,now);s.startedAt=null}
 else if(s.elapsed<MAX_STOPWATCH_MS)s.startedAt=now
 return next
}
export function toggleCountdown(state,now=Date.now()){
 const {state:next}=settleTimer(state,now),c=next.countdown
 if(c.startedAt!==null){c.remaining=countdownRemaining(c,now);c.startedAt=null}
 else{if(c.remaining===0){c.remaining=c.duration;c.finished=false}c.startedAt=now}
 return next
}
export function resetClock(state,mode=state.mode){
 const next=cleanTimerState(state)
 if(mode==='stopwatch')next.stopwatch={elapsed:0,startedAt:null,laps:[]}
 else next.countdown={...next.countdown,remaining:next.countdown.duration,startedAt:null,finished:false}
 return next
}
export function setCountdownDuration(state,ms){
 if(!Number.isInteger(ms)||ms<1000||ms>MAX_TIMER_MS)throw new RangeError('Elige una duración entre 1 segundo y 99 horas.')
 const next=cleanTimerState(state);next.countdown={duration:ms,remaining:ms,startedAt:null,finished:false}
 return next
}
export function addTimerLap(state,now=Date.now()){
 const next=cleanTimerState(state),s=next.stopwatch
 if(s.startedAt!==null&&s.laps.length<MAX_LAPS)s.laps.push(stopwatchElapsed(s,now))
 return next
}
export function formatClock(ms,{countdown=false}={}){
 const value=Math.max(0,int(ms)),sec=countdown?Math.ceil(value/1000):Math.floor(value/1000)
 const pad=n=>String(n).padStart(2,'0'),h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60
 return {main:(h?pad(h)+':':'')+pad(m)+':'+pad(s),fraction:countdown?'':'.'+pad(Math.floor(value%1000/10))}
}
function loadState(){try{return cleanTimerState(JSON.parse(localStorage.getItem(TIMER_KEY)))}catch{return timerDefault()}}
function storeState(state){try{localStorage.setItem(TIMER_KEY,JSON.stringify(state))}catch{}}
const presets=[['1 min',60000],['3 min',180000],['5 min',300000],['10 min',600000],['25 min',1500000]]

export function renderTimerTool(root){
 let state=loadState(),destroyed=false,interval=null,alertPending=false,lastStatus='',lastLapCount=-1,lastLapMode=''
 root.innerHTML=`<section class="timer-tool" aria-labelledby="timer-title">
  <header class="timer-tool-header"><div class="timer-icon" aria-hidden="true">⏱</div><div><span class="timer-kicker">CONTROL DE TIEMPO</span><h2 id="timer-title">Cronómetro y temporizador</h2><p>Cuenta cada segundo o elige cuándo quieres que termine.</p></div><span class="timer-offline">✓ Sin conexión</span></header>
  <div class="timer-mode-tabs" role="group" aria-label="Modo de reloj"><button type="button" data-timer-mode="countdown" aria-pressed="false">Cuenta regresiva <i aria-hidden="true"></i></button><button type="button" data-timer-mode="stopwatch" aria-pressed="false">Cronómetro <i aria-hidden="true"></i></button></div>
  <div class="timer-layout">
   <div class="timer-main">
    <div class="timer-clock" id="timer-clock">
      <div id="timer-status" class="timer-clock-status">LISTO</div>
      <div class="timer-dial"><svg viewBox="0 0 240 240" aria-hidden="true"><defs><linearGradient id="timer-gradient" x1="0" x2="1" y1="1" y2="0"><stop stop-color="#45e6c1"/><stop offset="1" stop-color="#a9a4ff"/></linearGradient></defs><circle class="timer-track" cx="120" cy="120" r="103"/><circle class="timer-progress-ring" cx="120" cy="120" r="103" id="timer-ring" pathLength="100"/><circle class="timer-dial-dashes" cx="120" cy="120" r="90"/></svg>
        <div class="timer-digits" role="timer" aria-live="off"><small id="timer-dial-label">RESTANTE</small><div><strong id="timer-number">05:00</strong><span id="timer-fraction"></span></div><small id="timer-dial-sub">MIN : SEG</small></div>
      </div>
      <div class="timer-clock-footer"><span class="timer-live-dot" aria-hidden="true"></span><span id="timer-footer">Prepara tu siguiente reto</span></div>
    </div>
    <div class="timer-actions"><button type="button" class="btn btn-primary" id="timer-start">▶ Iniciar</button><button type="button" class="btn btn-outline" id="timer-reset">↺ Reiniciar</button><button type="button" class="btn btn-outline" id="timer-lap" hidden>＋ Vuelta</button></div>
    <p id="timer-announcer" role="status" aria-live="polite" class="timer-message"></p>
   </div>
   <aside class="timer-side">
    <div id="timer-countdown-config" class="timer-panel">
      <span class="timer-kicker">CUENTA REGRESIVA</span><h3>Elige la duración</h3>
      <div class="timer-presets" role="group" aria-label="Duraciones rápidas">${presets.map(([label,ms])=>`<button type="button" data-timer-duration="${ms}">${label}</button>`).join('')}</div>
      <form id="timer-custom" class="timer-custom"><span class="timer-custom-label">Duración personalizada</span><div class="timer-inputs"><label>Horas<input id="timer-hours" type="number" inputmode="numeric" min="0" max="99" step="1" value="0" required></label><label>Minutos<input id="timer-minutes" type="number" inputmode="numeric" min="0" max="59" step="1" value="5" required></label><label>Segundos<input id="timer-seconds" type="number" inputmode="numeric" min="0" max="59" step="1" value="0" required></label></div><button type="submit" class="btn btn-outline full">Aplicar duración</button><p id="timer-validation" role="alert"></p></form>
      <label class="timer-vibrate"><input id="timer-vibrate" type="checkbox"><span><strong>Vibración al terminar</strong><small>Si este dispositivo la admite</small></span></label>
    </div>
    <div id="timer-laps-panel" class="timer-panel" hidden>
      <span class="timer-kicker">TUS PARCIALES</span><h3>Registro de vueltas <span id="timer-lap-count" class="timer-lap-count">0</span></h3>
      <div class="timer-lap-head"><span>Vuelta</span><span>Parcial</span><span>Total</span></div><ol id="timer-laps" class="timer-laps"></ol>
    </div>
    <div class="timer-note"><span aria-hidden="true">💡</span><div><strong>Tu tiempo no se pierde</strong><p>Guardamos el reloj en este dispositivo. Puedes cambiar de pestaña y recuperar el tiempo. El aviso de fin suena en la herramienta si el navegador y el sonido de GameQuiz lo permiten.</p></div></div>
   </aside>
  </div></section>`
 const q=id=>root.querySelector('#timer-'+id)
 const modeButtons=[...root.querySelectorAll('[data-timer-mode]')]
 const presetButtons=[...root.querySelectorAll('[data-timer-duration]')]
 const clock=q('clock'),status=q('status'),ring=q('ring'),number=q('number'),fraction=q('fraction'),dialLabel=q('dial-label'),dialSub=q('dial-sub'),footer=q('footer')
 const start=q('start'),reset=q('reset'),lap=q('lap'),announcer=q('announcer'),config=q('countdown-config'),lapsPanel=q('laps-panel'),lapList=q('laps'),lapCount=q('lap-count')
 const hours=q('hours'),minutes=q('minutes'),seconds=q('seconds'),vibrate=q('vibrate'),form=q('custom'),validation=q('validation')
 function announce(message){if(message!==lastStatus){lastStatus=message;announcer.textContent=message}}
 function save(){storeState(state)}
 function syncInputs(){
  const parts=durationParts(state.countdown.duration)
  hours.value=String(parts.hours);minutes.value=String(parts.minutes);seconds.value=String(parts.seconds);vibrate.checked=state.vibrate
  validation.textContent=''
 }
 function updateLaps(){
  const list=state.stopwatch.laps
  if(lastLapCount===list.length&&lastLapMode===state.mode)return
  lastLapCount=list.length;lastLapMode=state.mode
  lapCount.textContent=String(list.length)
  const str=ms=>{const f=formatClock(ms);return f.main+f.fraction}
  lapList.innerHTML=list.length?list.map((total,i)=>`<li><span>Vuelta ${i+1}</span><b>${str(total-(list[i-1]??0))}</b><strong>${str(total)}</strong></li>`).reverse().join(''):'<li class="timer-laps-empty">Inicia el cronómetro y pulsa Vuelta para guardar un parcial.</li>'
 }
 function alertFinish(){
  if(document.hidden){alertPending=true;return}
  alertPending=false
  // The application's Audio bus already enforces local effects/volume; it
  // does not produce any audio if Web Audio could not be unlocked.
  const audio=globalThis.window?.GameAudio
  if(audio?.effects&&audio.volume>0)audio.sfx('finish')
  if(state.vibrate&&typeof navigator.vibrate==='function')try{navigator.vibrate([120,80,120])}catch{}
 }
 function render(){
  if(destroyed)return
  const now=Date.now(),settled=settleTimer(state,now)
  if(settled.completed){state=settled.state;save();alertFinish();announce('¡Tiempo terminado!');}
  else if(state.stopwatch.startedAt!==null&&settled.state.stopwatch.startedAt===null){state=settled.state;save()}
  if(alertPending&&!document.hidden)alertFinish()
  const counting=state.mode==='countdown',c=state.countdown,s=state.stopwatch
  const value=counting?countdownRemaining(c,now):stopwatchElapsed(s,now)
  const running=(counting?c:s).startedAt!==null
  const completed=counting&&c.finished
  const label=running?'EN MARCHA':completed?'¡TERMINADO!':(counting?value<c.duration:value>0)?'EN PAUSA':'LISTO'
  const f=formatClock(value,{countdown:counting})
  number.textContent=f.main;fraction.textContent=f.fraction
  dialLabel.textContent=counting?'RESTANTE':'TRANSCURRIDO'
  dialSub.textContent=f.main.length>5?'HORA : MIN : SEG':counting?'MIN : SEG':'MIN : SEG · CENT'
  ring.setAttribute('stroke-dasharray',Math.max(0,Math.min(100,counting?100*value/c.duration:100*(value%60000)/60000)).toFixed(3)+' 100')
  clock.classList.toggle('running',running);clock.classList.toggle('complete',completed)
  status.textContent=label
  footer.textContent=completed?'¡Se acabó el tiempo!':running?(counting?'Sigue contando aunque cambies de pestaña':'El cronómetro sigue contando'):'Tú controlas el tiempo'
  modeButtons.forEach(b=>{
   const other=b.dataset.timerMode==='countdown'?c:s
   b.setAttribute('aria-pressed',String(b.dataset.timerMode===state.mode))
   b.classList.toggle('mode-running',other.startedAt!==null)
  })
  start.textContent=running?'Ⅱ Pausar':completed?'▶ Empezar otra vez':(counting?value<c.duration:value>0)?'▶ Continuar':'▶ Iniciar'
  config.hidden=!counting;lapsPanel.hidden=counting;lap.hidden=counting
  lap.disabled=s.startedAt===null||s.laps.length>=MAX_LAPS
  if(!counting)updateLaps()
  presetButtons.forEach(b=>{b.setAttribute('aria-pressed',String(Number(b.dataset.timerDuration)===c.duration));b.disabled=c.startedAt!==null})
  hours.disabled=minutes.disabled=seconds.disabled=form.querySelector('button').disabled=c.startedAt!==null
 }
 modeButtons.forEach(b=>b.onclick=()=>{state.mode=b.dataset.timerMode;announce('');save();render()})
 start.onclick=()=>{
   globalThis.window?.GameAudio?.unlock?.()
   const running=state.mode==='countdown'?state.countdown.startedAt!==null:state.stopwatch.startedAt!==null
   if(state.mode==='countdown'){alertPending=false;state=toggleCountdown(state)}else state=toggleStopwatch(state)
   announce(running?'Reloj en pausa.':'Reloj iniciado.');save();render()
 }
 reset.onclick=()=>{if(state.mode==='countdown')alertPending=false;state=resetClock(state);lastLapCount=-1;announce('Reloj reiniciado.');save();render()}
 lap.onclick=()=>{state=addTimerLap(state);announce('Vuelta '+state.stopwatch.laps.length+' registrada.');save();render()}
 presetButtons.forEach(b=>b.onclick=()=>{alertPending=false;state=setCountdownDuration(state,Number(b.dataset.timerDuration));syncInputs();announce('Duración actualizada.');save();render()})
 form.onsubmit=e=>{e.preventDefault();const ms=timerDuration(hours.value,minutes.value,seconds.value);if(ms===null){validation.textContent='Elige una duración válida de al menos un segundo.';return}alertPending=false;state=setCountdownDuration(state,ms);syncInputs();announce('Duración actualizada.');save();render()}
 vibrate.onchange=()=>{state.vibrate=vibrate.checked;save()}
 function onVisibility(){if(!document.hidden)render()}
 function onPageHide(){save()}
 document.addEventListener('visibilitychange',onVisibility)
 window.addEventListener('pagehide',onPageHide)
 syncInputs();render();interval=setInterval(render,50)
 return {destroy(){if(destroyed)return;destroyed=true;clearInterval(interval);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('pagehide',onPageHide);save()}}
}
