import {storage} from './ui.mjs';
import {roomRequest} from './room-request.mjs';
import {readProgress} from './progress.mjs';
import {sanitizeLook,characterFor} from './characters.mjs';

const cloudKey='gq-profile-cloud-v1',ledgerKey='gq95-progress-v1',profileKey='gq3-profile';
const validRow=r=>r&&typeof r.id==='string'&&typeof r.mode==='string';
const score=r=>Number.isFinite(+r)?+r:0;
function profileValue(p={}){const look=sanitizeLook(p.look);return {name:String(p.name||'Jugador').trim().slice(0,20)||'Jugador',look,avatar:characterFor(look).emoji,shareProgress:p.shareProgress!==false}}
function chooseRow(local,remote){
 if(!local)return remote;
 if(!remote)return local;
 // A more advanced round, a finished result, or newer authoritative revision wins.
 let newer=local;
 if(score(remote.total)>score(local.total))newer=remote;
 else if(score(remote.total)===score(local.total)){
  if(remote.final&&!local.final)newer=remote;
  else if(!(local.final&&!remote.final)){
   if(remote.completed&&!local.completed)newer=remote;
   else if(!(local.completed&&!remote.completed)&&score(remote.revision)>score(local.revision))newer=remote;
   else if(remote.completed===local.completed&&score(remote.revision)===score(local.revision)&&score(remote.score)>score(local.score))newer=remote;
  }
 }
 // Local history retains fields (e.g. details) which the server intentionally omits.
 return {...local,...newer,id:local.id,completed:!!(local.completed||remote.completed),win:newer.completed?newer.win:local.completed?local.win:remote.completed?remote.win:newer.win,personal:!!(local.personal||remote.personal),date:Math.min(score(local.date)||Infinity,score(remote.date)||Infinity)===Infinity?Date.now():Math.min(score(local.date)||Infinity,score(remote.date)||Infinity)};
}
export function mergeCloudRows(local=[],remote=[]){
 const byId=new Map();
 for(const r of [...local.filter(validRow),...remote.filter(validRow)])byId.set(r.id,chooseRow(byId.get(r.id),r));
 return [...byId.values()].sort((a,b)=>score(b.date)-score(a.date));
}
const rowPayload=r=>Object.fromEntries(['id','mode','date','startedAt','kind','score','correct','total','streak','completed','final','revision','win','accuracy','cup','personal','key7'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]]));
const fp=r=>JSON.stringify(rowPayload(r));
const cleanRows=rows=>rows.filter(validRow).map(rowPayload);

