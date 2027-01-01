import {orchardProgressFields,accumulateOrchardStats} from '../arcade/snake-orchard-core.mjs'
import {oracleProgressFields,accumulateOracleStats} from '../arcade/oracle-chance-core.mjs'
import {centralProgressFields,accumulateCentralStats} from '../arcade/central-routes-core.mjs'
import {trainProgressFields,accumulateTrainStats} from '../arcade/train-case-core.mjs'
import {auroraProgressFields,accumulateAuroraStats} from '../arcade/aurora-core.mjs'
import {nightProgressFields,accumulateNightStats} from '../arcade/night-delivery-progress.mjs'
import {meadowProgressFields,accumulateMeadowStats} from '../arcade/meadow-magic-progress.mjs'
import {pizzaFestivalFields,accumulatePizzaFestivalStats} from '../arcade/pizza-festival-progress.mjs'
import {penaltyCupProgressFields,accumulatePenaltyCupStats} from '../arcade/penalty-cup-progress.mjs'
import {francoProgressFields} from '../arcade/franco-progress.mjs'
import {normalizeTriviaStats,accumulateTriviaStats} from '../arcade/trivia-progress.mjs';
import {normalizePartyStats,accumulatePartyStats} from '../arcade/party-progress.mjs';
import {normalizeBalanceStats,accumulateBalanceStats} from '../arcade/balance-progress.mjs';
import {normalizeStroopStats,accumulateStroopStats} from '../arcade/stroop-progress.mjs';
import {normalizeSpyStats,accumulateSpyStats} from '../arcade/impostor-progress.mjs';
import {normalizeGolfStats,accumulateGolfStats} from '../arcade/golf-progress.mjs'
import {normalizePoolStats,accumulatePoolStats} from '../arcade/pool-progress.mjs'
import {normalizeDominoStats,accumulateDominoStats} from '../arcade/domino-progress.mjs'
import {normalizeBowlingStats,accumulateBowlingStats} from '../arcade/bowling-progress.mjs'
import {normalizeSaltoStats,accumulateSaltoStats} from '../arcade/salto-progress.mjs'
import {normalizeBachStats,accumulateBachStats} from '../arcade/bach-progress.mjs'
import {normalizeBingoStats,accumulateBingoStats} from '../arcade/bingo-progress.mjs'
import {normalizeCruciStats,validCruciRowId,preferCruciRecord,accumulateCruciStats,cruciRow} from '../arcade/cruci-progress.mjs'
import {normalizeLudoStats,accumulateLudoStats} from '../arcade/ludo-progress.mjs'
import {normalizeMotorStats,accumulateMotorStats} from '../arcade/motor-progress.mjs'
import {normalizeFootballStats,accumulateFootballStats} from '../arcade/football-progress.mjs'
import {originals} from '../arcade/pulse-list.mjs'
import {normalizeBlindStats,accumulateBlindStats} from '../arcade/blind-progress.mjs'
import {normalizeGalleryStats,accumulateGalleryStats} from '../arcade/gallery-progress.mjs'
import {normalizePartsStats,accumulatePartsStats} from '../arcade/parts-progress.mjs'
import {normalizeRetroStats,accumulateRetroStats} from '../arcade/snake-retro-progress.mjs'
import {normalizeFormulaStats,accumulateFormulaStats} from '../arcade/formula-progress.mjs'
import {normalizeHockeyStats,accumulateHockeyStats} from '../arcade/hockey-progress.mjs'
import {normalizeCrossStats,accumulateCrossStats} from '../arcade/cross-progress.mjs'
import {normalizeSerpentStats,accumulateSerpentStats} from '../arcade/serpent-progress.mjs'
import {normalizeVoteStats,accumulateVoteStats} from '../arcade/vote-progress.mjs'
import {normalizeOddStats,accumulateOddStats} from '../arcade/odd-progress.mjs'
import {normalizeFloorStats,accumulateFloorStats} from '../arcade/floor-progress.mjs'
import {normalizeFruitStats,accumulateFruitStats} from '../arcade/fruit-progress.mjs'
import {normalizeTowerStats,accumulateTowerStats} from '../arcade/tower-progress.mjs'
import {sanitizeLook,characterFor} from '../arcade/characters.mjs'
import {MODES} from '../arcade/catalog.mjs'

