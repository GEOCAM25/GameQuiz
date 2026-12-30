// Local reminders. A calendar export is the only path to OS-level alerts.
export const DAY_STORAGE_KEY='gq-tool-days-v1'
const LEDGER_KEY='gq-day-reminders-shown-v1'
const pad=n=>String(n).padStart(2,'0')
const localDate=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
const dateParts=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');if(!m)return null;const [,y,month,day]=m.map(Number);const d=new Date(y,month-1,day,12);return y>=1900&&y<=2199&&d.getFullYear()===y&&d.getMonth()===month-1&&d.getDate()===day?{y,month,day}:null}
const validTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s)
export function normalizeReminder(value,eventTime='',now=Date.now()){
 return {enabled:value?.enabled===true,time:validTime(value?.time)?value.time:validTime(eventTime)?eventTime:'09:00',since:Number.isFinite(value?.since)&&value.since>=0?value.since:now}
}
export function reminderAt(event,year){
 const p=dateParts(event?.date);if(!p)return null
 const y=year??p.y,day=Math.min(p.day,new Date(y,p.month,0,12).getDate()),{time}=normalizeReminder(event.reminder,event.time)
 const [h,m]=time.split(':').map(Number)
 return new Date(y,p.month-1,day,h,m,0,0)
}
export function latestReminder(event,now=Date.now()){
 const p=dateParts(event?.date),base=reminderAt(event)
 if(!p||!base||+base>now)return null
 if(!event.annual)return base
 const year=new Date(now).getFullYear(),thisYear=reminderAt(event,year)
 return +thisYear>now?reminderAt(event,year-1):thisYear
}
export function nextReminder(event,now=Date.now()){
 const p=dateParts(event?.date),base=reminderAt(event)
 if(!p||!base)return null
 if(+base>=now)return base
 if(!event.annual)return null
 const year=new Date(now).getFullYear(),thisYear=reminderAt(event,year)
 return +thisYear>=now?thisYear:reminderAt(event,year+1)
}
const safeId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(id)
export function dueDayReminders(events,ledger={},now=Date.now()){
 const due=[]
 for(const event of events.slice(0,60)){
  if(!safeId(event?.id)||typeof event.name!=='string'||!event.reminder?.enabled)continue
  const reminder=normalizeReminder(event.reminder,event.time,now),date=latestReminder(event,now)
  // A historical event doesn't alert when just enabled. For an enabled
  // occurrence, late catch-up still works after leaving the PWA closed.
  if(!date||+date<reminder.since)continue
  const key=event.id+'@'+localDate(date)
  if(Object.hasOwn(ledger,key))continue
  due.push({key,event,date})
 }
 return due.sort((a,b)=>a.date-b.date)
}
const icsText=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')
// RFC 5545 line folding at 75 octets, not JavaScript code units.
function fold(line){
 const encoder=new TextEncoder();let out='',count=0
 for(const ch of line){const bytes=encoder.encode(ch).length;if(count+bytes>75){out+='\r\n ';count=1}out+=ch;count+=bytes}
 return out
}
function icsLocal(d){return localDate(d).replaceAll('-','')+'T'+pad(d.getHours())+pad(d.getMinutes())+'00'}
export function dayReminderICS(event,now=Date.now()){
 if(!safeId(event?.id)||typeof event.name!=='string'||!event.name.trim())throw Error('Fecha inválida.')
 const next=nextReminder(event,now)
 if(!next)throw Error('Esta fecha ya pasó. Edita la fecha o activa la repetición anual.')
 const p=dateParts(event.date)
 const stamp=new Date(now).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
 const summary=icsText('Recordatorio: '+event.name.slice(0,100))
 const description=icsText('Fecha importante en GameQuiz: '+event.name.slice(0,100)+(event.time?' · Hora del evento: '+event.time:'')+(event.annual&&p.month===2&&p.day===29?' · 29 de febrero; 28 de febrero en años no bisiestos.':'')+'. Hora del recordatorio local del dispositivo.')
 const rule=event.annual?(p.month===2&&p.day===29?'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1':'RRULE:FREQ=YEARLY;BYMONTH='+p.month+';BYMONTHDAY='+p.day):null
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GameQuiz//Contador de dias//ES','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:gq-days-'+event.id+'@gamequiz.local','DTSTAMP:'+stamp,'DTSTART:'+icsLocal(next),'SUMMARY:'+summary,'DESCRIPTION:'+description,...(rule?[rule]:[]),'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+summary,'END:VALARM','END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
function getStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
// Can run on every app route. No background notifications are claimed.
// Queue all eligible alerts (one per occurrence), display with a dismiss button.
let activeScheduler=null
export function startDayReminderHeartbeat(){
 if(activeScheduler)return activeScheduler
 let stopped=false,banner=null,queue=[],inMemory={}
 const tick=()=>{
  if(stopped||document.hidden)return
  const list=getStorage(DAY_STORAGE_KEY,{events:[]})?.events
  if(!Array.isArray(list))return
  const saved=getStorage(LEDGER_KEY,{})
  const ledger={...(saved&&typeof saved==='object'?saved:{}),...inMemory}
  const queued=new Set(queue.map(item=>item.key))
  const candidates=dueDayReminders(list,ledger).filter(item=>!queued.has(item.key))
  queue.push(...candidates)
  show()
 }
 function show(){
  if(stopped||document.hidden||banner||!queue.length)return
  const saved=getStorage(LEDGER_KEY,{})
  // Recheck immediately before showing, in case another tab showed it or
  // the user disabled/deleted the reminder while it was waiting.
  const live=getStorage(DAY_STORAGE_KEY,{events:[]})?.events
  const eligible=new Set(dueDayReminders(Array.isArray(live)?live:[],{...(saved&&typeof saved==='object'?saved:{}),...inMemory}).map(item=>item.key))
  while(queue.length&&!eligible.has(queue[0].key))queue.shift()
  if(!queue.length)return
  const item=queue.shift(),el=document.createElement('section')
  el.className='day-reminder-banner';el.setAttribute('role','alert')
  const symbol=document.createElement('span');symbol.className='day-reminder-symbol';symbol.textContent='🔔'
  const content=document.createElement('div'),heading=document.createElement('strong'),copy=document.createElement('p')
  heading.textContent='¡Tu fecha importante!';copy.textContent=item.event.name.slice(0,100)+' · '+localDate(item.date)
  content.append(heading,copy)
  const close=document.createElement('button');close.type='button';close.textContent='Entendido';close.className='btn btn-primary';close.onclick=()=>{el.remove();banner=null;show()}
  el.append(symbol,content,close);document.body.append(el);banner=el
  // Native popover is optional: it places alerts above the app's modal
  // surfaces; fixed positioning remains the fallback.
  if(typeof el.showPopover==='function'){try{el.setAttribute('popover','manual');el.showPopover()}catch{el.removeAttribute('popover')}}
  inMemory[item.key]=Date.now()
  const ledger={...(saved&&typeof saved==='object'?saved:{}),...inMemory}
  const keep=Object.fromEntries(Object.entries(ledger).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,500))
  try{localStorage.setItem(LEDGER_KEY,JSON.stringify(keep))}catch{}
  // Existing single-note SFX also uses the app's effects/haptics preferences.
  try{globalThis.window?.GameAudio?.sfx('count');if(globalThis.window?.GameAudio?.haptics)navigator.vibrate?.([100,70,100])}catch{}
 }
 const interval=setInterval(tick,1000)
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('pageshow',tick)
 window.addEventListener('storage',tick)
 activeScheduler={destroy(){stopped=true;clearInterval(interval);document.removeEventListener('visibilitychange',tick);window.removeEventListener('pageshow',tick);window.removeEventListener('storage',tick);banner?.remove();banner=null;activeScheduler=null},check:tick}
 tick()
 return activeScheduler
}
