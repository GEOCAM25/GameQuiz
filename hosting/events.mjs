const schema='CREATE TABLE IF NOT EXISTS game_events (id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, created_at INTEGER NOT NULL, payload TEXT NOT NULL)'
const selectSQL='SELECT id, revision, payload FROM game_events WHERE id = ?'
const insertSQL='INSERT OR IGNORE INTO game_events (id, revision, created_at, payload) VALUES (?, 0, ?, ?)'
const updateSQL='UPDATE game_events SET revision = revision + 1, payload = ? WHERE id = ? AND revision = ?'
const ready=new WeakSet(),buckets=new Map()
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Pragma':'no-cache'}})
const fail=(error,status,code)=>json({error,...(code?{code}:{})},status)
const changes=r=>Number(r?.meta?.changes||0)
const validId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
const validToken=token=>typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)))
const digest=async(id,type,token)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+':'+type+':'+token))))
function limited(key,max,span,now){
 if(buckets.size>4000){for(const [k,v]of buckets)if(v.end<=now)buckets.delete(k);while(buckets.size>8000)buckets.delete(buckets.keys().next().value)}
 const old=buckets.get(key),b=old&&old.end>now?old:{count:0,end:now+span};buckets.set(key,b);return ++b.count>max
}
const clean=(v,max,required=false)=>{if(typeof v!=='string')throw Error('Completa los datos del evento.');v=v.trim();if((required&&!v)||v.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v))throw Error('Revisa los datos y su longitud.');return v}
export function normalizeEvent(data){
 const title=clean(data.title,100,true),type=clean(data.type,40,true),place=clean(data.place,180,true),description=clean(data.description??'',1200);
 const date=clean(data.date,10,true),time=clean(data.time,5,true),zone=clean(data.zone,80,true),start=clean(data.start,30,true);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(start)||!Number.isFinite(Date.parse(start)))throw Error('Ingresa una fecha y hora válidas.')
 try{const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(start)).map(x=>[x.type,x.value]));if(date!==parts.year+'-'+parts.month+'-'+parts.day||time!==parts.hour+':'+parts.minute)throw Error()}catch{throw Error('La hora y zona horaria no coinciden.')}
 const capacity=data.capacity??null;
 if(capacity!==null&&(!Number.isInteger(capacity)||capacity<1||capacity>5000))throw Error('El cupo debe ser entre 1 y 5000.')
 return {title,type,place,description,date,time,zone,start,capacity}
}
export function normalizeRSVP(data){
 const name=clean(data.name,80,true),answer=data.answer,companions=data.companions??0;
 if(!['yes','no','maybe'].includes(answer)||!Number.isInteger(companions)||companions<0||companions>20)throw Error('Selecciona una respuesta válida y entre 0 y 20 acompañantes.')
 return {name,answer,companions:answer==='no'?0:companions}
}
async function readBody(request){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('Envía datos JSON válidos.')
 const reader=request.body?.getReader();if(!reader)throw Error('Solicitud inválida.')
 const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,value=''
 for(;;){const {done,value:chunk}=await reader.read();if(done)break;size+=chunk.length;if(size>8192){await reader.cancel();throw Error('Solicitud demasiado grande.')}value+=decoder.decode(chunk,{stream:true})}
 const data=JSON.parse(value+decoder.decode());if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Solicitud inválida.');return data
}
async function init(db){if(!ready.has(db)){await db.prepare(schema).run();ready.add(db)}}
async function record(db,id){const row=await db.prepare(selectSQL).bind(id).first();return row?{id,revision:Number(row.revision),event:JSON.parse(row.payload)}:null}
function totals(event){const t={yes:0,no:0,maybe:0,attending:0};for(const v of Object.values(event.responses)){t[v.answer]++;if(v.answer==='yes')t.attending+=1+v.companions}return t}
function view(r,guestHash,ownerHash){
 const e=r.event,organizer=!!ownerHash&&ownerHash===e.ownerHash,t=totals(e);
 const {title,type,place,description,date,time,zone,start,capacity,closed}=e;
 const publicData={id:r.id,title,type,place,description,date,time,zone,start,capacity,closed,remaining:capacity===null?null:Math.max(0,capacity-t.attending),organizer,myRSVP:guestHash?e.responses[guestHash]||null:null}
 if(organizer){publicData.totals=t;publicData.responses=Object.values(e.responses)}
 return publicData;
}
async function create(db,data,clock){
 let clean;try{clean=normalizeEvent(data)}catch(e){return fail(e.message,400)}
 for(let i=0;i<3;i++){const id=random(16),ownerToken=random(32),ownerHash=await digest(id,'owner',ownerToken),event={...clean,ownerHash,closed:false,responses:{}}
 if(changes(await db.prepare(insertSQL).bind(id,clock(),JSON.stringify(event)).run()))return json({...view({id,event},null,ownerHash),ownerToken},201)}
 return fail('No pudimos crear el evento.',503)
}
async function handle(request,db,clock){
 const path=new URL(request.url).pathname,action=path.split('/').pop()
 if(!['/api/events/create','/api/events/lookup','/api/events/rsvp','/api/events/status','/api/events/edit'].includes(path))return fail('Herramienta no encontrada.',404)
 if(request.method!=='POST')return fail('Método no permitido.',405)
 if(!db)return fail('El evento necesita conexión con el servidor.',503)
 let data;try{data=await readBody(request)}catch(e){return fail(e instanceof SyntaxError?'Solicitud inválida.':e.message,400)}
 const now=clock(),ip=request.headers.get('CF-Connecting-IP')||'local'
 if(limited('all:'+ip,240,60000,now))return fail('Demasiadas solicitudes. Espera un momento.',429)
 if(action==='create'){if(limited('create:'+ip,8,60000,now))return fail('Espera un minuto antes de crear otro evento.',429);await init(db);return create(db,data,clock)}
 if(!validId(data.id))return fail('El enlace no es válido.',400)
 if(limited('event:'+ip+':'+data.id,180,60000,now))return fail('Espera un momento y vuelve a intentar.',429)
 await init(db);let r=await record(db,data.id)
 if(!r)return fail('No encontramos el evento. Revisa el enlace.',404)
 const gHash=validToken(data.guestToken)?await digest(data.id,'guest',data.guestToken):null
 const oHash=validToken(data.ownerToken)?await digest(data.id,'owner',data.ownerToken):null
 if(action==='lookup')return json(view(r,gHash,oHash))
 if(action==='rsvp'&&!gHash)return fail('No se pudo identificar este navegador.',400)
 if(['status','edit'].includes(action)&&(!oHash||oHash!==r.event.ownerHash))return fail('Solo el organizador puede administrar el evento.',403)
 if(action==='status'&&typeof data.closed!=='boolean')return fail('Estado inválido.',400)
 let clean;
 try{if(action==='rsvp')clean=normalizeRSVP(data);else if(action==='edit')clean=normalizeEvent(data)}catch(e){return fail(e.message,400)}
 if(action==='rsvp'&&limited('rsvp:'+ip+':'+data.id+':'+gHash,30,60000,now))return fail('Espera un momento antes de actualizar tu respuesta.',429)
 for(let i=0;i<64;i++){
  const e=r.event;
  if(action==='rsvp'){
   if(e.closed)return fail('Este evento cerró sus confirmaciones.',409,'EVENT_CLOSED')
   const previous=e.responses[gHash],t=totals(e);if(!previous&&Object.keys(e.responses).length>=1000)return fail('Este evento alcanzó su límite de respuestas.',409)
   const next=t.attending-(previous?.answer==='yes'?1+previous.companions:0)+(clean.answer==='yes'?1+clean.companions:0)
   if(e.capacity!==null&&next>e.capacity)return fail('No quedan suficientes cupos. Reduce tus acompañantes o elige Quizás.',409,'EVENT_FULL')
   e.responses[gHash]=clean
  }else if(action==='edit'){
   if(clean.capacity!==null&&clean.capacity<totals(e).attending)return fail('El nuevo cupo no puede ser menor a las personas ya confirmadas.',409,'EVENT_FULL')
   Object.assign(e,clean)
  }else e.closed=data.closed;
  if(changes(await db.prepare(updateSQL).bind(JSON.stringify(e),data.id,r.revision).run()))return json(view(r,gHash,oHash))
  r=await record(db,data.id);if(!r)return fail('No encontramos el evento.',404)
 }
 return fail('Hay muchas respuestas a la vez. Vuelve a intentar.',409)
}
export async function eventAPI(request,db,clock=Date.now){
 const origin=request.headers.get('Origin'),same=new URL(request.url).origin
 if(origin&&origin!==same&&origin!=='https://geocam25.github.io')return fail('Origen no permitido.',403)
 let response
 if(request.method==='OPTIONS')response=new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Cache-Control':'no-store'}})
 else try{response=await handle(request,db,clock)}catch{response=fail('El servidor de eventos no está disponible. Vuelve a intentar.',503)}
 if(origin&&origin!==same){response.headers.set('Access-Control-Allow-Origin',origin);response.headers.set('Vary','Origin')}
 return response
}
export function createMemoryEventDB(){
 const records=new Map()
 return {prepare(query){
 const bind=(...args)=>({first:()=>{if(query!==selectSQL)throw Error('Query desconocida');const r=records.get(args[0]);return r?{...r}:null},run:()=>{
 if(query===schema)return {meta:{changes:0}}
 if(query===insertSQL){const [id,created_at,payload]=args;if(records.has(id))return {meta:{changes:0}};records.set(id,{id,created_at,revision:0,payload});return {meta:{changes:1}}}
 if(query===updateSQL){const [payload,id,revision]=args,r=records.get(id);if(!r||r.revision!==revision)return {meta:{changes:0}};records.set(id,{...r,payload,revision:revision+1});return {meta:{changes:1}}}
 throw Error('Query desconocida')
 }});return {bind,run:()=>bind().run()}
 }}
}
export function createSQLiteEventDB(sql){
 sql.exec(schema)
 return {prepare(query){const stmt=sql.prepare(query),bind=(...args)=>({first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})});return {bind,run:()=>bind().run()}}}
}
