import {sanitizeLook,characterFor} from '../arcade/characters.mjs'
import {MODES} from '../arcade/catalog.mjs'

// Personal GameQuiz profiles. The public identifier is deliberately different
// from the private recovery credential. Only its SHA-256 verifier is persisted.
const ROW_LIMIT=2000, BODY_LIMIT=1536*1024
const allowedModes=new Set([...MODES.map(m=>m.id),'duel'])
const kinds=new Set(['solo','online','shared','legacy'])
const encoder=new TextEncoder()
const createSchema=`CREATE TABLE IF NOT EXISTS game_profiles (id TEXT PRIMARY KEY NOT NULL, auth_hash TEXT NOT NULL, revision INTEGER NOT NULL, updated_at INTEGER NOT NULL, payload TEXT NOT NULL)`
const selectSQL='SELECT id, auth_hash, revision, updated_at, payload FROM game_profiles WHERE id = ?'
const insertSQL='INSERT OR IGNORE INTO game_profiles (id, auth_hash, revision, updated_at, payload) VALUES (?, ?, 0, ?, ?)'
const updateSQL='UPDATE game_profiles SET revision = revision + 1, updated_at = ?, payload = ? WHERE id = ? AND revision = ?'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
const fail=(message,status)=>json({error:message},status)
const invalid=()=>fail('No se pudo recuperar ese perfil. Revisa tu código privado.',401)
const cleanName=(value)=>typeof value==='string'?Array.from(value.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')).slice(0,20).join(''):''
const int=(value,max)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(max,Math.floor(value))):0
const bounded=(value,max)=>typeof value==='string'&&encoder.encode(value).length<=max&&!/[\x00-\x1f\x7f]/.test(value)?value:''
const changed=(result)=>Boolean(result?.meta?.changes)
const safeProfile=(value)=>{const name=cleanName(value?.name);if(!name)throw Error('Escribe tu nombre para guardar tu perfil.');return {name,look:sanitizeLook(value?.look),shareProgress:value?.shareProgress!==false}}
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,'0')).join('')
const tokenFor=(id,key)=>'gq1.'+id+'.'+key
const parseCredential=(value)=>typeof value==='string'?/^gq1\.([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\.([a-f0-9]{64})$/.exec(value.trim()):null
const recoverAuth=(request)=>(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'')
async function digest(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))),byte=>byte.toString(16).padStart(2,'0')).join('')}
function equalVerifier(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let mismatch=0;for(let i=0;i<a.length;i++)mismatch|=a.charCodeAt(i)^b.charCodeAt(i);return mismatch===0}

async function find(db,credential){
 const parsed=parseCredential(credential);if(!parsed||!db)return null
 const [,id,key]=parsed
 const row=await db.prepare(selectSQL).bind(id).first(),hash=await digest(key)
 if(!row||!equalVerifier(row.auth_hash,hash))return null
 const payload=JSON.parse(row.payload)
 return {id,revision:row.revision,profile:payload.profile,rows:payload.rows||[],updatedAt:row.updated_at}
}

