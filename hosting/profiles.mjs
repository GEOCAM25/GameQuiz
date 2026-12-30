import {sanitizeLook,characterFor} from '../arcade/characters.mjs'
import {MODES} from '../arcade/catalog.mjs'

// Personal GameQuiz profiles. The public identifier is deliberately different
// from the private recovery credential. Only its SHA-256 verifier is persisted.
const ROW_LIMIT=2000, BODY_LIMIT=1536*1024
const allowedModes=new Set([...MODES.map(m=>m.id),'duel'])
const kinds=new Set(['solo','online','shared','legacy'])
const encoder=new TextEncoder()
const feedSchema=`CREATE TABLE IF NOT EXISTS game_feed (game TEXT NOT NULL, kind TEXT NOT NULL, owner TEXT NOT NULL, stamp TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(game,kind,owner,stamp))`
const createSchema=`CREATE TABLE IF NOT EXISTS game_profiles (id TEXT PRIMARY KEY NOT NULL, auth_hash TEXT NOT NULL, revision INTEGER NOT NULL, updated_at INTEGER NOT NULL, payload TEXT NOT NULL, name_key TEXT NOT NULL)`
const selectSQL='SELECT id, auth_hash, revision, updated_at, payload FROM game_profiles WHERE id = ?'
const insertSQL='INSERT OR IGNORE INTO game_profiles (id, auth_hash, revision, updated_at, payload, name_key) VALUES (?, ?, 0, ?, ?, ?)'
const updateSQL='UPDATE OR IGNORE game_profiles SET revision = revision + 1, updated_at = ?, payload = ?, name_key = ? WHERE id = ? AND revision = ?'
const nameSQL='SELECT id FROM game_profiles WHERE name_key = ?'
const uniqueNameIndex='CREATE UNIQUE INDEX IF NOT EXISTS game_profiles_name_key ON game_profiles(name_key)'
const rankingSQL=`WITH scores AS (SELECT p.id AS owner,p.name_key AS sort_key,json_extract(p.payload,'$.profile.name') AS name,
 json_extract(p.payload,'$.profile.look') AS look,
 COALESCE(SUM(CAST(json_extract(r.value,'$.score') AS INTEGER)),0) AS score,
 SUM(CASE WHEN json_extract(r.value,'$.win')=1 THEN 1 ELSE 0 END) AS wins,
 SUM(CASE WHEN json_extract(r.value,'$.completed')=1 THEN 1 ELSE 0 END) AS completed,
 COUNT(*) AS played
 FROM game_profiles AS p JOIN json_each(p.payload,'$.rows') AS r
 WHERE COALESCE(json_extract(p.payload,'$.profile.shareProgress'),1)<>0
 AND json_extract(r.value,'$.mode')=?
 AND (json_extract(r.value,'$.score')>0 OR json_extract(r.value,'$.total')>0 OR json_extract(r.value,'$.completed')=1)
 GROUP BY p.id), ranked AS (
 SELECT *,ROW_NUMBER() OVER (ORDER BY score DESC,wins DESC,completed DESC,sort_key ASC,owner ASC) AS place FROM scores)
 SELECT * FROM ranked WHERE place<=20 OR owner=? ORDER BY place`
const nameTakenText='Ese nombre ya está ocupado. Elige otro para tu perfil.'
const nameTaken=(details={})=>json({error:nameTakenText,code:'NAME_TAKEN',...details},409)