// Personal GameQuiz profiles. The public identifier is deliberately different
// from the private recovery credential. Only its SHA-256 verifier is persisted.
const ROW_LIMIT=2000, BODY_LIMIT=1536*1024
const allowedModes=new Set([...MODES.map(m=>m.id),'duel','zumba','penales','pizza','meadow','road','aurora','casefile','central','luck','snake-mini'])
const kinds=new Set(['solo','online','shared','legacy'])
const encoder=new TextEncoder()
const feedSchema=`CREATE TABLE IF NOT EXISTS game_feed (game TEXT NOT NULL, kind TEXT NOT NULL, owner TEXT NOT NULL, stamp TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(game,kind,owner,stamp))`
const createSchema=`CREATE TABLE IF NOT EXISTS game_profiles (id TEXT PRIMARY KEY NOT NULL, auth_hash TEXT NOT NULL, revision INTEGER NOT NULL, updated_at INTEGER NOT NULL, payload TEXT NOT NULL, name_key TEXT NOT NULL)`
// Independent security tables allow legacy recovery keys to remain valid.
const securitySchema='CREATE TABLE IF NOT EXISTS game_profile_security (profile_id TEXT PRIMARY KEY NOT NULL, salt TEXT NOT NULL, client_salt TEXT NOT NULL, password_hash TEXT NOT NULL, iterations INTEGER NOT NULL, generation TEXT NOT NULL, changed_at INTEGER NOT NULL)'
const sessionsSchema='CREATE TABLE IF NOT EXISTS game_profile_sessions (token_hash TEXT PRIMARY KEY NOT NULL, profile_id TEXT NOT NULL, generation TEXT NOT NULL, expires_at INTEGER NOT NULL)'
const sessionsIndex='CREATE INDEX IF NOT EXISTS game_profile_sessions_owner ON game_profile_sessions(profile_id,expires_at)'
const attemptsSchema='CREATE TABLE IF NOT EXISTS game_profile_attempts (bucket TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)'
const attemptsIndex='CREATE INDEX IF NOT EXISTS game_profile_attempts_expiry ON game_profile_attempts(expires_at)'
const challengeSchema='CREATE TABLE IF NOT EXISTS game_profile_challenge_key (id INTEGER PRIMARY KEY CHECK(id=1), secret TEXT NOT NULL)'
const lookupChallengeKey='SELECT secret FROM game_profile_challenge_key WHERE id=1'
const insertChallengeKey='INSERT OR IGNORE INTO game_profile_challenge_key(id,secret) VALUES(1,?)'
const lookupNameSecurity='SELECT p.id,s.salt,s.client_salt,s.password_hash,s.iterations,s.generation FROM game_profiles p LEFT JOIN game_profile_security s ON p.id=s.profile_id WHERE p.name_key=?'
const securitySQL='SELECT salt,client_salt,password_hash,iterations,generation FROM game_profile_security WHERE profile_id=?'
const sessionSQL='SELECT s.profile_id,s.expires_at FROM game_profile_sessions s JOIN game_profile_security a ON a.profile_id=s.profile_id AND a.generation=s.generation WHERE s.token_hash=? AND s.profile_id=? AND s.expires_at>?'
const securityInsert='INSERT OR IGNORE INTO game_profile_security(profile_id,salt,client_salt,password_hash,iterations,generation,changed_at) VALUES(?,?,?,?,?,?,?)'
const securityUpdate='UPDATE game_profile_security SET salt=?,client_salt=?,password_hash=?,iterations=?,generation=?,changed_at=? WHERE profile_id=? AND generation=?'
const generationUpdate='UPDATE game_profile_security SET generation=?,changed_at=? WHERE profile_id=? AND generation=?'
const sessionInsert='INSERT INTO game_profile_sessions(token_hash,profile_id,generation,expires_at) SELECT ?,profile_id,generation,? FROM game_profile_security WHERE profile_id=? AND generation=?'
const sessionRemove='DELETE FROM game_profile_sessions WHERE token_hash=? AND profile_id=?'
const sessionPrune='DELETE FROM game_profile_sessions WHERE profile_id=? AND (expires_at<=? OR generation<>(SELECT generation FROM game_profile_security WHERE profile_id=?))'
const attemptSQL='INSERT INTO game_profile_attempts(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE MIN(count+1,1000) END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING count'
const attemptPrune='DELETE FROM game_profile_attempts WHERE expires_at<=?'
const PASSWORD_ITERATIONS=100000, SESSION_LIFETIME=90*86400000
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
const parseCredential=(value)=>typeof value==='string'?/^(gq1|gqs1)\.([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\.([a-f0-9]{64})$/.exec(value.trim()):null
const recoverAuth=(request)=>(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'')
async function digest(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))),byte=>byte.toString(16).padStart(2,'0')).join('')}
function equalVerifier(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let mismatch=0;for(let i=0;i<a.length;i++)mismatch|=a.charCodeAt(i)^b.charCodeAt(i);return mismatch===0}