// No personal names/notes/messages/opponent details in the synced records.
// Existing client-produced IDs are kept *private* so a local record can merge
// with the identical record recovered on a second device.
function cleanRow(value,now){
 if(!value||typeof value!=='object'||Array.isArray(value)||!allowedModes.has(value.mode))return null
 const id=bounded(value.id,256);if(!id)return null
 const total=int(value.total,10000),completed=value.completed===true
 const row={id,mode:value.mode,date:int(value.date,now+300000)||now,kind:kinds.has(value.kind)?value.kind:'legacy',completed,score:int(value.score,100000000),correct:int(value.correct,total),total,streak:int(value.streak,10000),win:completed&&(value.win===true||value.win===false)?value.win:null,accuracy:value.accuracy===true}
 // Optional scalar bookkeeping from the existing local ledger. Preserve only
 // fields used for stale-snapshot detection and display, never arbitrary data.
 if(value.cup===true)row.cup=true
 if(value.final===true)row.final=true
 if(value.personal===true)row.personal=true
 if(Number.isFinite(value.revision))row.revision=int(value.revision,1000000000)
 if(Number.isFinite(value.startedAt))row.startedAt=int(value.startedAt,now+300000)
 const key=bounded(value.key7,160);if(key)row.key7=key
 return row
}
function pickRecord(current,next){
 if(!current)return next
 // Prefer the most progressed/final state rather than adding totals from two
 // devices. A stale partial snapshot cannot regress a completed game.
 if(current.total>next.total)return current
 if(next.total>current.total){return {...next,date:Math.min(current.date,next.date),completed:current.completed||next.completed,win:next.completed?next.win:current.win,personal:current.personal===true||next.personal===true}}
 if(current.final&&!next.final)return current
 if(next.final&&!current.final)return {...next,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 if(current.completed&&!next.completed)return current
 if(next.completed&&!current.completed)return {...next,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 if((current.revision||0)>(next.revision||0))return current
 if((next.revision||0)>(current.revision||0))return {...next,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 // Stable tie-break across devices (identical records remain idempotent).
 const winner=(b)=>[b.score,b.correct,b.streak,b.win===true?2:b.win===false?1:0,b.date]
 const a=winner(current),b=winner(next)
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return b[i]>a[i]?next:current
 return current
}
export function mergeProfileRows(previous=[],incoming=[],clock=Date.now()){
 if(!Array.isArray(previous))previous=[]
 if(!Array.isArray(incoming))incoming=[]
 const map=new Map()
 for(const raw of [...previous,...incoming]){
  const row=cleanRow(raw,clock);if(!row)continue
  map.set(row.id,pickRecord(map.get(row.id),row))
 }
 return [...map.values()].sort((a,b)=>b.date-a.date||a.id.localeCompare(b.id)).slice(0,ROW_LIMIT)
}
export function profileSummary(rows){
 const summary={source:'personal',played:0,completed:0,wins:0,rounds:0,score:0,quizCorrect:0,quizTotal:0,accuracyPercent:null,bestGames:[]}
 const modes=new Map()
 for(const row of rows){
  const m=modes.get(row.mode)||{mode:row.mode,played:0,completed:0,wins:0,rounds:0,score:0,quizCorrect:0,quizTotal:0,accuracyPercent:null}
  for(const t of [summary,m]){t.played++;t.completed+=Number(row.completed);t.wins+=Number(row.win===true);t.rounds+=row.total;t.score+=row.score;if(row.accuracy){t.quizCorrect+=Math.min(row.correct,row.total);t.quizTotal+=row.total;t.accuracyPercent=t.quizTotal?Math.round(100*t.quizCorrect/t.quizTotal):null}}
  modes.set(row.mode,m)
 }
 // Points from different minigames have different units: rank by wins and
 // finished games first, not by the raw score of a racing/high-score title.
 summary.bestGames=[...modes.values()].sort((a,b)=>b.wins-a.wins||b.completed-a.completed||b.played-a.played||b.rounds-a.rounds||a.mode.localeCompare(b.mode)).slice(0,3)
 return summary
}
function profileShape(record){return {id:record.id,name:record.profile.name,look:sanitizeLook(record.profile.look),avatar:characterFor(record.profile.look).emoji,shareProgress:record.profile.shareProgress!==false}}
function responseState(record){return {profile:profileShape(record),rows:record.rows,summary:profileSummary(record.rows),revision:record.revision,limit:ROW_LIMIT}}
/** Authenticated cloud identity for a room join. Never pass the credential or
 * private rows into the room snapshot. A private preference can hide stats. */
export async function publicProfile(db,credential){
 const record=await find(db,credential);if(!record)return null
 const profile=profileShape(record)
 return {...profile,summary:profile.shareProgress?profileSummary(record.rows):null}
}

const buckets=new Map()
function limited(key,max,period,clock){
 const now=clock();if(buckets.size>2048){for(const [k,v] of buckets)if(v.end<=now)buckets.delete(k);while(buckets.size>4096)buckets.delete(buckets.keys().next().value)}
 const previous=buckets.get(key),b=previous&&previous.end>now?previous:{n:0,end:now+period};buckets.set(key,b);return ++b.n>max
}
async function input(request){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('Envía datos JSON válidos.')
 const reader=request.body?.getReader();if(!reader)throw Error('Solicitud no válida.')
 let bytes=0,body='';const decoder=new TextDecoder('utf-8',{fatal:true})
 for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>BODY_LIMIT){await reader.cancel();throw Error('Los datos del perfil son demasiado grandes. Sincroniza en partes.')}body+=decoder.decode(value,{stream:true})}
 const parsed=JSON.parse(body+decoder.decode());if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Solicitud no válida.')
 if(parsed.rows!=null&&(!Array.isArray(parsed.rows)||parsed.rows.length>ROW_LIMIT))throw Error('Envía como máximo '+ROW_LIMIT+' registros por sincronización.')
 return parsed
}
async function handleProfile(request,db,clock){
 const route=new URL(request.url).pathname,method=request.method.toUpperCase()
 if(!['/api/profile/create','/api/profile/state','/api/profile/sync'].includes(route))return fail('Ruta de perfil no disponible.',404)
 if(route.endsWith('/state')?method!=='GET':method!=='POST')return fail('Método no permitido.',405)
 if(!db)return fail('La nube no está disponible; puedes seguir jugando en el dispositivo.',503)
 const ip=request.headers.get('CF-Connecting-IP')||'local'
 if(limited((route.endsWith('/create')?'profile-create:':'profile-request:')+ip,route.endsWith('/create')?80:1500,60000,clock))return fail('Espera un momento antes de volver a sincronizar.',429)
 let data={};if(method==='POST'){try{data=await input(request)}catch(err){return fail(err instanceof SyntaxError?'Solicitud no válida.':err.message,400)}}
 if(route.endsWith('/create')){
  let profile;try{profile=safeProfile(data.profile||data)}catch(err){return fail(err.message,400)}
  const rows=mergeProfileRows([],data.rows,clock())
   for(let i=0;i<3;i++){
   const id=crypto.randomUUID(),key=secret(),hash=await digest(key),record={id,profile,rows,revision:0}
   if(changed(await db.prepare(insertSQL).bind(id,hash,clock(),JSON.stringify({profile,rows})).run()))return json({...responseState(record),credential:tokenFor(id,key)},201)
  }
  return fail('No se pudo crear el perfil. Intenta nuevamente.',503)
 }
 const credential=recoverAuth(request),parsed=parseCredential(credential);if(!parsed)return invalid()
 let record=await find(db,credential);if(!record)return invalid()
 if(limited('profile-id:'+record.id,180,60000,clock))return fail('Espera un momento antes de sincronizar de nuevo.',429)
 if(route.endsWith('/state'))return json(responseState(record))
 let requestedProfile;if(data.profile!==undefined){try{requestedProfile=safeProfile({...record.profile,...data.profile})}catch(err){return fail(err.message,400)}}
 for(let retry=0;retry<12;retry++){
  const now=clock(),rows=mergeProfileRows(record.rows,data.rows,now)
  // Name/avatar changes are explicit, not a side effect of background sync.
  // If two devices edit settings concurrently, stale settings never overwrite
  // the latest values. Progress is still merged and the client may retry an
  // intentional edit after reading the returned revision.
  const conflict=!!requestedProfile&&Number.isInteger(data.revision)&&data.revision!==record.revision
  const profile=requestedProfile&&!conflict?requestedProfile:record.profile
  if(JSON.stringify(rows)===JSON.stringify(record.rows)&&JSON.stringify(profile)===JSON.stringify(record.profile))return json({...responseState(record),profileConflict:conflict})
  if(changed(await db.prepare(updateSQL).bind(now,JSON.stringify({profile,rows}),record.id,record.revision).run()))return json({...responseState({...record,profile,rows,revision:record.revision+1}),profileConflict:conflict})
  record=await find(db,credential);if(!record)return invalid()
 }
 return fail('Tu perfil se está sincronizando desde otro dispositivo. Vuelve a intentarlo.',409)
}
/** Same-origin Site and the existing authorized GitHub Pages frontend. */
export async function profileAPI(request,db,clock=Date.now){
 const origin=request.headers.get('Origin'),same=new URL(request.url).origin
 if(origin&&origin!==same&&origin!=='https://geocam25.github.io')return fail('Origen no permitido.',403)
 let result
 if(request.method==='OPTIONS')result=new Response(null,{status:204,headers:{'Cache-Control':'no-store','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600'}})
 else{try{result=await handleProfile(request,db,clock)}catch{return withCors(fail('La nube no está disponible; tu progreso local se conserva.',503),origin,same)}}
 return withCors(result,origin,same)
}
function withCors(response,origin,same){if(origin&&origin!==same){response.headers.set('Access-Control-Allow-Origin',origin);response.headers.set('Vary','Origin')}return response}

/** Dependency-free D1-compatible adapter for local preview/testing. Cloud is
 * always the durable D1 database; this in-memory adapter is never deployed. */
export function createMemoryProfileDB(){
 const records=new Map()
 return {prepare(query){const bind=(...args)=>({first(){if(query===selectSQL)return records.has(args[0])?{...records.get(args[0])}:null;throw Error('Consulta de perfil no soportada.')},run(){
  if(query===insertSQL){const [id,auth_hash,updated_at,payload]=args;if(records.has(id))return {meta:{changes:0}};records.set(id,{id,auth_hash,revision:0,updated_at,payload});return {meta:{changes:1}}}
  if(query===updateSQL){const [updated_at,payload,id,revision]=args,old=records.get(id);if(!old||old.revision!==revision)return {meta:{changes:0}};records.set(id,{...old,revision:old.revision+1,updated_at,payload});return {meta:{changes:1}}}
  throw Error('Consulta de perfil no soportada.')
 } });return {bind,run:()=>bind().run()}}}
}
/** Local Node adapter: pass a node:sqlite DatabaseSync, opened at a private
 * path (or :memory: in tests). It uses exactly the same SQL as cloud D1. */
export function createSQLiteProfileDB(sql){sql.exec(createSchema);return {prepare(query){const stmt=sql.prepare(query),bind=(...args)=>({first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})});return {bind,run:()=>bind().run()}}}}