const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
const fail=(message,status)=>json({error:message},status)
const invalid=()=>fail('No se pudo recuperar ese perfil. Revisa tu código privado.',401)
const cleanName=(value)=>typeof value==='string'?Array.from(value.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')).slice(0,20).join(''):''
// Keep in sync with 0002_profile_names.sql. NFC cleaned names are folded per
// code point, stripping accent marks and lowercasing without compatibility
// expansion (e.g. preserving emoji and Korean syllables).
export function nameKey(value){
 return Array.from(cleanName(value),c=>{
  const normalized=c.normalize('NFD')
  return /\p{M}/u.test(normalized)?normalized.replace(/\p{M}/gu,'').toLowerCase():c.toLowerCase()
 }).join('').trim().replace(/ +/g,' ')
}
const int=(value,max)=>typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(max,Math.floor(value))):0
const bounded=(value,max)=>typeof value==='string'&&encoder.encode(value).length<=max&&!/[\x00-\x1f\x7f]/.test(value)?value:''
const changed=(result)=>Boolean(result?.meta?.changes)
const safeProfile=(value)=>{const name=cleanName(value?.name);if(!name||!nameKey(name))throw Error('Escribe tu nombre para guardar tu perfil.');return {name,look:sanitizeLook(value?.look),shareProgress:value?.shareProgress!==false}}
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
export function profileSummary(rows,allGames=false){
 const summary={source:'personal',played:0,completed:0,wins:0,rounds:0,score:0,quizCorrect:0,quizTotal:0,accuracyPercent:null,bestGames:[]}
 const modes=new Map()
 for(const row of rows){
  const m=modes.get(row.mode)||{mode:row.mode,played:0,completed:0,wins:0,rounds:0,score:0,quizCorrect:0,quizTotal:0,accuracyPercent:null}
  for(const t of [summary,m]){t.played++;t.completed+=Number(row.completed);t.wins+=Number(row.win===true);t.rounds+=row.total;t.score+=row.score;if(row.accuracy){t.quizCorrect+=Math.min(row.correct,row.total);t.quizTotal+=row.total;t.accuracyPercent=t.quizTotal?Math.round(100*t.quizCorrect/t.quizTotal):null}}
  modes.set(row.mode,m)
 }
 // Points from different minigames have different units: rank by wins and
 // finished games first, not by the raw score of a racing/high-score title.
 summary.bestGames=[...modes.values()].sort((a,b)=>b.wins-a.wins||b.completed-a.completed||b.played-a.played||b.rounds-a.rounds||a.mode.localeCompare(b.mode)).slice(0,allGames?modes.size:3)
 return summary
}
/** Guest admission must never impersonate the globally reserved display name.
 * Match the room engine's existing 20-character sanitation before folding. */
