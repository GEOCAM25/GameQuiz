// Calendar-based day counter. All input dates are local civil dates, not UTC.
import {esc} from './ui.mjs'
import {sharePayload} from './share.mjs'
import {DAY_STORAGE_KEY,normalizeReminder,nextReminder,dayReminderICS} from './day-reminders.mjs'
const KEY=DAY_STORAGE_KEY, MAX_EVENTS=60
export const DAY_CATEGORIES=Object.freeze({birthday:['Cumpleaños','🎂','#b34fb9'],anniversary:['Aniversario','💝','#d6537b'],travel:['Viaje','✈️','#287cb6'],party:['Celebración','🎉','#7954ce'],goal:['Meta','🏆','#198b77'],other:['Otro','🗓️','#5261c8']})
const colors=['#b34fb9','#d6537b','#287cb6','#7954ce','#198b77','#5261c8','#a66a19','#30556a']
const emojis=['🎂','💝','✈️','🎉','🏆','🗓️','🎓','🎄','🏝️','🎮','💍','🏠','⭐','💪']
const pad=n=>String(n).padStart(2,'0')
const leap=y=>y%4===0&&(y%100!==0||y%400===0)
const monthDays=(y,m)=>[31,leap(y)?29:28,31,30,31,30,31,31,30,31,30,31][m-1]
export function parseCivilDate(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'')
 if(!m)return null
 const [,y,mn,d]=m.map(Number)
 return y>=1900&&y<=2199&&mn>=1&&mn<=12&&d>=1&&d<=monthDays(y,mn)?{year:y,month:mn,day:d}:null
}
export function parseLocalTime(value){if(value===''||value===undefined||value===null)return {hours:0,minutes:0};if(typeof value!=='string')return null;const m=/^(\d{2}):(\d{2})$/.exec(value);if(!m||+m[1]>23||+m[2]>59)return null;return {hours:+m[1],minutes:+m[2]}}
export function eventDate(event,year){const p=parseCivilDate(event.date),t=parseLocalTime(event.time);if(!p||!t)return null;const y=year??p.year;return new Date(y,p.month-1,Math.min(p.day,monthDays(y,p.month)),t.hours,t.minutes,0,0)}
const civilOrdinal=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
export function eventTarget(event,now=Date.now()){
 const base=eventDate(event);if(!base||!event.annual||now<base.getTime())return base
 const y=new Date(now).getFullYear(),candidate=eventDate(event,y)
 if(event.mode==='elapsed')return candidate.getTime()>now?eventDate(event,y-1):candidate
 if(!event.time&&civilOrdinal(candidate)===civilOrdinal(new Date(now)))return candidate
 return candidate.getTime()<now?eventDate(event,y+1):candidate
}
export function calendarDuration(a,b){
 const earlier=new Date(Math.min(+a,+b)),later=new Date(Math.max(+a,+b))
 if(!Number.isFinite(+earlier)||!Number.isFinite(+later))throw new RangeError('Fecha inválida')
 let days=civilOrdinal(later)-civilOrdinal(earlier),anchor=new Date(earlier)
 anchor.setDate(earlier.getDate()+days)
 if(+anchor>+later){days--;anchor=new Date(earlier);anchor.setDate(earlier.getDate()+days)}
 const remainder=Math.max(0,Math.floor((+later-+anchor)/1000))
 return {days,hours:Math.floor(remainder/3600),minutes:Math.floor(remainder/60)%60,seconds:remainder%60}
}
export function dayCounter(event,now=Date.now()){
 const target=eventTarget(event,now)
 if(!target)return null
 const today=!event.time&&civilOrdinal(target)===civilOrdinal(new Date(now))
 const delta=today&&event.mode==='countdown'?0:+target-now
 return {target,delta,past:delta<0,...(delta===0?{days:0,hours:0,minutes:0,seconds:0}:calendarDuration(now,+target))}
}
const idValid=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(id)
const newId=()=>globalThis.crypto?.randomUUID?.()||'e-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
export function sanitizeDayEvent(raw){
 if(!raw||typeof raw!=='object'||typeof raw.name!=='string'||!parseCivilDate(raw.date)||!parseLocalTime(raw.time))return null
 const name=raw.name.trim().slice(0,100);if(!name)return null
 const category=Object.hasOwn(DAY_CATEGORIES,raw.category)?raw.category:'other'
 return {id:idValid(raw.id)?raw.id:newId(),name,date:raw.date,time:typeof raw.time==='string'?raw.time:'',category,color:colors.includes(raw.color)?raw.color:DAY_CATEGORIES[category][2],emoji:emojis.includes(raw.emoji)?raw.emoji:DAY_CATEGORIES[category][1],mode:raw.mode==='elapsed'?'elapsed':'countdown',annual:raw.annual===true,reminder:normalizeReminder(raw.reminder,raw.time)}
}
export function sortDayEvents(list,now=Date.now(),sort='nearest'){
 return [...list].sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'es'):Math.abs(dayCounter(a,now).delta)-Math.abs(dayCounter(b,now).delta)||a.name.localeCompare(b.name,'es'))
}
function load(){try{const raw=JSON.parse(localStorage.getItem(KEY));return {events:(Array.isArray(raw?.events)?raw.events:[]).slice(0,MAX_EVENTS).map(sanitizeDayEvent).filter(Boolean),sort:raw?.sort==='name'?'name':'nearest'}}catch{return {events:[],sort:'nearest'}}}
export function encodeDayEvent(event){const valid=sanitizeDayEvent(event);if(!valid)throw new Error('Fecha inválida');const {id,reminder,...shared}=valid;return JSON.stringify(shared)}
export function decodeDayEvent(value){if(typeof value!=='string'||value.length>1400)return null;try{const parsed=JSON.parse(value);return sanitizeDayEvent({...parsed,id:undefined,reminder:undefined})}catch{return null}}
function formatDate(d){return new Intl.DateTimeFormat('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d)}
const label=(event,count)=>count.delta===0?'¡Es hoy!':count.past?'Han pasado':event.mode==='elapsed'?'Comienza en':'Faltan'
function dateString(event,target){return formatDate(target)+(event.time?' · '+pad(target.getHours())+':'+pad(target.getMinutes()):'')}
const alertDateFormat=new Intl.DateTimeFormat('es-CL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const units=c=>[['days','días',c.days],['hours','horas',c.hours],['minutes','min',c.minutes],['seconds','seg',c.seconds]]
const info=e=>e.annual?'Cada año · '+(e.mode==='elapsed'?'desde la última fecha':'próxima fecha'):e.mode==='elapsed'?'Tiempo transcurrido':'Cuenta regresiva'
export function renderCountdownTool(root){
 let state=load(),active=null,disposed=false,lastOrder=''
 const incoming=new URLSearchParams(location.search).get('fecha')
 let importEvent=incoming?decodeDayEvent(incoming):null
 root.innerHTML=`<section class="daycounter" aria-labelledby="daycounter-title">
 <header class="daycounter-intro"><div><span class="daycounter-kicker">TUS MOMENTOS IMPORTANTES</span><h2 id="daycounter-title">Cada día cuenta</h2><p>Descubre cuánto falta para ese gran día, o cuánto ha pasado desde entonces.</p></div><span class="daycounter-hero" aria-hidden="true">🗓️<i>✨</i></span></header>
 <div id="daycounter-import" class="daycounter-import" hidden></div>
 <div class="daycounter-list-head"><div><h3>Mis fechas</h3><small>Guardadas aquí, incluso sin internet.</small></div><button type="button" class="btn btn-primary" id="daycounter-add">＋ Añadir fecha</button></div>
 <div class="daycounter-sort-row"><span id="daycounter-count"></span><label>Ordenar <select id="daycounter-sort"><option value="nearest">Más cercanas</option><option value="name">Por nombre</option></select></label></div>
 <div id="daycounter-list" class="daycounter-list"></div>
 <form id="daycounter-form" class="daycounter-form" hidden>
   <div class="daycounter-form-head"><h3 id="daycounter-form-title">Nueva fecha</h3><button type="button" class="btn btn-outline" id="daycounter-cancel">Cancelar</button></div>
   <label>¿Qué quieres recordar?<input name="name" required maxlength="100" placeholder="Ej. Nuestro próximo viaje"></label>
   <label>Categoría<select name="category">${Object.entries(DAY_CATEGORIES).map(([key,[l,emoji]])=>`<option value="${key}">${emoji} ${l}</option>`).join('')}</select></label>
   <div class="daycounter-form-row"><label>Fecha<input name="date" type="date" min="1900-01-01" max="2199-12-31" required></label><label>Hora (opcional)<input name="time" type="time"></label></div>
   <label>Tipo de contador<select name="mode"><option value="countdown">Cuenta regresiva</option><option value="elapsed">Tiempo transcurrido</option></select></label>
   <label class="daycounter-annual"><input type="checkbox" name="annual"><span><b>Se repite cada año</b><small>El 29 de febrero se celebra el 28 en años no bisiestos.</small></span></label>
   <fieldset class="daycounter-reminder-settings"><legend>🔔 Recordatorio</legend><label class="daycounter-annual"><input name="reminderEnabled" type="checkbox"><span><b>Avisarme dentro de GameQuiz</b><small>Si estás jugando o cuando vuelvas a abrir la app.</small></span></label><label>Hora del aviso <input name="reminderTime" type="time" required></label><p>Para recibirlo aun con GameQuiz cerrada, guarda tu fecha y usa «Calendario» en la tarjeta. Debes añadir el evento y permitir los avisos en la app de calendario.</p></fieldset>
   <fieldset><legend>Personaliza el icono</legend><div class="daycounter-options">${emojis.map(e=>`<label class="daycounter-symbol"><input type="radio" name="emoji" value="${e}"><span>${e}</span></label>`).join('')}</div></fieldset>
   <fieldset><legend>Color de tarjeta</legend><div class="daycounter-options">${colors.map(c=>`<label class="daycounter-color" style="--day-color:${c}"><input type="radio" name="color" value="${c}" aria-label="Color ${c}"><span></span></label>`).join('')}</div></fieldset>
   <p id="daycounter-error" role="alert"></p><button type="submit" class="btn btn-primary full">Guardar fecha</button>
 </form>
 <p id="daycounter-status" role="status"></p><div class="daycounter-note">ℹ️ Las fechas se calculan con el calendario y la hora local de este dispositivo. Los avisos de GameQuiz aparecen mientras está abierta o al volver. Para avisos incluso con GameQuiz cerrada, añade el recordatorio al calendario del dispositivo y habilita sus notificaciones. Si editas una fecha, modifica o elimina manualmente la versión anterior en tu calendario antes de volver a importarla.</div>
 </section>`
 const q=id=>root.querySelector('#daycounter-'+id),form=q('form'),list=q('list'),sort=q('sort')
 const field=name=>form.elements.namedItem(name),save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{q('status').textContent='No se pudo guardar en este dispositivo.';return false}}
 sort.value=state.sort
 const message=t=>{q('status').textContent=t}
 function discardImport(){importEvent=null;q('import').hidden=true;const u=new URL(location.href);u.searchParams.delete('fecha');try{history.replaceState(history.state,'',u)}catch{}}
 if(incoming){
  const panel=q('import');panel.hidden=false
  if(importEvent){panel.innerHTML=`<strong>${esc(importEvent.emoji+' '+importEvent.name)}</strong><p>Te compartieron esta fecha: ${esc(dateString(importEvent,eventDate(importEvent)))}. Solo se añade si tú quieres.</p><div><button class="btn btn-primary" id="daycounter-import-save" type="button">Añadir a mis fechas</button><button class="btn btn-outline" id="daycounter-import-cancel" type="button">No, gracias</button></div>`;q('import-save').onclick=()=>{if(state.events.length>=MAX_EVENTS){message('Ya tienes 60 fechas guardadas. Borra alguna primero.');return}state.events.push(importEvent);if(save())message('Fecha añadida.');discardImport();refresh(true)};q('import-cancel').onclick=discardImport}
  else{panel.textContent='El enlace de fecha no es válido.';const b=document.createElement('button');b.type='button';b.textContent='Cerrar';b.className='btn btn-outline';b.onclick=discardImport;panel.append(b)}
 }
 function edit(event=null){
  active=event?.id??null;form.reset()
  const current=new Date(),today=current.getFullYear()+'-'+pad(current.getMonth()+1)+'-'+pad(current.getDate())
  const e=event??{name:'',date:today,time:'',category:'other',mode:'countdown',annual:false,color:DAY_CATEGORIES.other[2],emoji:DAY_CATEGORIES.other[1]}
  for(const name of ['name','date','time','category','mode','emoji','color'])field(name).value=e[name]
  field('annual').checked=e.annual;const reminder=normalizeReminder(e.reminder,e.time);field('reminderEnabled').checked=reminder.enabled;field('reminderTime').value=reminder.time;q('error').textContent='';q('form-title').textContent=active?'Editar fecha':'Nueva fecha';form.hidden=false;form.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});field('name').focus({preventScroll:true})
 }
 field('time').onchange=()=>{if(!active&&!field('reminderEnabled').checked)field('reminderTime').value=field('time').value||'09:00'}
 field('category').onchange=()=>{const c=field('category').value;field('emoji').value=DAY_CATEGORIES[c][1];field('color').value=DAY_CATEGORIES[c][2];field('annual').checked=c==='birthday'||c==='anniversary'}
 q('add').onclick=()=>{if(state.events.length>=MAX_EVENTS){message('Puedes guardar hasta 60 fechas.');return}edit()}
 q('cancel').onclick=()=>{form.hidden=true;active=null;q('add').focus()}
 form.onsubmit=e=>{
  e.preventDefault();const raw=Object.fromEntries(new FormData(form));raw.annual=field('annual').checked;raw.id=active??newId();const previous=state.events.find(x=>x.id===active);const enabled=field('reminderEnabled').checked;raw.reminder={enabled,time:field('reminderTime').value,since:enabled&&previous?.reminder?.enabled?previous.reminder.since:Date.now()};const event=sanitizeDayEvent(raw)
  if(!event){q('error').textContent='Escribe un nombre y elige una fecha válida.';return}
  if(active){state.events=state.events.map(x=>x.id===active?event:x)}else if(state.events.length<MAX_EVENTS)state.events.push(event);else{q('error').textContent='Alcanzaste el límite de 60 fechas.';return}
  if(save())message('Fecha guardada.');form.hidden=true;active=null;refresh(true);q('add').focus()
 }
 sort.onchange=()=>{state.sort=sort.value;save();refresh(true)}
 function refresh(rebuild=false){
  if(disposed)return
  const now=Date.now(),ordered=sortDayEvents(state.events,now,state.sort),order=ordered.map(e=>e.id).join(',')
  q('count').textContent=state.events.length+(state.events.length===1?' fecha':' fechas')
  if(rebuild||order!==lastOrder||!list.children.length){
   lastOrder=order
   list.innerHTML=ordered.length?ordered.map(e=>`<article class="daycounter-card" data-day-id="${esc(e.id)}" style="--day-accent:${e.color}"><div class="daycounter-card-head"><span class="daycounter-card-icon">${e.emoji}</span><div><small>${esc(DAY_CATEGORIES[e.category][0])}</small><h3>${esc(e.name)}</h3><span data-date></span></div><span class="daycounter-repeat" ${e.annual?'':'hidden'} title="Repite cada año" aria-label="Repite cada año">↻</span></div><div class="daycounter-card-value"><span data-label></span><div class="daycounter-digits" role="timer" aria-live="off">${units({days:0,hours:0,minutes:0,seconds:0}).map(([key,l])=>`<div><b data-unit="${key}">00</b><small>${l}</small></div>`).join('')}</div></div><div class="daycounter-card-reminder"><span><strong>${e.reminder.enabled?'🔔 Aviso activado':'🔕 Sin aviso'}</strong><small data-reminder-next>${esc(e.reminder.time)} · Hora local</small></span><button type="button" data-action="reminder" aria-pressed="${e.reminder.enabled}">${e.reminder.enabled?'Desactivar':'Activar'}</button><button type="button" data-action="ics">＋ Calendario</button></div><div class="daycounter-card-footer"><small>${info(e)}</small><div><button type="button" data-action="share">Compartir</button><button type="button" data-action="edit">Editar</button><button type="button" class="daycounter-delete" data-action="delete" aria-label="Eliminar ${esc(e.name)}">×</button></div></div></article>`).join(''):'<div class="daycounter-empty"><span aria-hidden="true">📆</span><b>Un día especial está por llegar</b><p>Añade un cumpleaños, una meta o esa próxima aventura.</p><button type="button" class="btn btn-outline" id="daycounter-empty-add">Crear mi primera fecha</button></div>'
   q('empty-add')?.addEventListener('click',()=>edit())
  }
  const elements=list.querySelectorAll('[data-day-id]')
  elements.forEach((card,i)=>{
   const e=ordered[i],count=dayCounter(e,now)
   card.querySelector('[data-date]').textContent=dateString(e,count.target)
   card.querySelector('[data-label]').textContent=label(e,count)
   const alertDate=nextReminder(e,now),reminderText=card.querySelector('[data-reminder-next]')
   reminderText.textContent=e.reminder.enabled?(alertDate?'Próximo: '+alertDateFormat.format(alertDate):'Fecha pasada · '+e.reminder.time):e.reminder.time+' · Hora local'
   for(const [key,,value] of units(count))card.querySelector('[data-unit="'+key+'"]').textContent=pad(value)
  })
 }
 list.onclick=e=>{
  const button=e.target.closest('[data-action]');if(!button)return
  const card=button.closest('[data-day-id]'),event=state.events.find(v=>v.id===card?.dataset.dayId);if(!event)return
  switch(button.dataset.action){
   case 'edit':edit(event);break
   case 'reminder':{event.reminder={...event.reminder,enabled:!event.reminder.enabled,since:Date.now()};if(save())message(event.reminder.enabled?'Aviso activado a las '+event.reminder.time+'. Para avisos con la app cerrada, añádelo al calendario.':'Aviso de GameQuiz desactivado. Si lo añadiste al calendario, elimina o desactiva ese aviso allí.');refresh(true);break}
   case 'ics':{try{const ics=dayReminderICS(event),blob=new Blob([ics],{type:'text/calendar;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='recordatorio-gamequiz.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);message('Abre el archivo .ics en tu calendario, añade el evento y permite sus notificaciones. Si ya lo añadiste antes, elimina o actualiza la versión anterior.')}catch(err){message(err?.message||'No pudimos exportar el recordatorio.')}break}
   case 'delete':if(confirm('¿Eliminar esta fecha y su aviso de GameQuiz? Si la añadiste al calendario, elimínala también allí.')){state.events=state.events.filter(v=>v.id!==event.id);if(active===event.id){active=null;form.hidden=true}if(save())message('Fecha eliminada.');refresh(true)}break
   case 'share':{const url=new URL(location.pathname,location.origin);url.searchParams.set('herramienta','contador');url.searchParams.set('fecha',encodeDayEvent(event));sharePayload({title:event.name+' · GameQuiz',text:event.emoji+' '+event.name+' · '+dateString(event,eventTarget(event)),url:url.href},'Comparte esta fecha');break}
  }
 }
 refresh(true);const interval=setInterval(()=>refresh(),1000),onVisible=()=>{if(!document.hidden)refresh()}
 document.addEventListener('visibilitychange',onVisible)
 return {destroy(){disposed=true;clearInterval(interval);document.removeEventListener('visibilitychange',onVisible);list.onclick=null}}
}
