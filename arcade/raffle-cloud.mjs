import {emptyRaffleDraft,sanitizeRaffleDraft,RAFFLE_STORAGE_KEY} from './raffle-data.mjs'
import {roomRequest} from './room-request.mjs'
const PREFIX='gq-raffle-private-v2:',ACTIVE='gq-raffle-active-v2'
export const raffleAccountId=cred=>/^gqs?1\.([a-f0-9-]{36})\.[a-f0-9]{64}$/i.exec(cred||'')?.[1]||'guest'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const hasData=d=>!!(d?.names||d?.prizes||d?.results?.length||d?.history?.length)
const fresh=()=>({draft:emptyRaffleDraft(),revision:0,known:false,dirty:false,conflict:null,previous:null})
export function startRaffleCloudSync({credential,request=roomRequest,storage=globalThis.localStorage,events=globalThis.window,online=()=>globalThis.navigator?.onLine!==false,delay=1200}={}){
 let id=null,epoch=0,timer=null,busy=false,pending=false,stopped=false,status='local'
 const get=(key,fallback)=>{try{return JSON.parse(storage.getItem(key))??fallback}catch{return fallback}}
 const put=(key,value)=>{try{storage.setItem(key,JSON.stringify(value));return true}catch{return false}}
 const readActive=()=>sanitizeRaffleDraft(get(RAFFLE_STORAGE_KEY,null))
 const slot=(account=id)=>{const v=get(PREFIX+account,null);if(!v)return fresh();return {...fresh(),...v,draft:sanitizeRaffleDraft(v.draft)}}
 const signal=(type,detail={})=>{try{events?.dispatchEvent(new CustomEvent(type,{detail}))}catch{}}
 const setStatus=s=>{status=s;signal('gamequiz:raffle-sync-status',{status:s,hasPrevious:!!(id&&slot().previous)})}
 function restore(draft,force=false){try{if(force)storage.removeItem(RAFFLE_STORAGE_KEY)}catch{};put(RAFFLE_STORAGE_KEY,sanitizeRaffleDraft(draft));signal('gamequiz:raffle-cloud-updated',{force})}
 function capture(account){if(account==null||get(ACTIVE,null)!==account)return;const d=readActive(),s=slot(account);if(!eq(d,s.draft)){s.draft=d;s.dirty=account!=='guest';s.conflict=null;put(PREFIX+account,s)}}
 function assign(reason='startup'){
  if(stopped)return;
  const next=raffleAccountId(credential?.()),marker=get(ACTIVE,null);
  if(id===next&&marker===next){schedule(0);return}
  const old=id??marker;capture(old);
  let s=slot(next);
  // Migrate the old un-namespaced local draft at the first upgrade, or the
  // current guest's data when explicitly creating a new profile.
  if(marker===null){const d=readActive();if(hasData(d)&&!hasData(s.draft)){s.draft=d;s.dirty=next!=='guest';put(PREFIX+next,s)}}
  if(reason==='create'&&old==='guest'&&next!=='guest'&&!hasData(s.draft)){s.draft=slot('guest').draft;s.dirty=hasData(s.draft);put(PREFIX+next,s)}
  epoch++;id=next;put(ACTIVE,next);restore(s.draft,true);
  setStatus(next==='guest'?'local':s.conflict?'conflict':s.dirty?'pending':'connecting');schedule(0)
 }
 function schedule(ms=delay){if(stopped||id==='guest')return;clearTimeout(timer);timer=setTimeout(()=>{timer=null;sync()},ms)}
 function updated(){
  if(stopped)return;const current=raffleAccountId(credential?.());
  if(current!==id||get(ACTIVE,null)!==id){assign('account');return}
  const s=slot(),draft=readActive();if(eq(draft,s.draft))return;
  s.draft=draft;s.dirty=id!=='guest';// never overwrite another device merely because the local list changed
  put(PREFIX+id,s);setStatus(id==='guest'?'local':s.conflict?'conflict':online()?'pending':'offline');schedule()
 }
 async function sync(){
  if(stopped)return;
  if(busy){pending=true;return}
  if(raffleAccountId(credential?.())!==id){assign('account');return}
  if(id==='guest'){setStatus('local');return}
  if(!online()){setStatus('offline');return}
  const account=id,scope=epoch,cred=credential(),base=()=>slot(account),ok=()=>!stopped&&scope===epoch&&id===account&&get(ACTIVE,null)===account;
  busy=true;setStatus('syncing');
  try{
   let s=base(),remote=await request('raffle-backup',undefined,cred);if(!ok())return;
   if(!Number.isInteger(remote?.revision)||remote.revision<0)throw Error('Respaldo no confirmado.');
   s=base();const incoming=remote.draft===null?emptyRaffleDraft():sanitizeRaffleDraft(remote.draft);
   if(eq(s.draft,incoming)){s.revision=remote.revision;s.dirty=false;s.known=true;s.conflict=null;put(PREFIX+account,s);setStatus('synced');return}
   if(s.dirty&&remote.revision!==s.revision&&remote.revision!==0){
    s.conflict={draft:incoming,revision:remote.revision};put(PREFIX+account,s);setStatus('conflict');return;
   }
   if(s.dirty){
    // CAS prevents a second browser from clobbering the active list.
    const sent=s.draft;let saved;
    try{saved=await request('raffle-backup',{baseRevision:remote.revision,draft:sent},cred)}
    catch(e){if(ok()&&(e.code==='RAFFLE_CONFLICT'||e.data?.code==='RAFFLE_CONFLICT')){s=base();s.conflict={draft:sanitizeRaffleDraft(e.data.draft),revision:e.data.revision};put(PREFIX+account,s);setStatus('conflict');return}throw e}
    if(!ok())return;
    if(!Number.isInteger(saved?.revision))throw Error('No se confirmó el respaldo.');
    s=base();s.revision=saved.revision;s.known=true;s.dirty=!eq(s.draft,sent);s.conflict=null;put(PREFIX+account,s);setStatus(s.dirty?'pending':'synced');if(s.dirty)pending=true;return
   }
   s.draft=incoming;s.revision=remote.revision;s.known=true;s.conflict=null;put(PREFIX+account,s);restore(incoming);setStatus('synced')
  }catch(e){if(ok())setStatus(!online()?'offline':e?.status===401?'login':'pending')}
  finally{busy=false;if(pending){pending=false;schedule(250)}}
 }
 function resolve(choice){
  const s=slot();if(id==='guest'||!s.conflict||!['local','cloud'].includes(choice))return;
  if(choice==='cloud'){s.previous=s.draft;s.draft=s.conflict.draft;s.dirty=false;restore(s.draft,true)}
  else{s.previous=s.conflict.draft;s.dirty=true}
  s.revision=s.conflict.revision;s.known=true;s.conflict=null;put(PREFIX+id,s);setStatus(s.dirty?'pending':'synced');schedule(0)
 }
 function backupPrevious(){const previous=slot().previous;if(!previous)return;const url=URL.createObjectURL(new Blob([JSON.stringify(previous,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='GameQuiz-sorteo-respaldo.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 const changed=e=>assign(e?.detail?.reason),opened=()=>{setStatus(status);schedule(0)},connected=()=>schedule(0),disconnected=()=>setStatus(id==='guest'?'local':'offline'),storageChanged=e=>{if(e.key==='gq-profile-cloud-v1')assign('account');if(e.key===RAFFLE_STORAGE_KEY&&get(ACTIVE,null)===id)updated()},decision=e=>resolve(e.detail?.choice),backup=()=>backupPrevious();
 for(const [name,fn] of [['gamequiz:profile-changed',changed],['gamequiz:raffle-updated',updated],['gamequiz:raffle-opened',opened],['gamequiz:raffle-resolve',decision],['gamequiz:raffle-backup-previous',backup],['online',connected],['offline',disconnected],['focus',connected],['storage',storageChanged]])events?.addEventListener(name,fn)
 assign()
 return {sync,resolve,updated,assign,get status(){return status},destroy(){stopped=true;epoch++;clearTimeout(timer);for(const [name,fn] of [['gamequiz:profile-changed',changed],['gamequiz:raffle-updated',updated],['gamequiz:raffle-opened',opened],['gamequiz:raffle-resolve',decision],['gamequiz:raffle-backup-previous',backup],['online',connected],['offline',disconnected],['focus',connected],['storage',storageChanged]])events?.removeEventListener(name,fn)}}
}
