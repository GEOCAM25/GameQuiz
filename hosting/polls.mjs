const schema='CREATE TABLE IF NOT EXISTS game_polls (id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, created_at INTEGER NOT NULL, payload TEXT NOT NULL)'
const selectSQL='SELECT id, revision, payload FROM game_polls WHERE id = ?'
const insertSQL='INSERT OR IGNORE INTO game_polls (id, revision, created_at, payload) VALUES (?, 0, ?, ?)'
const updateSQL='UPDATE game_polls SET revision = revision + 1, payload = ? WHERE id = ? AND revision = ?'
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
export function normalizePoll(data){
 if(typeof data.question!=='string'||!Array.isArray(data.options)||data.options.some(x=>typeof x!=='string'))throw Error('Escribe una pregunta y sus opciones.')
 const question=data.question.trim(), options=data.options.map(x=>x.trim())
 if(!question||question.length>160)throw Error('La pregunta debe tener de 1 a 160 caracteres.')
 if(options.length<2||options.length>10||options.some(x=>!x||x.length>80))throw Error('Añade de 2 a 10 opciones, de hasta 80 caracteres.')
 const key=x=>x.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').replace(/\s+/g,' ')
 if(new Set(options.map(key)).size!==options.length)throw Error('Las opciones no pueden repetirse.')
 if(!['single','multiple'].includes(data.mode))throw Error('Selecciona un tipo de encuesta válido.')
 return {question,options,mode:data.mode}
}
async function readBody(request){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('Envía datos JSON válidos.')
 const reader=request.body?.getReader();if(!reader)throw Error('Solicitud inválida.')
 const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,value=''
 for(;;){const {done,value:chunk}=await reader.read();if(done)break;size+=chunk.length;if(size>8192){await reader.cancel();throw Error('Solicitud demasiado grande.')}value+=decoder.decode(chunk,{stream:true})}
 const data=JSON.parse(value+decoder.decode());if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Solicitud inválida.');return data
}
async function init(db){if(!ready.has(db)){await db.prepare(schema).run();ready.add(db)}}
async function record(db,id){const row=await db.prepare(selectSQL).bind(id).first();return row?{id,revision:Number(row.revision),poll:JSON.parse(row.payload)}:null}
function view(r,voterHash,ownerHash){
 const p=r.poll,counts=p.options.map(()=>0)
 for(const selection of Object.values(p.ballots))for(const n of selection)counts[n]++
 return {id:r.id,question:p.question,options:[...p.options],mode:p.mode,closed:p.closed,counts,total:Object.keys(p.ballots).length,myVote:voterHash?p.ballots[voterHash]||null:null,organizer:!!ownerHash&&ownerHash===p.ownerHash}
}
async function create(db,data,clock){
 let clean;try{clean=normalizePoll(data)}catch(e){return fail(e.message,400)}
 for(let i=0;i<3;i++){const id=random(16),ownerToken=random(32),ownerHash=await digest(id,'owner',ownerToken),poll={...clean,ownerHash,closed:false,ballots:{}}
 if(changes(await db.prepare(insertSQL).bind(id,clock(),JSON.stringify(poll)).run()))return json({...view({id,poll},null,ownerHash),ownerToken},201)}
 return fail('No pudimos crear la encuesta.',503)
}
async function handle(request,db,clock){
 const path=new URL(request.url).pathname,action=path.split('/').pop()
 if(!['/api/polls/create','/api/polls/lookup','/api/polls/vote','/api/polls/status'].includes(path))return fail('Herramienta no encontrada.',404)
 if(request.method!=='POST')return fail('Método no permitido.',405)
 if(!db)return fail('La encuesta necesita conexión con el servidor.',503)
 let data;try{data=await readBody(request)}catch(e){return fail(e instanceof SyntaxError?'Solicitud inválida.':e.message,400)}
 const now=clock(),ip=request.headers.get('CF-Connecting-IP')||'local'
 if(limited('all:'+ip,240,60000,now))return fail('Demasiadas solicitudes. Espera un momento.',429)
 if(action==='create'){if(limited('create:'+ip,8,60000,now))return fail('Espera un minuto antes de crear otra encuesta.',429);await init(db);return create(db,data,clock)}
 if(!validId(data.id))return fail('El enlace no es válido.',400)
 if(limited('poll:'+ip+':'+data.id,180,60000,now))return fail('Espera un momento y vuelve a intentar.',429)
 await init(db);let r=await record(db,data.id)
 if(!r)return fail('No encontramos la encuesta. Revisa el enlace.',404)
 const vHash=validToken(data.voterToken)?await digest(data.id,'voter',data.voterToken):null
 const oHash=validToken(data.ownerToken)?await digest(data.id,'owner',data.ownerToken):null
 if(action==='lookup')return json(view(r,vHash,oHash))
 if(action==='vote'&&!vHash)return fail('No se pudo identificar este navegador.',400)
 if(action==='status'&&(!oHash||oHash!==r.poll.ownerHash))return fail('Solo el organizador puede cambiar el estado.',403)
 if(action==='status'&&typeof data.closed!=='boolean')return fail('Estado inválido.',400)
 if(action==='vote'){
  const selection=data.selection
  if(!Array.isArray(selection)||selection.length<1||selection.length>r.poll.options.length||selection.some(n=>!Number.isInteger(n)||n<0||n>=r.poll.options.length)||new Set(selection).size!==selection.length||(r.poll.mode==='single'&&selection.length!==1))return fail('Elige las opciones válidas.',400)
  if(limited('vote:'+ip+':'+data.id+':'+vHash,30,60000,now))return fail('Has actualizado tu voto muchas veces. Espera un momento.',429)
 }
 for(let i=0;i<64;i++){
  if(action==='vote'){
   if(r.poll.closed)return fail('Esta encuesta está cerrada.',409,'POLL_CLOSED')
   if(!r.poll.ballots[vHash]&&Object.keys(r.poll.ballots).length>=5000)return fail('Esta encuesta alcanzó su límite de participantes.',409)
   r.poll.ballots[vHash]=[...data.selection].sort((a,b)=>a-b)
  }else r.poll.closed=data.closed
  if(changes(await db.prepare(updateSQL).bind(JSON.stringify(r.poll),data.id,r.revision).run()))return json(view(r,vHash,oHash))
  r=await record(db,data.id);if(!r)return fail('No encontramos la encuesta.',404)
 }
 return fail('Hay muchas respuestas a la vez. Vuelve a intentar.',409)
}
export async function pollAPI(request,db,clock=Date.now){
 const origin=request.headers.get('Origin'),same=new URL(request.url).origin
 if(origin&&origin!==same&&origin!=='https://geocam25.github.io')return fail('Origen no permitido.',403)
 let response
 if(request.method==='OPTIONS')response=new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Cache-Control':'no-store'}})
 else try{response=await handle(request,db,clock)}catch{response=fail('El servidor de encuestas no está disponible. Vuelve a intentar.',503)}
 if(origin&&origin!==same){response.headers.set('Access-Control-Allow-Origin',origin);response.headers.set('Vary','Origin')}
 return response
}
export function createMemoryPollDB(){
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
export function createSQLitePollDB(sql){
 sql.exec(schema)
 return {prepare(query){const stmt=sql.prepare(query),bind=(...args)=>({first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})});return {bind,run:()=>bind().run()}}}
}