export async function isReservedProfileName(db,name){
 const roomName=String(name||'').replace(/[\x00-\x1f]/g,'').trim().slice(0,20)
 const key=nameKey(roomName)
 return !!key&&!!(await db.prepare(nameSQL).bind(key).first())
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
 const url=new URL(request.url),route=url.pathname,method=request.method.toUpperCase()
 if(!['/api/profile/feed','/api/profile/create','/api/profile/state','/api/profile/sync','/api/profile/leaderboard','/api/profile/public'].includes(route))return fail('Ruta de perfil no disponible.',404)
 if((route.endsWith('/state')||route.endsWith('/leaderboard')||route.endsWith('/public'))?method!=='GET':method!=='POST')return fail('Método no permitido.',405)
 if(!db)return fail('La nube no está disponible; puedes seguir jugando en el dispositivo.',503)
 const ip=request.headers.get('CF-Connecting-IP')||'local'
 if(limited((route.endsWith('/create')?'profile-create:':'profile-request:')+ip,route.endsWith('/create')?80:1500,60000,clock))return fail('Espera un momento antes de volver a sincronizar.',429)
 if(route.endsWith('/feed'))return feed(request,db,clock)
 if(route.endsWith('/public')){
  const key=nameKey(url.searchParams.get('name')||'')
  const hit=key&&await db.prepare(nameSQL).bind(key).first()
  const row=hit&&await db.prepare(selectSQL).bind(hit.id).first()
  const data=row&&JSON.parse(row.payload)
  if(!data||data.profile.shareProgress===false||nameKey(data.profile.name)!==key)return fail('No encontramos un perfil público con ese nombre.',404)
  return json({name:data.profile.name,look:sanitizeLook(data.profile.look),summary:profileSummary(data.rows,true)})
 }
 if(route.endsWith('/leaderboard')){
  const mode=url.searchParams.get('mode')
  if(!allowedModes.has(mode))return fail('Selecciona un juego válido.',400)
  const own=await find(db,recoverAuth(request))
  const raw=(await db.prepare(rankingSQL).bind(mode,own?.id||'').all()).results
  const players=raw.map((row,index)=>{
   const look=sanitizeLook(typeof row.look==='string'?JSON.parse(row.look):row.look)
   return {rank:row.place,name:row.name,look,avatar:characterFor(look).emoji,score:row.score,wins:row.wins,completed:row.completed,played:row.played}
  })
  return json({mode,limit:20,source:'personal',ranking:'score',players:players.slice(0,20),mine:players[raw.findIndex(r=>r.owner===own?.id)]||null})
 }
 let data={};if(method==='POST'){try{data=await input(request)}catch(err){return fail(err instanceof SyntaxError?'Solicitud no válida.':err.message,400)}}
 if(route.endsWith('/create')){
  let profile;try{profile=safeProfile(data.profile||data)}catch(err){return fail(err.message,400)}
  const rows=mergeProfileRows([],data.rows,clock()),normalized=nameKey(profile.name)
  if(await db.prepare(nameSQL).bind(normalized).first())return nameTaken()
   for(let i=0;i<3;i++){
   const id=crypto.randomUUID(),key=secret(),hash=await digest(key),record={id,profile,rows,revision:0}
   if(changed(await db.prepare(insertSQL).bind(id,hash,clock(),JSON.stringify({profile,rows}),normalized).run()))return json({...responseState(record),credential:tokenFor(id,key)},201)
   if(await db.prepare(nameSQL).bind(normalized).first())return nameTaken()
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
  let profile=requestedProfile&&!conflict?requestedProfile:record.profile
  let rejectedName=false
  // Preserve valid rows and other preferences even when a rename is rejected.
  // Both precheck and unique index are needed: the latter closes the race
  // between simultaneous claimants or a concurrent profile rename.
  if(profile!==record.profile){
   const owner=await db.prepare(nameSQL).bind(nameKey(profile.name)).first()
   if(owner&&owner.id!==record.id){profile={...profile,name:record.profile.name};rejectedName=true}
  }
  const respond=(updated)=>{const data={...responseState(updated),profileConflict:conflict};return rejectedName?nameTaken({...data,nameConflict:true}):json(data)}
  if(JSON.stringify(rows)===JSON.stringify(record.rows)&&JSON.stringify(profile)===JSON.stringify(record.profile))return respond(record)
  if(changed(await db.prepare(updateSQL).bind(now,JSON.stringify({profile,rows}),nameKey(profile.name),record.id,record.revision).run()))return respond({...record,profile,rows,revision:record.revision+1})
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
 const byKey=key=>Array.from(records.values()).find(row=>row.name_key===key)
 return {prepare(query){const bind=(...args)=>({first(){
  if(query===selectSQL)return records.has(args[0])?{...records.get(args[0])}:null
  if(query===nameSQL){const found=byKey(args[0]);return found?{id:found.id}:null}
  throw Error('Consulta de perfil no soportada.')
 },all(){
  if(query!==rankingSQL)throw Error('Consulta de ranking no soportada.')
  const mode=args[0],results=[]
  for(const record of records.values()){
   const {profile,rows}=JSON.parse(record.payload)
   if(profile.shareProgress===false)continue
   const valid=rows.filter(r=>r.mode===mode&&(r.score>0||r.total>0||r.completed))
   if(!valid.length)continue
   results.push({name:profile.name,look:JSON.stringify(profile.look),name_key:record.name_key,id:record.id,
    score:valid.reduce((sum,r)=>sum+r.score,0),wins:valid.filter(r=>r.win===true).length,completed:valid.filter(r=>r.completed).length,played:valid.length})
  }
  const cmp=(a,b)=>a<b?-1:a>b?1:0
  results.sort((a,b)=>b.score-a.score||b.wins-a.wins||b.completed-a.completed||cmp(a.name_key,b.name_key)||cmp(a.id,b.id))
  return {results:results.map((r,i)=>({...r,owner:r.id,place:i+1})).filter(r=>r.place<=20||r.owner===args[1])}
 },run(){
  if(query===insertSQL){const [id,auth_hash,updated_at,payload,name_key]=args;if(records.has(id)||byKey(name_key))return {meta:{changes:0}};records.set(id,{id,auth_hash,revision:0,updated_at,payload,name_key});return {meta:{changes:1}}}
  if(query===updateSQL){const [updated_at,payload,name_key,id,revision]=args,old=records.get(id),owner=byKey(name_key);if(!old||old.revision!==revision||(owner&&owner.id!==id))return {meta:{changes:0}};records.set(id,{...old,revision:old.revision+1,updated_at,payload,name_key});return {meta:{changes:1}}}
  throw Error('Consulta de perfil no soportada.')
 } });return {bind,run:()=>bind().run()}}}
}
/** Local Node adapter: apply the equivalent deterministic name migration once
 * to existing standalone SQLite files. Hosted D1 uses the SQL migration. */
export function createSQLiteProfileDB(sql){
 sql.exec(createSchema)
 sql.exec(feedSchema)
 const columns=sql.prepare('PRAGMA table_info(game_profiles)').all()
 if(!columns.some(c=>c.name==='name_key')){
  sql.exec('BEGIN IMMEDIATE')
  try{
   sql.exec('ALTER TABLE game_profiles ADD COLUMN name_key TEXT')
   const rows=sql.prepare('SELECT id, payload, updated_at FROM game_profiles ORDER BY updated_at,id').all()
   const originalKeys=new Set(rows.map(r=>nameKey(JSON.parse(r.payload).profile.name)))
   const seen=new Set(),stride=rows.length+1
   for(const [i,row] of rows.entries()){
    const payload=JSON.parse(row.payload),key=nameKey(payload.profile.name)
    let renamed=false,finalKey=key
    if(!key||seen.has(key)){
     const stem=Array.from(payload.profile.name).slice(0,10).join('').trimEnd(),prefix=nameKey(stem)?stem:'Jugador'
     let serial=i+1,candidate
     do{candidate=prefix+' · '+serial;finalKey=nameKey(candidate);serial+=stride}while(originalKeys.has(finalKey)||seen.has(finalKey))
     payload.profile.name=candidate;renamed=true
    }
    seen.add(finalKey)
    sql.prepare('UPDATE game_profiles SET name_key=?,payload=?,revision=revision+? WHERE id=?').run(finalKey,renamed?JSON.stringify(payload):row.payload,Number(renamed),row.id)
   }
   sql.exec(uniqueNameIndex);sql.exec('COMMIT')
  }catch(err){sql.exec('ROLLBACK');throw err}
 }else sql.exec(uniqueNameIndex)
 return {prepare(query){const stmt=sql.prepare(query),bind=(...args)=>({first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})});return {bind,run:()=>bind().run()}}}
}