export function createCloudProfile({store=storage,request=roomRequest,onChange=()=>{},online=()=>globalThis.navigator?.onLine!==false,deferMs=1100}={}){
 let state=store.get(cloudKey,{})||{},profile=profileValue(store.get(profileKey,{}));
 const sent=new Map();
 let active=null,timer=null,queued=false,epoch=0,loaded=false,status=state.nameConflict?'name-conflict':'local',lastError=state.nameConflict?'Ese nombre ya está ocupado. Elige otro; tus puntos están a salvo.':'',profileGeneration=0;
 function save(){store.set(cloudKey,state);store.set(profileKey,profile)}
 function notify(){onChange({status,lastError,profile:{...profile},setup:!!state.setup,credential:!!state.credential,summary:state.summary||null,nameConflict:!!state.nameConflict})}
 function setStatus(value,error=''){status=value;lastError=error;notify()}
 function setProfile(value,{pending=true}={}){profile=profileValue(value);if(pending){state.setup=true;state.dismissed=false;state.pendingProfile=true;state.nameConflict=false;lastError='';status='local';profileGeneration++;}save();notify()}
 function mergeRows(rows){const local=readProgress(store),merged=mergeCloudRows(local,Array.isArray(rows)?rows:[]);if(JSON.stringify(local)!==JSON.stringify(merged))store.set(ledgerKey,{version:1,rows:merged})}
 function apply(data,{acceptProfile=true,generation=profileGeneration}={}){
  if(!data||!data.profile||!Array.isArray(data.rows))throw Error('La nube no confirmó tu perfil.');
  mergeRows(data.rows);
  state.revision=data.revision;state.summary=data.summary||null;state.lastSync=Date.now();state.setup=true;state.dismissed=false;
  if(acceptProfile&&generation===profileGeneration&&!state.pendingProfile){profile=profileValue(data.profile)}
  save();
 }
 function due(){
  return readProgress(store).some(r=>sent.get(r.id)!==fp(r));
 }
 function schedule(wait=deferMs){
  if(!state.setup||status==='credential-error'||(state.nameConflict&&!state.credential)||(!state.pendingProfile&&loaded&&!due()))return;
  if(timer!==null&&wait>=deferMs)return;clearTimeout(timer);timer=setTimeout(()=>{timer=null;sync()},wait);
 }
 async function doSync(){
  if(!state.setup)return;
  if(state.nameConflict&&!state.credential){setStatus('name-conflict','Ese nombre ya está ocupado. Elige otro; tus puntos están a salvo.');return;}
  if(!online()){setStatus('offline');return;}
  const scope=epoch,generation=profileGeneration;
  setStatus('syncing');
  try{
   if(!state.credential){
    const requested=readProgress(store).slice(0,80);
    const data=await request('profile/create',{...profile,rows:cleanRows(requested)},null);
    if(scope!==epoch)return;
    if(typeof data.credential!=='string'||!data.credential)throw Error('La nube no devolvió una clave.');
    state.credential=data.credential;loaded=true;
    if(generation===profileGeneration)state.pendingProfile=false;
    apply(data,{generation});
    requested.forEach(r=>sent.set(r.id,fp(r)));
   }else if(!loaded){
    const data=await request('profile/state',undefined,state.credential);
    if(scope!==epoch)return;
    loaded=true;apply(data,{acceptProfile:!state.pendingProfile});sent.clear();
    data.rows.filter(validRow).forEach(r=>sent.set(r.id,fp(r)));
   }
   let rounds=0;
   while(scope===epoch&&rounds++<10){
    const rows=readProgress(store).filter(r=>sent.get(r.id)!==fp(r)).slice(0,80);
    const pending=!!state.pendingProfile,gen=profileGeneration;
    if(!rows.length&&!pending)break;
    const data=await request('profile/sync',{rows:cleanRows(rows),...(pending?{profile:{name:profile.name,look:profile.look,shareProgress:profile.shareProgress},revision:state.revision}:{})},state.credential);
    if(scope!==epoch)return;
    if(pending&&gen===profileGeneration&&!data.profileConflict)state.pendingProfile=false;
    apply(data,{generation:gen});
    rows.forEach(r=>sent.set(r.id,fp(r)));
   }
   if(scope===epoch){queued=due()||state.pendingProfile;setStatus(state.nameConflict?'name-conflict':queued?'pending':'synced',state.nameConflict?'Ese nombre ya está ocupado. Elige otro; tus puntos están a salvo.':'');}
  }catch(err){if(scope!==epoch)return;
   if(err.code==='NAME_TAKEN'||err.data?.code==='NAME_TAKEN'){
    if(generation===profileGeneration){
     state.nameConflict=true;state.pendingProfile=false;
     if(state.credential&&err.data?.profile&&Array.isArray(err.data.rows)){
      apply(err.data,{generation});
      err.data.rows.filter(validRow).forEach(r=>sent.set(r.id,fp(r)));
     }
     save();setStatus('name-conflict',err.message||'Ese nombre ya está ocupado. Elige otro. Tus puntos se conservan.');
    }else{queued=true;}
    return;
   }
   setStatus(err.status===401||err.status===403?'credential-error':online()?'pending':'offline',err.message||'No pudimos sincronizar.')}
 }
 function sync(){
  if(active){queued=true;return active}
  clearTimeout(timer);timer=null;
  active=doSync().finally(()=>{active=null;if(queued){queued=false;schedule(2500)}});
  return active;
 }
 async function recover(credential){
  credential=String(credential||'').trim();
  if(!credential)throw Error('Escribe tu clave privada.');
  if(credential===state.credential){loaded=false;await sync();if(status!=='synced')throw Error(lastError||'No se pudo recuperar.');return profile}
  // Verify first, before changing any local data/account. An in-flight old-account sync
  // is invalidated after successful authorization, not allowed to update the new account.
  const data=await request('profile/state',undefined,credential);
  if(!data?.profile||!Array.isArray(data.rows))throw Error('No se pudo abrir ese perfil.');
  epoch++;clearTimeout(timer);timer=null;queued=false;
  const backups=store.get('gq-profile-device-backups',[]);
  store.set('gq-profile-device-backups',[...backups,{date:Date.now(),profile,rows:readProgress(store),legacy:store.get('gq3-history',[]),duels:store.get('gq-duel-results',[]),cup:store.get('gq-cup',null),crucigramas:store.get('gq4-cruci-chile',null)}].slice(-3));
  store.remove('gq3-history');store.remove('gq-duel-results');store.remove('gq-cup');store.remove('gq4-cruci-chile');
  store.set(ledgerKey,{version:1,rows:mergeCloudRows([],data.rows)});
  profile=profileValue(data.profile);state={credential,setup:true,summary:data.summary||null,revision:data.revision,lastSync:Date.now(),pendingProfile:false};loaded=true;sent.clear();data.rows.filter(validRow).forEach(r=>sent.set(r.id,fp(r)));save();setStatus('synced');return profile;
 }
 return {
  get profile(){return profile},get credential(){return state.credential||''},get status(){return status},get lastError(){return lastError},get nameConflict(){return !!state.nameConflict},get summary(){return state.summary||null},
  get needsSetup(){return !state.setup&&!state.dismissed},get configured(){return !!state.setup},
  configure(value){setProfile(value);schedule(100);return profile},
  dismiss(){state.dismissed=true;save();notify()},
  roomFields(){return state.credential?{profileCredential:state.credential}:{}},
  recover,sync,schedule,notify,
  refresh(){loaded=false;return sync()}
 }
}