async function find(db,credential,clock=Date.now){
 const parsed=parseCredential(credential);if(!parsed||!db)return null
 const [,kind,id,key]=parsed
 const hash=await digest(key)
 const row=await db.prepare(selectSQL).bind(id).first()
 if(!row)return null
 let sessionExpiresAt=null
 if(kind==='gq1'){if(!equalVerifier(row.auth_hash,hash))return null}
 else{
  const session=await db.prepare(sessionSQL).bind(hash,id,clock()).first()
  if(!session)return null
  sessionExpiresAt=session.expires_at
 }
 const payload=JSON.parse(row.payload)
 return {id,revision:row.revision,profile:payload.profile,rows:payload.rows||[],updatedAt:row.updated_at,credentialType:kind==='gq1'?'recovery':'session',sessionExpiresAt}
}
/** Private APIs can verify owner without disclosing rows or credentials. */
export async function authenticatedProfileId(db,credential,clock=Date.now){return (await find(db,credential,clock))?.id||null}
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
const unhex=h=>Uint8Array.from(h.match(/../g),v=>parseInt(v,16))
const validProof=p=>typeof p==='string'&&/^[a-f0-9]{64}$/.test(p)
// Client-side PBKDF2 (600,000 SHA-256 iterations, NFC password,
// domain-separated public client_salt) precedes independently salted server
// PBKDF2 (100,000 SHA-256 iterations, decoded raw proof bytes). The proof is a
// password-equivalent credential: only HTTPS, never persisted or returned.
// Offline DB guesses require both stages; no server-side work-factor downgrade.
async function passwordHash(proof,salt,iterations=PASSWORD_ITERATIONS){
 if(iterations!==PASSWORD_ITERATIONS||!validProof(salt)||!validProof(proof))throw Error('Invalid verifier')
 const key=await crypto.subtle.importKey('raw',unhex(proof),'PBKDF2',false,['deriveBits'])
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:unhex(salt),iterations},key,256))
}
async function dummyChallenge(db,name){
 let k=await db.prepare(lookupChallengeKey).bind().first()
 if(!k){await db.prepare(insertChallengeKey).bind(secret()).run();k=await db.prepare(lookupChallengeKey).bind().first()}
 const key=await crypto.subtle.importKey('raw',unhex(k.secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return hex(await crypto.subtle.sign('HMAC',key,encoder.encode('GameQuiz dummy proof v1\0'+name)))
}
async function passwordChallenge(db,name,ip,clock){
 const now=clock(),period=15*60000,key=nameKey(name)
 if(!await reserveAttempt(db,'challenge-ip:'+ip,80,now,period))return authThrottled()
 if(!await reserveAttempt(db,'challenge-pair:'+ip+':'+key,20,now,period))return authThrottled()
 // Identical response shape and stable salt for unknown, unset and real accounts.
 const row=await db.prepare(lookupNameSecurity).bind(key).first()
 const dummy=await dummyChallenge(db,key)
 return json({clientSalt:row?.client_salt||dummy,proofVersion:1})
}
const badLogin=()=>fail('Nombre o contraseña incorrectos, o no disponible. Revisa tus datos.',401)
async function reserveAttempt(db,bucket,max,now,period){
 // Atomic D1 UPSERT; expired buckets are renewed on first request, never extended by blocked attempts.
 const key=await digest('gamequiz-auth:'+bucket)
 const row=await db.prepare(attemptSQL).bind(key,now+period,now,now).first()
 return !!row&&row.count<=max
}
async function authAttempts(db,ip,name,clock){
 const now=clock(),period=15*60000
 const allowedIP=await reserveAttempt(db,'ip:'+ip,40,now,period)
 if(!allowedIP)return false
 const allowedPair=await reserveAttempt(db,'pair:'+ip+':'+name,6,now,period)
 if(!allowedPair)return false
 const allowedName=await reserveAttempt(db,'name:'+name,20,now,period)
 if(crypto.getRandomValues(new Uint8Array(1))[0]<8)await db.prepare(attemptPrune).bind(now).run()
 return allowedName
}
const authThrottled=()=>json({error:'Demasiados intentos. Espera hasta 15 minutos o usa tu clave privada de recuperación.',code:'AUTH_RATE_LIMIT'},429)
async function securityRow(db,id){return await db.prepare(securitySQL).bind(id).first()}
function securityStatus(record,security){return {passwordEnabled:!!security,clientSalt:security?.client_salt||null,proofVersion:1,credentialType:record.credentialType,sessionExpiresAt:record.sessionExpiresAt}}
async function issueSession(db,id,generation,clock){
 const key=secret(),expires=clock()+SESSION_LIFETIME,hash=await digest(key)
 if(!changed(await db.prepare(sessionInsert).bind(hash,expires,id,generation).run()))return null
 return {credential:'gqs1.'+id+'.'+key,sessionExpiresAt:expires}
}
async function login(request,db,data,clock,ip){
 const key=nameKey(data.name),proof=data.proof
 if(!await authAttempts(db,ip,key,clock))return authThrottled()
 const security=await db.prepare(lookupNameSecurity).bind(key).first()
 // Unknown names and non-password profiles perform the same expensive hash as existing profiles.
 const pass=await passwordHash(validProof(proof)?proof:'0'.repeat(64),security?.salt||'0'.repeat(64),security?.iterations||PASSWORD_ITERATIONS)
 if(!security?.password_hash||!validProof(proof)||!equalVerifier(pass,security.password_hash))return badLogin()
 const session=await issueSession(db,security.id,security.generation,clock)
 if(!session)return badLogin()
 const record=await find(db,session.credential,clock)
 if(!record)return badLogin()
 await db.prepare(sessionPrune).bind(record.id,clock(),record.id).run()
 return json({...responseState(record),...session})
}
async function manageSecurity(request,db,record,route,data,clock,ip){
 if(route.endsWith('/logout')){
  const parsed=parseCredential(recoverAuth(request))
  if(record.credentialType==='session')await db.prepare(sessionRemove).bind(await digest(parsed[3]),record.id).run()
  return json({ok:true})
 }
 const current=await securityRow(db,record.id)
 if(request.method==='GET')return json(securityStatus(record,current))
 // Only the private recovery key or the current password can modify security.
 if(record.credentialType==='session'){
  if(!await authAttempts(db,ip,'security:'+record.id,clock))return authThrottled()
  const proof=data.currentProof
  if(!current||!validProof(proof)||!equalVerifier(await passwordHash(proof,current.salt,current.iterations),current.password_hash))return badLogin()
 }
 const generation=secret()
 if(route.endsWith('/revoke')){
  if(current){
   if(!changed(await db.prepare(generationUpdate).bind(generation,clock(),record.id,current.generation).run()))return fail('La seguridad cambió. Vuelve a intentarlo.',409)
   await db.prepare(sessionPrune).bind(record.id,clock(),record.id).run()
  }
  return json({ok:true,recoveryKeyStillValid:true,signInAgain:record.credentialType==='session'})
 }
 const {proof,clientSalt}=data
 if(!validProof(proof)||!validProof(clientSalt)||/^([a-f0-9])\1+$/.test(clientSalt))return fail('Genera una frase de contraseña fuerte desde GameQuiz y vuelve a intentarlo.',400)
 const salt=secret(),hash=await passwordHash(proof,salt)
 const result=current?await db.prepare(securityUpdate).bind(salt,clientSalt,hash,PASSWORD_ITERATIONS,generation,clock(),record.id,current.generation).run():await db.prepare(securityInsert).bind(record.id,salt,clientSalt,hash,PASSWORD_ITERATIONS,generation,clock()).run()
 if(!changed(result))return fail('La seguridad cambió. Vuelve a intentarlo.',409)
 await db.prepare(sessionPrune).bind(record.id,clock(),record.id).run()
 const replacement=record.credentialType==='session'?await issueSession(db,record.id,generation,clock):null
 if(record.credentialType==='session'&&!replacement)return fail('Contraseña actualizada. Vuelve a iniciar sesión.',409)
 return json({...securityStatus(record,{client_salt:clientSalt}),...replacement})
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
 if(value.mode==='snake-mini'){const stats=orchardProgressFields(value.snakeOrchardStats);if(!stats||!/^orchard:[\w-]{8,96}$/.test(id)||(stats.snakeOrchardStats.mode==='diario'?id!=='orchard:daily-'+stats.snakeOrchardStats.day:id.startsWith('orchard:daily-')))return null;delete row.revision;delete row.cup;Object.assign(row,stats)}
 if(value.mode==='luck'){const stats=oracleProgressFields(value.oracleChanceStats);if(!stats||!/^oracle:[\w-]{8,96}$/.test(id)||(stats.oracleChanceStats.mode==='diario'?id!=='oracle:daily-'+stats.oracleChanceStats.day:id.startsWith('oracle:daily-')))return null;delete row.revision;delete row.cup;Object.assign(row,stats)}
 if(value.mode==='central'){const stats=centralProgressFields(value.centralRoutesStats);if(!stats||!/^central:[\w-]{8,96}$/.test(id)||(stats.centralRoutesStats.mode==='diario'?id!=='central:daily-'+stats.centralRoutesStats.day:id.startsWith('central:daily-')))return null;delete row.revision;delete row.cup;Object.assign(row,stats)}
 if(value.mode==='casefile'){const stats=trainProgressFields(value.trainCaseStats);if(!stats||!/^train:[\w-]{8,96}$/.test(id)||(stats.trainCaseStats.mode==='diario'?id!=='train:daily-'+stats.trainCaseStats.day:id.startsWith('train:daily-')))return null;Object.assign(row,stats)}
 if(value.mode==='aurora'){const stats=auroraProgressFields(value.auroraStats);if(!stats||!/^aurora:[\w-]{8,96}$/.test(id)||(stats.auroraStats.mode==='diario'?id!=='aurora:daily-'+stats.auroraStats.day:id.startsWith('aurora:daily-')))return null;Object.assign(row,stats)}
 if(value.mode==='road'){const stats=nightProgressFields(value.nightDeliveryStats);if(!stats||!/^night:[\w-]{8,96}$/.test(id))return null;Object.assign(row,stats)}
 if(value.mode==='meadow'){const stats=meadowProgressFields(value.meadowMagicStats);if(!stats||!/^meadow:[\w-]{8,96}$/.test(id))return null;Object.assign(row,stats)}
 if(value.mode==='pizza'){const stats=pizzaFestivalFields(value.pizzaFestivalStats);if(!stats||!/^pizza:[\w-]{8,96}$/.test(id))return null;Object.assign(row,stats)}
 if(value.mode==='penales'){const stats=penaltyCupProgressFields(value.penaltyCupStats);if(!stats||!/^penales:[\w-]{8,96}$/.test(id))return null;Object.assign(row,stats)}
 if(value.mode==='zumba'){const stats=francoProgressFields(value.francoStats);if(!stats||!/^zumba:[\w-]{8,96}$/.test(id))return null;Object.assign(row,stats)}
 if(value.mode==='cruci'&&value.cruciStats){const stats=normalizeCruciStats(value.cruciStats);if(!validCruciRowId(row,stats))return null;row.cruciStats=stats;row.completed=true;row.win=null;row.kind='solo';row.score=stats.score;row.correct=row.total=stats.words;row.streak=0;row.final=true;row.accuracy=false;}
 if(value.mode==='cruci'&&!value.cruciStats){const match=/^cruci-level:(\d+)$/.exec(row.id),legacy=match&&row.completed&&cruciRow(+match[1],row.total,0,null,row.date);if(!legacy)return null;row.score=0;row.correct=row.total=legacy.total;row.win=null;row.kind='solo';row.streak=0;row.final=true;row.accuracy=false;}
 if(value.mode==='bachillerato'&&value.bachStats?.rules===2){const stats=normalizeBachStats(value.bachStats);if(!stats)return null;row.bachStats=stats;row.completed=stats.completed;row.win=stats.win;row.kind=stats.kind;row.score=stats.points;row.correct=stats.accepted;row.total=stats.rounds.length;row.streak=0;row.final=stats.ended;row.accuracy=false;}
 if(value.mode==='bingo'&&value.bingoStats?.rules===2){const stats=normalizeBingoStats(value.bingoStats);if(!stats)return null;row.bingoStats=stats;row.completed=stats.completed;row.win=stats.win;row.kind=stats.kind;row.score=stats.score;row.correct=Number(stats.full);row.total=stats.ended?1:0;row.streak=0;row.final=stats.ended;row.accuracy=false;}
 if(value.mode==='ludo'&&value.ludoStats?.rules===2){const stats=normalizeLudoStats(value.ludoStats);if(!stats)return null;row.ludoStats=stats;row.completed=stats.completed;row.win=stats.win;row.kind=stats.kind;row.score=stats.score;row.correct=Number(stats.win===true);row.total=stats.ended?1:0;row.streak=0;row.final=stats.ended;row.accuracy=false;}
 if(value.mode==='trivia'&&value.triviaStats?.rules===2){const stats=normalizeTriviaStats(value.triviaStats);if(!stats)return null;Object.assign(row,{triviaStats:stats,total:stats.records.length,score:stats.score,correct:stats.correct,streak:stats.bestStreak,kind:stats.kind,accuracy:true,completed:stats.completed,win:stats.win,final:stats.ended})}
 if(value.mode==='party'&&value.partyStats?.rules===2){const stats=normalizePartyStats(value.partyStats);if(!stats)return null;Object.assign(row,{partyStats:stats,total:stats.records.length,score:stats.score,correct:stats.correct,streak:stats.bestStreak,kind:stats.kind,accuracy:true,completed:stats.completed,win:stats.win,final:stats.ended})}
 if(value.mode==='balance'&&value.balanceStats?.rules===2){const stats=normalizeBalanceStats(value.balanceStats);if(!stats)return null;Object.assign(row,{balanceStats:stats,total:stats.records.length,score:stats.score,correct:stats.correct,streak:stats.bestStreak,kind:stats.kind,accuracy:true,completed:stats.completed,win:stats.win,final:stats.ended})}
 if(value.mode==='stroop'&&value.stroopStats?.rules===2){const stats=normalizeStroopStats(value.stroopStats);if(!stats)return null;Object.assign(row,{stroopStats:stats,total:stats.records.length,score:stats.score,correct:stats.correct,streak:stats.bestStreak,kind:stats.kind,accuracy:true,completed:stats.completed,win:stats.win,final:stats.ended})}
 if(value.mode==='impostor'&&value.spyStats?.rules===2){const stats=normalizeSpyStats(value.spyStats);if(!stats)return null;Object.assign(row,{spyStats:stats,total:stats.records.length,score:stats.score,correct:stats.wins,kind:stats.kind,accuracy:false,completed:stats.completed,win:stats.win,final:stats.ended})}
 if(value.mode==='golf'&&value.golfStats?.rules===2){const stats=normalizeGolfStats(value.golfStats);if(!stats)return null;row.golfStats=stats;row.completed=stats.completed;row.win=stats.win;row.score=stats.score;row.correct=stats.sunk;row.total=stats.records.length;row.kind=stats.kind;row.final=stats.ended;row.accuracy=false;}
 if(value.mode==='pool'&&value.poolStats?.rules===2){const stats=normalizePoolStats(value.poolStats);if(!stats)return null;row.poolStats=stats;row.completed=stats.completed;row.win=stats.win;row.score=stats.score;row.correct=stats.wins;row.total=stats.records.length;row.kind=stats.kind;row.final=stats.ended;row.accuracy=false;}
 if(value.mode==='domino'&&value.dominoStats?.rules===2){const stats=normalizeDominoStats(value.dominoStats);if(!stats)return null;row.dominoStats=stats;row.completed=stats.completed;row.win=stats.win;row.score=stats.score;row.correct=stats.wins;row.total=stats.records.length;row.kind=stats.kind;row.final=stats.ended;row.accuracy=false;}
 if(value.mode==='bowling'&&value.bowlingStats?.rules===2){const stats=normalizeBowlingStats(value.bowlingStats);if(!stats)return null;row.bowlingStats=stats;row.completed=stats.completed;row.win=stats.win;row.score=stats.score;row.correct=stats.strikes+stats.spares;row.total=stats.rounds;row.kind=stats.solo?'solo':'online';row.accuracy=false;row.final=stats.ended;}
 if(value.mode==='race'&&value.saltoStats?.rules===2){const stats=normalizeSaltoStats(value.saltoStats);if(!stats)return null;row.saltoStats=stats;row.completed=stats.ended;row.win=stats.win;row.score=stats.points;row.correct=stats.qualified;row.total=stats.rounds.length;row.kind=stats.solo?'solo':'online';row.accuracy=false;}
 if(value.mode==='motor'&&value.motorStats?.rules===2){const stats=normalizeMotorStats(value.motorStats);if(!stats||total<stats.races.length||total>stats.series||completed!==stats.ended)return null;row.motorStats=stats;row.win=completed?stats.win:null;row.score=stats.points;row.correct=stats.races.length;row.kind=stats.solo?'solo':'online';row.accuracy=false;}
 if(value.mode==='football'&&value.footballStats?.rules===2){const stats=normalizeFootballStats(value.footballStats);if(!completed||!stats)return null;row.footballStats=stats;row.win=stats.win;row.score=stats.points;row.total=1;row.correct=stats.goals;row.streak=0;row.final=true;row.accuracy=false;}
 if(value.mode==='blind'&&value.blindStats?.rules===2){const stats=normalizeBlindStats(value.blindStats);if(!completed||!stats)return null;row.blindStats=stats;row.win=stats.win;row.score=stats.points;row.total=5;row.correct=stats.correct;row.streak=Math.min(row.streak,stats.correct);row.final=true;row.accuracy=false;}
 if(value.mode==='galeria'&&value.galleryStats?.rules===2){const stats=normalizeGalleryStats(value.galleryStats);if(!completed||!stats)return null;row.galleryStats=stats;row.win=stats.win;row.score=stats.points;row.total=1;row.correct=Number(stats.win===true);row.streak=0;row.final=true;row.accuracy=false;}
 if(value.mode==='partes'&&value.partsStats?.rules===2){const stats=normalizePartsStats(value.partsStats);if(!completed||!stats)return null;row.partsStats=stats;row.win=null;row.score=700;row.total=7;row.correct=0;row.streak=0;row.final=true;row.kind='solo';row.accuracy=false;}
 if(value.mode==='snake'&&value.snakeRetroStats?.rules===2){const stats=normalizeRetroStats(value.snakeRetroStats);if(!completed||!stats)return null;row.snakeRetroStats=stats;row.win=stats.win;row.score=stats.score;row.total=stats.eaten;row.correct=0;row.kind='solo';row.accuracy=false;}
 if(value.mode==='formula'&&completed){const stats=normalizeFormulaStats(value.formulaStats);if(value.formulaStats?.rules===2&&!stats)return null;if(stats){row.formulaStats=stats;row.win=stats.win;row.score=stats.score;row.total=stats.laps;row.kind='solo';row.accuracy=false;}}
 if(value.mode==='hockey'&&completed){const stats=normalizeHockeyStats(value.hockeyStats);if(value.hockeyStats?.rules===2&&!stats)return null;if(stats){row.hockeyStats=stats;row.win=stats.win;row.score=stats.score;row.total=stats.goals+stats.conceded;row.kind=stats.solo?'solo':'shared';row.accuracy=false;}}
 if(value.mode==='cross'){const stats=normalizeCrossStats(value.crossStats);if(stats){row.crossStats=stats;if(stats.forfeit){row.completed=false;row.win=null}row.accuracy=false;}}
 if(value.mode==='snake-online'){const stats=normalizeSerpentStats(value.serpentStats);if(stats){row.serpentStats=stats;if(stats.forfeit){row.completed=false;row.win=null}row.accuracy=false;}}
 if(value.mode==='vote'){const stats=normalizeVoteStats(value.voteStats);if(stats){row.voteStats=stats;row.completed=completed&&!stats.forfeit&&stats.voted>0;row.total=stats.rounds;row.correct=stats.voted;row.score=stats.voted*10;row.win=null;row.accuracy=false;}}
 if(value.mode==='odd'&&completed){const stats=normalizeOddStats(value.oddStats);if(stats)row.oddStats=stats}
 if(value.mode==='tower'&&completed){const stats=normalizeTowerStats(value.towerStats);if(stats)row.towerStats=stats}
 if(value.mode==='fruit'&&completed){const stats=normalizeFruitStats(value.fruitStats);if(stats)row.fruitStats=stats}
 if(value.mode==='floor'&&completed){const stats=normalizeFloorStats(value.floorStats);if(stats){row.floorStats=stats;if(stats.forfeit)row.win=null}}
 return row
}
function pickRecord(current,next){
 if(!current)return next
 if(current.mode==='cruci'&&next.mode==='cruci'){const chosen=preferCruciRecord(current,next);if(chosen)return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}}
 // A verified modern race record supersedes a legacy row with the same
 // private match ID, regardless of stale totals or claimed wins.
 if(current.mode==='bachillerato'&&next.mode==='bachillerato'&&(current.bachStats||next.bachStats)){
  const chosen=!current.bachStats?next:!next.bachStats?current:(next.revision||0)>(current.revision||0)?next:current;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 }
 if(current.mode==='bingo'&&next.mode==='bingo'&&(current.bingoStats||next.bingoStats)){
  const chosen=!current.bingoStats?next:!next.bingoStats?current:(next.revision||0)>(current.revision||0)?next:current;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 }
 if(current.mode==='ludo'&&next.mode==='ludo'&&(current.ludoStats||next.ludoStats)){
  const chosen=!current.ludoStats?next:!next.ludoStats?current:next.ludoStats.ended!==current.ludoStats.ended?(next.ludoStats.ended?next:current):(next.revision||0)>(current.revision||0)?next:current;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 }
 if(current.mode==='trivia'&&next.mode==='trivia'&&(current.triviaStats||next.triviaStats)){const chosen=!current.triviaStats?next:!next.triviaStats?current:next.triviaStats.records.length!==current.triviaStats.records.length?(next.triviaStats.records.length>current.triviaStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date)};}
 if(current.mode==='party'&&next.mode==='party'&&(current.partyStats||next.partyStats)){const chosen=!current.partyStats?next:!next.partyStats?current:next.partyStats.records.length!==current.partyStats.records.length?(next.partyStats.records.length>current.partyStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date)};}
 if(current.mode==='balance'&&next.mode==='balance'&&(current.balanceStats||next.balanceStats)){const chosen=!current.balanceStats?next:!next.balanceStats?current:next.balanceStats.records.length!==current.balanceStats.records.length?(next.balanceStats.records.length>current.balanceStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date)};}
 if(current.mode==='stroop'&&next.mode==='stroop'&&(current.stroopStats||next.stroopStats)){const chosen=!current.stroopStats?next:!next.stroopStats?current:next.stroopStats.records.length!==current.stroopStats.records.length?(next.stroopStats.records.length>current.stroopStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date)};}
 if(current.mode==='impostor'&&next.mode==='impostor'&&(current.spyStats||next.spyStats)){const chosen=!current.spyStats?next:!next.spyStats?current:next.spyStats.records.length!==current.spyStats.records.length?(next.spyStats.records.length>current.spyStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date)};}
 if(current.mode==='golf'&&next.mode==='golf'&&(current.golfStats||next.golfStats)){const chosen=!current.golfStats?next:!next.golfStats?current:next.golfStats.records.length!==current.golfStats.records.length?(next.golfStats.records.length>current.golfStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date)};}
 if(current.mode==='pool'&&next.mode==='pool'&&(current.poolStats||next.poolStats)){const chosen=!current.poolStats?next:!next.poolStats?current:next.poolStats.records.length!==current.poolStats.records.length?(next.poolStats.records.length>current.poolStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}}
 if(current.mode==='domino'&&next.mode==='domino'&&(current.dominoStats||next.dominoStats)){const chosen=!current.dominoStats?next:!next.dominoStats?current:next.dominoStats.records.length!==current.dominoStats.records.length?(next.dominoStats.records.length>current.dominoStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}}
 if(current.mode==='bowling'&&next.mode==='bowling'&&(current.bowlingStats||next.bowlingStats)){const chosen=!current.bowlingStats?next:!next.bowlingStats?current:next.bowlingStats.records.length!==current.bowlingStats.records.length?(next.bowlingStats.records.length>current.bowlingStats.records.length?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}}
 if(current.mode==='race'&&next.mode==='race'&&(current.saltoStats||next.saltoStats)){const chosen=!current.saltoStats?next:!next.saltoStats?current:next.total!==current.total?(next.total>current.total?next:current):next.completed!==current.completed?(next.completed?next:current):(next.revision||0)>(current.revision||0)?next:current;return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}}
 if(current.mode==='motor'&&next.mode==='motor'&&(current.motorStats||next.motorStats)){
  const chosen=!current.motorStats?next:!next.motorStats?current:next.total!==current.total?(next.total>current.total?next:current):next.completed!==current.completed?(next.completed?next:current):next.final!==current.final?(next.final?next:current):(next.revision||0)>(current.revision||0)?next:current;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 }
 if(current.mode==='football'&&next.mode==='football'&&(current.footballStats||next.footballStats)){const chosen=!current.footballStats?next:!next.footballStats?current:(next.revision||0)>(current.revision||0)?next:(next.revision||0)<(current.revision||0)?current:JSON.stringify(next.footballStats)>JSON.stringify(current.footballStats)?next:current;return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}}
 if(current.mode==='blind'&&next.mode==='blind'&&(current.blindStats||next.blindStats)){
  const chosen=!current.blindStats?next:!next.blindStats?current:(next.revision||0)>(current.revision||0)?next:(next.revision||0)<(current.revision||0)?current:JSON.stringify(next.blindStats)>JSON.stringify(current.blindStats)?next:current;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 }
 if(current.mode==='galeria'&&next.mode==='galeria'&&(current.galleryStats||next.galleryStats)){
  const chosen=!current.galleryStats?next:!next.galleryStats?current:(next.revision||0)>(current.revision||0)?next:(next.revision||0)<(current.revision||0)?current:JSON.stringify(next.galleryStats)>JSON.stringify(current.galleryStats)?next:current;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 }
 if(current.mode==='partes'&&next.mode==='partes'&&(current.partsStats||next.partsStats)){
  const chosen=!current.partsStats?next:!next.partsStats?current:(next.revision||0)>(current.revision||0)?next:(next.revision||0)<(current.revision||0)?current:JSON.stringify(next.partsStats)>JSON.stringify(current.partsStats)?next:current;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true}
 }
 if(current.mode==='snake'&&next.mode==='snake'&&Boolean(current.snakeRetroStats)!==Boolean(next.snakeRetroStats)){
  const chosen=current.snakeRetroStats?current:next;return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true};
 }
 if(current.mode==='formula'&&next.mode==='formula'&&Boolean(current.formulaStats)!==Boolean(next.formulaStats)){
  const chosen=current.formulaStats?current:next;
  return {...chosen,date:Math.min(current.date,next.date),personal:current.personal===true||next.personal===true};
 }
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
 if(current.mode==='formula'&&!current.formulaStats&&next.formulaStats)return {...current,formulaStats:next.formulaStats};
 if(current.mode==='hockey'&&!current.hockeyStats&&next.hockeyStats)return {...current,hockeyStats:next.hockeyStats};
 if(current.mode==='cross'&&!current.crossStats&&next.crossStats)return {...current,crossStats:next.crossStats};
 if(current.mode==='snake-online'&&!current.serpentStats&&next.serpentStats)return {...current,serpentStats:next.serpentStats};
 if(current.mode==='vote'&&!current.voteStats&&next.voteStats)return {...current,voteStats:next.voteStats};
 if(current.mode==='odd'&&!current.oddStats&&next.oddStats)return {...current,oddStats:next.oddStats};
 if(current.mode==='tower'&&!current.towerStats&&next.towerStats)return {...current,towerStats:next.towerStats};
 if(current.mode==='fruit'&&!current.fruitStats&&next.fruitStats)return {...current,fruitStats:next.fruitStats};
 if(current.mode==='floor'&&!current.floorStats&&next.floorStats)return {...current,floorStats:next.floorStats};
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
  if(row.mode==='snake-mini')accumulateOrchardStats(m,row);if(row.mode==='luck')accumulateOracleStats(m,row);if(row.mode==='central')accumulateCentralStats(m,row);if(row.mode==='casefile')accumulateTrainStats(m,row);if(row.mode==='aurora')accumulateAuroraStats(m,row);if(row.mode==='road')accumulateNightStats(m,row);if(row.mode==='meadow')accumulateMeadowStats(m,row);if(row.mode==='pizza')accumulatePizzaFestivalStats(m,row);if(row.mode==='penales')accumulatePenaltyCupStats(m,row);if(row.mode==='floor')accumulateFloorStats(m,row);if(row.mode==='fruit')accumulateFruitStats(m,row);if(row.mode==='tower')accumulateTowerStats(m,row);if(row.mode==='odd')accumulateOddStats(m,row);if(row.mode==='vote')accumulateVoteStats(m,row);if(row.mode==='snake-online')accumulateSerpentStats(m,row);if(row.mode==='cross')accumulateCrossStats(m,row);if(row.mode==='hockey')accumulateHockeyStats(m,row);if(row.mode==='formula')accumulateFormulaStats(m,row);if(row.mode==='snake')accumulateRetroStats(m,row);if(row.mode==='partes')accumulatePartsStats(m,row);if(row.mode==='galeria')accumulateGalleryStats(m,row);if(row.mode==='blind')accumulateBlindStats(m,row);if(row.mode==='football')accumulateFootballStats(m,row);if(row.mode==='motor')accumulateMotorStats(m,row);if(row.mode==='race')accumulateSaltoStats(m,row);if(row.mode==='bowling')accumulateBowlingStats(m,row);if(row.mode==='domino')accumulateDominoStats(m,row);if(row.mode==='pool')accumulatePoolStats(m,row);if(row.mode==='trivia')accumulateTriviaStats(m,row);if(row.mode==='party')accumulatePartyStats(m,row);if(row.mode==='balance')accumulateBalanceStats(m,row);if(row.mode==='stroop')accumulateStroopStats(m,row);if(row.mode==='impostor')accumulateSpyStats(m,row);if(row.mode==='golf')accumulateGolfStats(m,row);if(row.mode==='ludo')accumulateLudoStats(m,row);if(row.mode==='bingo')accumulateBingoStats(m,row);if(row.mode==='bachillerato')accumulateBachStats(m,row);if(row.mode==='cruci')accumulateCruciStats(m,row);modes.set(row.mode,m)
 }
 // Points from different minigames have different units: rank by wins and
 // finished games first, not by the raw score of a racing/high-score title.
 summary.bestGames=[...modes.values()].map(({floorMaps,towerStyles,oddFamilies,votePacks,serpentMaps,crossRoutes,hockeyArenas,formulaTracks,retroModes,partsLessons,galleryModels,blindDifficulties,footballPitches,motorTracks,ludoVariants,bingoFormats,bachLetters,...publicMetrics})=>publicMetrics).sort((a,b)=>b.wins-a.wins||b.completed-a.completed||b.played-a.played||b.rounds-a.rounds||a.mode.localeCompare(b.mode)).slice(0,allGames?modes.size:3)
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
export async function publicProfile(db,credential,clock=Date.now){
 const record=await find(db,credential,clock);if(!record)return null
 const profile=profileShape(record)
 return {...profile,summary:profile.shareProgress?profileSummary(record.rows):null}
}