async function feed(request,db,clock){
 const {game,op='read',value}=await input(request)
 if(!allowedModes.has(game)||!['read','like','save','comment','remove'].includes(op))return fail('Publicación no válida.',400)
 const auth=recoverAuth(request),record=auth?await find(db,auth):null
 if(!record&&(auth||op!=='read'))return fail('Guarda tu perfil para participar.',401)
 const id=record?.id||''
 if(op==='like'||op==='save'){
  if(typeof value!=='boolean')return fail('Valor inválido.',400)
  if(value)await db.prepare("INSERT OR IGNORE INTO game_feed VALUES(?,?,?,'','',?)").bind(game,op,id,clock()).run()
  else await db.prepare('DELETE FROM game_feed WHERE game=? AND kind=? AND owner=?').bind(game,op,id).run()
 }else if(op==='comment'){
  const body=typeof value==='string'?value.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').trim():''
  if(!body||body.length>180||/gq1\.[\w-]+\./.test(body))return fail('Escribe hasta 180 caracteres, sin claves.',400)
  if(limited('feed:'+id,8,60000,clock))return fail('Espera un momento antes de comentar.',429)
  await db.prepare("INSERT INTO game_feed VALUES(?,'comment',?,?,?,?)").bind(game,id,crypto.randomUUID(),body,clock()).run()
 }else if(op==='remove'){
  await db.prepare("DELETE FROM game_feed WHERE game=? AND kind='comment' AND owner=? AND stamp=?").bind(game,id,String(value)).run()
 }
 const stats=await db.prepare(`SELECT COUNT(CASE WHEN kind='like' THEN 1 END) AS likes,COUNT(CASE WHEN kind='comment' THEN 1 END) AS total,
 COUNT(CASE WHEN kind='like' AND owner=? THEN 1 END) AS liked, COUNT(CASE WHEN kind='save' AND owner=? THEN 1 END) AS saved FROM game_feed WHERE game=?`).bind(id,id,game).first()
 const {results}=await db.prepare(`SELECT f.stamp,f.body,f.owner=? AS mine,json_extract(p.payload,'$.profile.name') AS name FROM game_feed f JOIN game_profiles p ON p.id=f.owner WHERE f.game=? AND f.kind='comment' ORDER BY f.created DESC LIMIT 60`).bind(id,game).all()
 return json({...stats,comments:results})
}
