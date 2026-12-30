import {authenticatedProfileId} from './profiles.mjs'
import {sanitizeRaffleDraft} from '../arcade/raffle-data.mjs'
const MAX=512*1024
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
const err=(message,status)=>json({error:message},status)
const select='SELECT revision,payload FROM game_profile_raffles WHERE profile_id=?'
const insert='INSERT OR IGNORE INTO game_profile_raffles(profile_id,revision,payload,updated_at) VALUES (?,1,?,?)'
const update='UPDATE game_profile_raffles SET revision=revision+1,payload=?,updated_at=? WHERE profile_id=? AND revision=?'
const auth=req=>(req.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'')
const buckets=new Map()
function limited(id,now){if(buckets.size>3000){for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k);while(buckets.size>6000)buckets.delete(buckets.keys().next().value)}const previous=buckets.get(id);const v=previous&&previous.until>now?previous:{n:0,until:now+60000};buckets.set(id,v);return ++v.n>60}
async function payload(req){
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('Envía datos JSON.')
 const reader=req.body?.getReader();if(!reader)throw Error('Solicitud vacía.')
 const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,s='';
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX){await reader.cancel();throw Error('Respaldo demasiado grande (máximo 512 KB).')}s+=decoder.decode(value,{stream:true})}
 const data=JSON.parse(s+decoder.decode());
 if(!data||!Number.isInteger(data.baseRevision)||data.baseRevision<0||data.baseRevision>1000000000||!data.draft||typeof data.draft!=='object'||Array.isArray(data.draft))throw Error('Respaldo inválido.')
 const draft=sanitizeRaffleDraft(data.draft);
 return {baseRevision:data.baseRevision,draft}
}
async function lookup(db,id){const row=await db.prepare(select).bind(id).first();return row?{revision:Number(row.revision),draft:sanitizeRaffleDraft(JSON.parse(row.payload))}:{revision:0,draft:null}}
export async function raffleBackupAPI(req,db,clock=Date.now){
 const url=new URL(req.url),origin=req.headers.get('Origin'),cors=origin==='https://geocam25.github.io'
 if(origin&&origin!==url.origin&&!cors)return err('Origen no permitido.',403)
 const wrap=r=>{if(cors){r.headers.set('Access-Control-Allow-Origin',origin);r.headers.set('Vary','Origin')}return r}
 if(req.method==='OPTIONS')return wrap(new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store'}}))
 if(!['GET','POST'].includes(req.method))return wrap(err('Método no permitido.',405))
 if(!db)return wrap(err('El respaldo privado no está disponible.',503))
 try{
  const id=await authenticatedProfileId(db,auth(req),clock)
  if(!id)return wrap(err('Inicia sesión para sincronizar sorteos privados.',401))
  if(limited(id,clock()))return wrap(err('Espera unos segundos antes de sincronizar.',429))
  const existing=await lookup(db,id);
  if(req.method==='GET')return wrap(json(existing))
  let x;try{x=await payload(req)}catch(e){return wrap(err(e.message,400))}
  const serialized=JSON.stringify(x.draft);
  if(existing.draft&&JSON.stringify(existing.draft)===serialized)return wrap(json(existing))
  if(x.baseRevision!==existing.revision)return wrap(json({error:'Hay un respaldo distinto de otro dispositivo.',code:'RAFFLE_CONFLICT',...existing},409))
  // Revalidate auth immediately before writing, including expiry/revocation.
  if(await authenticatedProfileId(db,auth(req),clock)!==id)return wrap(err('Sesión terminada.',401))
  const result=x.baseRevision===0?await db.prepare(insert).bind(id,serialized,clock()).run():await db.prepare(update).bind(serialized,clock(),id,x.baseRevision).run();
  if(!Number(result?.meta?.changes))return wrap(json({error:'Otro dispositivo actualizó el respaldo.',code:'RAFFLE_CONFLICT',...await lookup(db,id)},409))
  return wrap(json({revision:x.baseRevision+1,draft:x.draft}))
 }catch{return wrap(err('No se pudo sincronizar el respaldo. Tu lista local permanece aquí.',503))}
}