const buckets=new Map()
function limited(key,max,period,clock){
 const now=clock();if(buckets.size>2048){for(const [k,v] of buckets)if(v.end<=now)buckets.delete(k);while(buckets.size>4096)buckets.delete(buckets.keys().next().value)}
 const previous=buckets.get(key),b=previous&&previous.end>now?previous:{n:0,end:now+period};buckets.set(key,b);return ++b.n>max
}
async function input(request,limit=BODY_LIMIT){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('Envía datos JSON válidos.')
 const reader=request.body?.getReader();if(!reader)throw Error('Solicitud no válida.')
 let bytes=0,body='';const decoder=new TextDecoder('utf-8',{fatal:true})
 for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>limit){await reader.cancel();throw Error('Los datos del perfil son demasiado grandes. Sincroniza en partes.')}body+=decoder.decode(value,{stream:true})}
 const parsed=JSON.parse(body+decoder.decode());if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Solicitud no válida.')
 if(parsed.rows!=null&&(!Array.isArray(parsed.rows)||parsed.rows.length>ROW_LIMIT))throw Error('Envía como máximo '+ROW_LIMIT+' registros por sincronización.')
 return parsed
}
async function handleProfile(request,db,clock){
 const url=new URL(request.url),route=url.pathname,method=request.method.toUpperCase()
 if(!['/api/profile/feed','/api/profile/create','/api/profile/state','/api/profile/sync','/api/profile/leaderboard','/api/profile/public','/api/profile/security','/api/profile/login','/api/profile/logout','/api/profile/revoke','/api/profile/challenge'].includes(route))return fail('Ruta de perfil no disponible.',404)
 if(route.endsWith('/security')?!['GET','POST'].includes(method):(route.endsWith('/state')||route.endsWith('/leaderboard')||route.endsWith('/public')||route.endsWith('/challenge'))?method!=='GET':method!=='POST')return fail('Método no permitido.',405)
 if(!db)return fail('La nube no está disponible; puedes seguir jugando en el dispositivo.',503)
 const ip=request.headers.get('CF-Connecting-IP')||'local'
 if(limited((route.endsWith('/create')?'profile-create:':'profile-request:')+ip,route.endsWith('/create')?80:1500,60000,clock))return fail('Espera un momento antes de volver a sincronizar.',429)
 if(['/api/profile/security','/api/profile/login','/api/profile/revoke','/api/profile/logout','/api/profile/challenge'].includes(route)&&url.protocol!=='https:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))return fail('Conexión segura requerida.',400)
 if(route.endsWith('/challenge'))return passwordChallenge(db,url.searchParams.get('name')||'',ip,clock)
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
  const own=await find(db,recoverAuth(request),clock)
  const raw=(await db.prepare(rankingSQL).bind(mode,own?.id||'').all()).results
  const players=raw.map((row,index)=>{
   const look=sanitizeLook(typeof row.look==='string'?JSON.parse(row.look):row.look)
   return {rank:row.place,name:row.name,look,avatar:characterFor(look).emoji,score:row.score,wins:row.wins,completed:row.completed,played:row.played}
  })
  return json({mode,limit:20,source:'personal',ranking:'score',players:players.slice(0,20),mine:players[raw.findIndex(r=>r.owner===own?.id)]||null})
 }
 let data={};if(method==='POST'){try{data=await input(request,['/api/profile/security','/api/profile/login','/api/profile/revoke','/api/profile/logout'].includes(route)?4096:BODY_LIMIT)}catch(err){return fail(err instanceof SyntaxError?'Solicitud no válida.':err.message,400)}}
 if(['/api/profile/security','/api/profile/login','/api/profile/revoke'].includes(route)&&('password' in data||'currentPassword' in data))return fail('Actualiza GameQuiz para usar el acceso seguro.',400)
 if(route.endsWith('/login'))return login(request,db,data,clock,ip)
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
 let record=await find(db,credential,clock);if(!record)return invalid()
 if(limited('profile-id:'+record.id,180,60000,clock))return fail('Espera un momento antes de sincronizar de nuevo.',429)
 if(route.endsWith('/state'))return json(responseState(record))
 if(['/api/profile/security','/api/profile/logout','/api/profile/revoke'].includes(route))return manageSecurity(request,db,record,route,data,clock,ip)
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
  record=await find(db,credential,clock);if(!record)return invalid()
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
 const records=new Map(),securityRecords=new Map(),sessions=new Map(),attempts=new Map();let challengeKey=null
 const byKey=key=>Array.from(records.values()).find(row=>row.name_key===key)
 return {prepare(query){const bind=(...args)=>({first(){
  if(query===selectSQL)return records.has(args[0])?{...records.get(args[0])}:null
  if(query===lookupChallengeKey)return challengeKey?{secret:challengeKey}:null
  if(query===lookupNameSecurity){const p=byKey(args[0]);return p?{id:p.id,...securityRecords.get(p.id)}:null}
  if(query===securitySQL)return securityRecords.has(args[0])?{...securityRecords.get(args[0])}:null
  if(query===sessionSQL){const [hash,id,now]=args,v=sessions.get(hash),security=securityRecords.get(id);return v?.profile_id===id&&security?.generation===v.generation&&v.expires_at>now?{profile_id:id,expires_at:v.expires_at}:null}
  if(query===attemptSQL){const [key,end,now]=args,prev=attempts.get(key);const next=prev&&prev.expires_at>now?{...prev,count:Math.min(prev.count+1,1000)}:{count:1,expires_at:end};attempts.set(key,next);return {count:next.count}}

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
  if(query===insertChallengeKey){if(challengeKey)return {meta:{changes:0}};challengeKey=args[0];return {meta:{changes:1}}}
  if(query===securityInsert){const [id,salt,client_salt,password_hash,iterations,generation,changed_at]=args;if(securityRecords.has(id))return {meta:{changes:0}};securityRecords.set(id,{salt,client_salt,password_hash,iterations,generation,changed_at});return {meta:{changes:1}}}
  if(query===securityUpdate){const [salt,client_salt,password_hash,iterations,generation,changed_at,id,previous]=args;if(securityRecords.get(id)?.generation!==previous)return {meta:{changes:0}};securityRecords.set(id,{salt,client_salt,password_hash,iterations,generation,changed_at});return {meta:{changes:1}}}
  if(query===generationUpdate){const [generation,changed_at,id,previous]=args,old=securityRecords.get(id);if(old?.generation!==previous)return {meta:{changes:0}};securityRecords.set(id,{...old,generation,changed_at});return {meta:{changes:1}}}
  if(query===sessionInsert){const [hash,expires_at,id,generation]=args;if(securityRecords.get(id)?.generation!==generation)return {meta:{changes:0}};sessions.set(hash,{profile_id:id,generation,expires_at});return {meta:{changes:1}}}
  if(query===sessionRemove){const [hash,id]=args;if(sessions.get(hash)?.profile_id!==id)return {meta:{changes:0}};sessions.delete(hash);return {meta:{changes:1}}}
  if(query===sessionPrune){const [id,now]=args;let n=0;for(const [hash,v] of sessions)if(v.profile_id===id&&(v.expires_at<=now||v.generation!==securityRecords.get(id)?.generation)){sessions.delete(hash);n++}return {meta:{changes:n}}}
  if(query===attemptPrune){let n=0;for(const [k,v] of attempts)if(v.expires_at<=args[0]){attempts.delete(k);n++}return {meta:{changes:n}}}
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
 for(const schema of [securitySchema,sessionsSchema,sessionsIndex,attemptsSchema,attemptsIndex,challengeSchema])sql.exec(schema)
 if(!sql.prepare('PRAGMA table_info(game_profile_security)').all().some(c=>c.name==='client_salt')){sql.exec('DELETE FROM game_profile_sessions; DELETE FROM game_profile_security; ALTER TABLE game_profile_security ADD COLUMN client_salt TEXT NOT NULL DEFAULT \'\'')}
 sql.exec('CREATE TABLE IF NOT EXISTS game_profile_raffles (profile_id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL, updated_at INTEGER NOT NULL)')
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
 if((!allowedModes.has(game)&&!Object.hasOwn(originals,game))||!['read','like','save','comment','remove'].includes(op))return fail('Publicación no válida.',400)
 const auth=recoverAuth(request),record=auth?await find(db,auth,clock):null
 if(!record&&(auth||op!=='read'))return fail('Guarda tu perfil para participar.',401)
 const id=record?.id||''
 if(op==='like'||op==='save'){
  if(typeof value!=='boolean')return fail('Valor inválido.',400)
  if(value)await db.prepare("INSERT OR IGNORE INTO game_feed VALUES(?,?,?,'','',?)").bind(game,op,id,clock()).run()
  else await db.prepare('DELETE FROM game_feed WHERE game=? AND kind=? AND owner=?').bind(game,op,id).run()
 }else if(op==='comment'){
  const body=typeof value==='string'?value.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').trim():''
  if(!body||body.length>180||/gqs?1\.[\w-]+\./.test(body))return fail('Escribe hasta 180 caracteres, sin claves.',400)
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
