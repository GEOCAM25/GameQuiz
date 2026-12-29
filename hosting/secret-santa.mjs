import {normalizeSantaDraw,santaDerangement,santaRandomHex,santaNewPin,santaNormalizePin,santaPinValid,santaPinDigest,santaEqual} from '../arcade/secret-santa-core.mjs'

// A whole draw in one durable row. A conditional revision update is the only
// claim operation (no process-local flags); concurrent Workers cannot both win.
const schema='CREATE TABLE IF NOT EXISTS game_secret_santa (id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, created_at INTEGER NOT NULL, payload TEXT NOT NULL)'
const selectSQL='SELECT id, revision, payload FROM game_secret_santa WHERE id = ?'
const insertSQL='INSERT OR IGNORE INTO game_secret_santa (id, revision, created_at, payload) VALUES (?, 0, ?, ?)'
const updateSQL='UPDATE game_secret_santa SET revision = revision + 1, payload = ? WHERE id = ? AND revision = ?'
const readyDBs=new WeakSet()
const buckets=new Map()
const bodyLimit=16384
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Pragma':'no-cache'}})
const fail=(error,status,code)=>json({error,...(code?{code}:{})},status)
const changes=r=>Number(r?.meta?.changes||0)
const groupValid=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
const personValid=id=>typeof id==='string'&&/^[a-f0-9]{16}$/.test(id)
function limited(key,max,span,now){
 if(buckets.size>4000){for(const [k,v]of buckets)if(v.end<=now)buckets.delete(k);while(buckets.size>8000)buckets.delete(buckets.keys().next().value)}
 const old=buckets.get(key),b=old&&old.end>now?old:{count:0,end:now+span};buckets.set(key,b);return ++b.count>max
}
async function readInput(request){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('Envía datos JSON válidos.')
 const reader=request.body?.getReader();if(!reader)throw Error('Solicitud inválida.')
 let size=0,value='';const decoder=new TextDecoder('utf-8',{fatal:true})
 for(;;){const {done,value:chunk}=await reader.read();if(done)break;size+=chunk.length;if(size>bodyLimit){await reader.cancel();throw Error('Solicitud demasiado grande.')}value+=decoder.decode(chunk,{stream:true})}
 const data=JSON.parse(value+decoder.decode());if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Solicitud inválida.')
 return data
}
async function init(db){if(!readyDBs.has(db)){await db.prepare(schema).run();readyDBs.add(db)}}
async function drawRecord(db,id){const row=await db.prepare(selectSQL).bind(id).first();return row?{id:row.id,revision:Number(row.revision),draw:JSON.parse(row.payload)}:null}
function publicDraw(record){
 const {title,date,budget,note,people}=record.draw
 return {title,date,budget,note,people:people.map(({id,name})=>({id,name}))}
}
async function createDraw(db,data,clock){
 let request;try{request=normalizeSantaDraw(data)}catch(e){return fail(e.message,400)}
 const {names,...details}=request
 for(let attempt=0;attempt<3;attempt++){
  const id=santaRandomHex(16),permutation=santaDerangement(names.length)
  const ids=names.map(()=>santaRandomHex(8));if(new Set(ids).size!==ids.length)continue
  const used=new Set(),personal=[]
  for(let i=0;i<names.length;i++){let pin;do{pin=santaNewPin()}while(used.has(pin));used.add(pin);personal.push({id:ids[i],name:names[i],pin})}
  const people=await Promise.all(personal.map(async(p,i)=>({id:p.id,name:p.name,assigned:ids[permutation[i]],pinHash:await santaPinDigest(id,p.id,p.pin),revealedAt:null})))
  if(changes(await db.prepare(insertSQL).bind(id,clock(),JSON.stringify({...details,people})).run()))return json({id,...details,people:personal},201)
 }
 return fail('No pudimos crear el sorteo. Intenta nuevamente.',503)
}
async function authenticate(group,record,data){
 const personId=data.personId,pin=santaNormalizePin(data.pin)
 if(!personValid(personId)||!santaPinValid(pin))return null
 const person=record.draw.people.find(p=>p.id===personId)
 if(!person)return null
 const digest=await santaPinDigest(group,personId,pin)
 return santaEqual(person.pinHash,digest)?person:null
}
async function handle(request,db,clock){
 const path=new URL(request.url).pathname
 if(!['/api/secret-santa/create','/api/secret-santa/lookup','/api/secret-santa/verify','/api/secret-santa/claim'].includes(path))return fail('Herramienta no encontrada.',404)
 if(request.method!=='POST')return fail('Método no permitido.',405)
 if(!db)return fail('El sorteo necesita conexión con el servidor. Intenta más tarde.',503)
 let data;try{data=await readInput(request)}catch(e){return fail(e instanceof SyntaxError?'Solicitud inválida.':e.message,400)}
 const now=clock(),ip=request.headers.get('CF-Connecting-IP')||'local'
 if(limited('all:'+ip,160,60000,now))return fail('Demasiadas solicitudes. Espera un momento.',429)
 if(path.endsWith('/create')){
  if(limited('create:'+ip,8,60000,now))return fail('Espera un minuto antes de crear otro sorteo.',429)
  await init(db);return createDraw(db,data,clock)
 }
 const id=data.id
 if(!groupValid(id))return fail('El enlace no es válido.',400)
 if(limited('draw:'+ip+':'+id,120,60000,now))return fail('Espera un momento y vuelve a intentar.',429)
 await init(db)
 let record=await drawRecord(db,id)
 if(!record)return fail('No encontramos el sorteo. Revisa el enlace.',404)
 if(path.endsWith('/lookup'))return json(publicDraw(record))
 if(limited('pin:'+ip+':'+id+':'+String(data.personId).slice(0,16),14,60000,now))return fail('Espera un minuto antes de verificar el código otra vez.',429)
 let person=await authenticate(id,record,data)
 if(!person)return fail('El código no corresponde al participante seleccionado. Revisa ambos datos.',401,'INVALID_PIN')
 if(person.revealedAt!==null)return fail('Este amigo secreto ya se reveló una vez. No podemos volver a mostrarlo.',409,'ALREADY_REVEALED')
 if(path.endsWith('/verify'))return json({ok:true,name:person.name})
 if(data.confirm!==true)return fail('Debes aceptar que solo podrás revelar tu amigo una vez.',400)
 for(let attempt=0;attempt<64;attempt++){
  person=record.draw.people.find(p=>p.id===data.personId)
  if(!person||person.revealedAt!==null)return fail('Este amigo secreto ya se reveló una vez. No podemos volver a mostrarlo.',409,'ALREADY_REVEALED')
  const assigned=record.draw.people.find(p=>p.id===person.assigned)
  if(!assigned)throw Error('Sorteo inválido')
  person.revealedAt=clock()
  if(changes(await db.prepare(updateSQL).bind(JSON.stringify(record.draw),id,record.revision).run()))return json({name:person.name,friend:assigned.name,...{date:record.draw.date,budget:record.draw.budget,note:record.draw.note}})
  record=await drawRecord(db,id)
  if(!record)return fail('No encontramos el sorteo.',404)
 }
 return fail('Hay varias personas abriendo el sorteo. Vuelve a intentar en un momento.',409)
}
export async function secretSantaAPI(request,db,clock=Date.now){
 const origin=request.headers.get('Origin'),same=new URL(request.url).origin
 if(origin&&origin!==same&&origin!=='https://geocam25.github.io')return fail('Origen no permitido.',403)
 let response
 if(request.method==='OPTIONS')response=new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Cache-Control':'no-store'}})
 else try{response=await handle(request,db,clock)}catch{response=fail('El servidor del sorteo no está disponible. Vuelve a intentar.',503)}
 if(origin&&origin!==same){response.headers.set('Access-Control-Allow-Origin',origin);response.headers.set('Vary','Origin')}
 return response
}
export function createMemorySecretSantaDB(){
 const records=new Map()
 return {prepare(query){
  const bind=(...args)=>({
   first:()=>{if(query!==selectSQL)throw Error('Query desconocida');const row=records.get(args[0]);return row?{...row}:null},
   run:()=>{
    if(query===schema)return {meta:{changes:0}}
    if(query===insertSQL){const [id,created_at,payload]=args;if(records.has(id))return {meta:{changes:0}};records.set(id,{id,created_at,revision:0,payload});return {meta:{changes:1}}}
    if(query===updateSQL){const [payload,id,revision]=args,row=records.get(id);if(!row||row.revision!==revision)return {meta:{changes:0}};records.set(id,{...row,payload,revision:revision+1});return {meta:{changes:1}}}
    throw Error('Query desconocida')
   }
  })
  return {bind,run:()=>bind().run()}
 }}
}
export function createSQLiteSecretSantaDB(sql){
 sql.exec(schema)
 return {prepare(query){const stmt=sql.prepare(query),bind=(...args)=>({first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})});return {bind,run:()=>bind().run()}}}
}
