import {normalizeTriviaStats} from './trivia-progress.mjs';
import {normalizePartyStats} from './party-progress.mjs';
import {normalizeBalanceStats} from './balance-progress.mjs';
import {normalizeStroopStats} from './stroop-progress.mjs';
import {normalizeSpyStats} from './impostor-progress.mjs';
import {normalizeGolfStats} from './golf-progress.mjs'
import {normalizePoolStats} from './pool-progress.mjs'
import {normalizeDominoStats} from './domino-progress.mjs'
import {normalizeBowlingStats} from './bowling-progress.mjs'
import {normalizeSaltoStats} from './salto-progress.mjs'
import {normalizeBachStats} from './bach-progress.mjs'
import {normalizeBingoStats} from './bingo-progress.mjs'
import {normalizeCruciStats,preferCruciRecord} from './cruci-progress.mjs'
import {normalizeLudoStats} from './ludo-progress.mjs'
import {normalizeMotorStats} from './motor-progress.mjs'
import {normalizeFootballStats} from './football-progress.mjs'
import {normalizeBlindStats} from './blind-progress.mjs'
import {normalizeGalleryStats} from './gallery-progress.mjs'
import {normalizePartsStats} from './parts-progress.mjs'
import {normalizeRetroStats} from './snake-retro-progress.mjs'
import {normalizeFormulaStats} from './formula-progress.mjs'
import {normalizeHockeyStats} from './hockey-progress.mjs'
import {normalizeCrossStats} from './cross-progress.mjs'
import {normalizeSerpentStats} from './serpent-progress.mjs'
import {normalizeVoteStats} from './vote-progress.mjs'
import {normalizeOddStats} from './odd-progress.mjs'
import {normalizeFloorStats} from './floor-progress.mjs'
import {normalizeFruitStats} from './fruit-progress.mjs'
import {normalizeTowerStats} from './tower-progress.mjs'
import {storage} from './ui.mjs';
import {roomRequest} from './room-request.mjs';
import {readProgress} from './progress.mjs';
import {sanitizeLook,characterFor} from './characters.mjs';
import {validatePassword,makeClientSalt,checkPasswordChallenge,derivePasswordProof} from './password-proof.mjs';

const cloudKey='gq-profile-cloud-v1',ledgerKey='gq95-progress-v1',profileKey='gq3-profile';
const validRow=r=>r&&typeof r.id==='string'&&typeof r.mode==='string';
const score=r=>Number.isFinite(+r)?+r:0;
function profileValue(p={}){const look=sanitizeLook(p.look);return {name:String(p.name||'Jugador').trim().slice(0,20)||'Jugador',look,avatar:characterFor(look).emoji,shareProgress:p.shareProgress!==false}}
function chooseRow(local,remote){
 if(!local)return remote;
 if(!remote)return local;
 if(local.mode==='cruci'&&remote.mode==='cruci'){
  const chosen=preferCruciRecord(local,remote),stats=normalizeCruciStats(chosen?.cruciStats);
  if(stats)return {...local,...chosen,id:local.id,cruciStats:stats,score:stats.score,total:stats.words,correct:stats.words,streak:0,completed:true,final:true,kind:'solo',accuracy:false,win:null,date:Math.min(score(local.date)||Infinity,score(remote.date)||Infinity)===Infinity?Date.now():Math.min(score(local.date)||Infinity,score(remote.date)||Infinity)};
 }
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
 const floorStats=local.mode==='floor'?(normalizeFloorStats(newer.floorStats)||normalizeFloorStats(local.floorStats)||normalizeFloorStats(remote.floorStats)):null;
 const fruitStats=local.mode==='fruit'?(normalizeFruitStats(newer.fruitStats)||normalizeFruitStats(local.fruitStats)||normalizeFruitStats(remote.fruitStats)):null;
 const towerStats=local.mode==='tower'?(normalizeTowerStats(newer.towerStats)||normalizeTowerStats(local.towerStats)||normalizeTowerStats(remote.towerStats)):null;
 const oddStats=local.mode==='odd'?(normalizeOddStats(newer.oddStats)||normalizeOddStats(local.oddStats)||normalizeOddStats(remote.oddStats)):null;
 const bachStats=local.mode==='bachillerato'?(normalizeBachStats(newer.bachStats)||normalizeBachStats(local.bachStats)||normalizeBachStats(remote.bachStats)):null;
 const bingoStats=local.mode==='bingo'?(normalizeBingoStats(newer.bingoStats)||normalizeBingoStats(local.bingoStats)||normalizeBingoStats(remote.bingoStats)):null;
 const ludoStats=local.mode==='ludo'?(normalizeLudoStats(newer.ludoStats)||normalizeLudoStats(local.ludoStats)||normalizeLudoStats(remote.ludoStats)):null;
 const triviaStats=local.mode==='trivia'?(normalizeTriviaStats(newer.triviaStats)||normalizeTriviaStats(local.triviaStats)||normalizeTriviaStats(remote.triviaStats)):null;
 const partyStats=local.mode==='party'?(normalizePartyStats(newer.partyStats)||normalizePartyStats(local.partyStats)||normalizePartyStats(remote.partyStats)):null;
 const balanceStats=local.mode==='balance'?(normalizeBalanceStats(newer.balanceStats)||normalizeBalanceStats(local.balanceStats)||normalizeBalanceStats(remote.balanceStats)):null;
 const stroopStats=local.mode==='stroop'?(normalizeStroopStats(newer.stroopStats)||normalizeStroopStats(local.stroopStats)||normalizeStroopStats(remote.stroopStats)):null;
 const spyStats=local.mode==='impostor'?(normalizeSpyStats(newer.spyStats)||normalizeSpyStats(local.spyStats)||normalizeSpyStats(remote.spyStats)):null;
 const golfStats=local.mode==='golf'?(normalizeGolfStats(newer.golfStats)||normalizeGolfStats(local.golfStats)||normalizeGolfStats(remote.golfStats)):null;
 const poolStats=local.mode==='pool'?(normalizePoolStats(newer.poolStats)||normalizePoolStats(local.poolStats)||normalizePoolStats(remote.poolStats)):null;
 const dominoStats=local.mode==='domino'?(normalizeDominoStats(newer.dominoStats)||normalizeDominoStats(local.dominoStats)||normalizeDominoStats(remote.dominoStats)):null;
 const bowlingStats=local.mode==='bowling'?(normalizeBowlingStats(newer.bowlingStats)||normalizeBowlingStats(local.bowlingStats)||normalizeBowlingStats(remote.bowlingStats)):null;
 const saltoStats=local.mode==='race'?(normalizeSaltoStats(newer.saltoStats)||normalizeSaltoStats(local.saltoStats)||normalizeSaltoStats(remote.saltoStats)):null;
 const motorStats=local.mode==='motor'?(normalizeMotorStats(newer.motorStats)||normalizeMotorStats(local.motorStats)||normalizeMotorStats(remote.motorStats)):null;
 const footballStats=local.mode==='football'?(normalizeFootballStats(newer.footballStats)||normalizeFootballStats(local.footballStats)||normalizeFootballStats(remote.footballStats)):null;
 const blindStats=local.mode==='blind'?(normalizeBlindStats(newer.blindStats)||normalizeBlindStats(local.blindStats)||normalizeBlindStats(remote.blindStats)):null;
 const galleryStats=local.mode==='galeria'?(normalizeGalleryStats(newer.galleryStats)||normalizeGalleryStats(local.galleryStats)||normalizeGalleryStats(remote.galleryStats)):null;
 const partsStats=local.mode==='partes'?(normalizePartsStats(newer.partsStats)||normalizePartsStats(local.partsStats)||normalizePartsStats(remote.partsStats)):null;
 const snakeRetroStats=local.mode==='snake'?(normalizeRetroStats(newer.snakeRetroStats)||normalizeRetroStats(local.snakeRetroStats)||normalizeRetroStats(remote.snakeRetroStats)):null;
 const formulaStats=local.mode==='formula'?(normalizeFormulaStats(newer.formulaStats)||normalizeFormulaStats(local.formulaStats)||normalizeFormulaStats(remote.formulaStats)):null;
 const hockeyStats=local.mode==='hockey'?(normalizeHockeyStats(newer.hockeyStats)||normalizeHockeyStats(local.hockeyStats)||normalizeHockeyStats(remote.hockeyStats)):null;
 const crossStats=local.mode==='cross'?(normalizeCrossStats(newer.crossStats)||normalizeCrossStats(local.crossStats)||normalizeCrossStats(remote.crossStats)):null;
 const serpentStats=local.mode==='snake-online'?(normalizeSerpentStats(newer.serpentStats)||normalizeSerpentStats(local.serpentStats)||normalizeSerpentStats(remote.serpentStats)):null;
 const voteStats=local.mode==='vote'?(normalizeVoteStats(newer.voteStats)||normalizeVoteStats(local.voteStats)||normalizeVoteStats(remote.voteStats)):null;
 return {...local,...newer,...(triviaStats?{triviaStats,total:triviaStats.records.length,score:triviaStats.score,correct:triviaStats.correct,streak:triviaStats.bestStreak,kind:triviaStats.kind,accuracy:true,completed:triviaStats.completed,win:triviaStats.win,final:triviaStats.ended}:{}),...(partyStats?{partyStats,total:partyStats.records.length,score:partyStats.score,correct:partyStats.correct,streak:partyStats.bestStreak,kind:partyStats.kind,accuracy:true,completed:partyStats.completed,win:partyStats.win,final:partyStats.ended}:{}),...(balanceStats?{balanceStats,total:balanceStats.records.length,score:balanceStats.score,correct:balanceStats.correct,streak:balanceStats.bestStreak,kind:balanceStats.kind,accuracy:true,completed:balanceStats.completed,win:balanceStats.win,final:balanceStats.ended}:{}),...(stroopStats?{stroopStats,total:stroopStats.records.length,score:stroopStats.score,correct:stroopStats.correct,streak:stroopStats.bestStreak,kind:stroopStats.kind,accuracy:true,completed:stroopStats.completed,win:stroopStats.win,final:stroopStats.ended}:{}),...(spyStats?{spyStats,total:spyStats.records.length,score:spyStats.score,correct:spyStats.wins,kind:spyStats.kind,accuracy:false,completed:spyStats.completed,win:spyStats.win,final:spyStats.ended}:{}),...(floorStats?{floorStats}:{}),...(fruitStats?{fruitStats}:{}),...(towerStats?{towerStats}:{}),...(oddStats?{oddStats}:{}),...(voteStats?{voteStats}:{}),...(serpentStats?{serpentStats}:{}),...(crossStats?{crossStats}:{}),...(hockeyStats?{hockeyStats}:{}),...(formulaStats?{formulaStats,total:formulaStats.laps,score:formulaStats.score,accuracy:false,kind:'solo',final:true}:{}),...(snakeRetroStats?{snakeRetroStats,total:snakeRetroStats.eaten,score:snakeRetroStats.score,accuracy:false,kind:'solo',final:true}:{}),...(bachStats?{bachStats,total:bachStats.rounds.length,score:bachStats.points,correct:bachStats.accepted,kind:bachStats.kind,accuracy:false,completed:bachStats.completed,win:bachStats.win,final:bachStats.ended}:{}),...(bingoStats?{bingoStats,total:bingoStats.ended?1:0,score:bingoStats.score,correct:Number(bingoStats.full),kind:bingoStats.kind,accuracy:false,completed:bingoStats.completed,win:bingoStats.win,final:bingoStats.ended}:{}),...(ludoStats?{ludoStats,total:ludoStats.ended?1:0,score:ludoStats.score,correct:Number(ludoStats.win===true),kind:ludoStats.kind,accuracy:false}:{}),...(golfStats?{golfStats,score:golfStats.score,correct:golfStats.sunk,total:golfStats.records.length,completed:golfStats.completed,win:golfStats.win,final:golfStats.ended,accuracy:false}:{}),...(poolStats?{poolStats,total:poolStats.records.length,score:poolStats.score,correct:poolStats.wins,kind:poolStats.kind,accuracy:false,final:poolStats.ended}:{}),...(dominoStats?{dominoStats,total:dominoStats.records.length,score:dominoStats.score,correct:dominoStats.wins,kind:dominoStats.kind,accuracy:false,final:dominoStats.ended}:{}),...(bowlingStats?{bowlingStats,total:bowlingStats.rounds,score:bowlingStats.score,correct:bowlingStats.strikes+bowlingStats.spares,accuracy:false}:{}),...(saltoStats?{saltoStats,total:saltoStats.rounds.length,score:saltoStats.points,correct:saltoStats.qualified,accuracy:false}:{}),...(motorStats?{motorStats,score:motorStats.points,correct:motorStats.races.length,accuracy:false}:{}),...(footballStats?{footballStats,total:1,score:footballStats.points,correct:footballStats.goals,accuracy:false,final:true}:{}),...(blindStats?{blindStats,total:5,score:blindStats.points,correct:blindStats.correct,accuracy:false,final:true}:{}),...(galleryStats?{galleryStats,total:1,score:galleryStats.points,correct:Number(galleryStats.win===true),streak:0,accuracy:false,final:true}:{}),...(partsStats?{partsStats,total:7,score:700,correct:0,streak:0,accuracy:false,kind:'solo',final:true}:{}),id:local.id,completed:!!(local.completed||remote.completed),win:poolStats?poolStats.win:dominoStats?dominoStats.win:bowlingStats?bowlingStats.win:saltoStats?saltoStats.win:ludoStats?ludoStats.win:motorStats?(newer.completed?motorStats.win:null):footballStats?footballStats.win:blindStats?blindStats.win:galleryStats?galleryStats.win:partsStats?null:snakeRetroStats?snakeRetroStats.win:formulaStats?formulaStats.win:newer.completed?newer.win:local.completed?local.win:remote.completed?remote.win:newer.win,personal:!!(local.personal||remote.personal),date:Math.min(score(local.date)||Infinity,score(remote.date)||Infinity)===Infinity?Date.now():Math.min(score(local.date)||Infinity,score(remote.date)||Infinity)};
}
export function mergeCloudRows(local=[],remote=[]){
 const byId=new Map();
 for(const r of [...local.filter(validRow),...remote.filter(validRow)])byId.set(r.id,chooseRow(byId.get(r.id),r));
 return [...byId.values()].sort((a,b)=>score(b.date)-score(a.date));
}
const rowPayload=r=>{
 const row=Object.fromEntries(['id','mode','date','startedAt','kind','score','correct','total','streak','completed','final','revision','win','accuracy','cup','personal','key7'].filter(k=>r[k]!==undefined).map(k=>[k,r[k]]));
 if(r.mode==='bachillerato'&&r.bachStats?.rules===2){row.bachStats=normalizeBachStats(r.bachStats)||{rules:2}}
 if(r.mode==='bingo'&&r.bingoStats?.rules===2){row.bingoStats=normalizeBingoStats(r.bingoStats)||{rules:2}}
 if(r.mode==='ludo'&&r.ludoStats?.rules===2){row.ludoStats=normalizeLudoStats(r.ludoStats)||{rules:2}}
 if(r.mode==='trivia'&&r.triviaStats?.rules===2){row.triviaStats=normalizeTriviaStats(r.triviaStats)||{rules:2}}
 if(r.mode==='party'&&r.partyStats?.rules===2){row.partyStats=normalizePartyStats(r.partyStats)||{rules:2}}
 if(r.mode==='balance'&&r.balanceStats?.rules===2){row.balanceStats=normalizeBalanceStats(r.balanceStats)||{rules:2}}
 if(r.mode==='stroop'&&r.stroopStats?.rules===2){row.stroopStats=normalizeStroopStats(r.stroopStats)||{rules:2}}
 if(r.mode==='impostor'&&r.spyStats?.rules===2){row.spyStats=normalizeSpyStats(r.spyStats)||{rules:2}}
 if(r.mode==='golf'&&r.golfStats?.rules===2){row.golfStats=normalizeGolfStats(r.golfStats)||{rules:2}}
 if(r.mode==='pool'&&r.poolStats?.rules===2){row.poolStats=normalizePoolStats(r.poolStats)||{rules:2}}
 if(r.mode==='domino'&&r.dominoStats?.rules===2){row.dominoStats=normalizeDominoStats(r.dominoStats)||{rules:2}}
 if(r.mode==='bowling'&&r.bowlingStats?.rules===2){row.bowlingStats=normalizeBowlingStats(r.bowlingStats)||{rules:2}}
 if(r.mode==='race'&&r.saltoStats?.rules===2){row.saltoStats=normalizeSaltoStats(r.saltoStats)||{rules:2}}
 if(r.mode==='motor'&&r.motorStats?.rules===2){row.motorStats=normalizeMotorStats(r.motorStats)||{rules:2}}
 if(r.mode==='football'&&r.final&&r.footballStats?.rules===2){row.footballStats=normalizeFootballStats(r.footballStats)||{rules:2,completed:false}}
 if(r.mode==='blind'&&r.final&&r.blindStats?.rules===2){row.blindStats=normalizeBlindStats(r.blindStats)||{rules:2,completed:false}}
 if(r.mode==='galeria'&&r.final&&r.galleryStats?.rules===2){row.galleryStats=normalizeGalleryStats(r.galleryStats)||{rules:2,completed:false}}
 if(r.mode==='partes'&&r.final&&r.partsStats?.rules===2){row.partsStats=normalizePartsStats(r.partsStats)||{rules:2,completed:false}}
 if(r.mode==='snake'&&r.final&&r.snakeRetroStats?.rules===2){row.snakeRetroStats=normalizeRetroStats(r.snakeRetroStats)||{rules:2,participated:false}}
 if(r.mode==='formula'&&r.final){const stats=normalizeFormulaStats(r.formulaStats);if(stats)row.formulaStats=stats}
 if(r.mode==='hockey'&&r.final){const stats=normalizeHockeyStats(r.hockeyStats);if(stats)row.hockeyStats=stats}
 if(r.mode==='cross'&&r.final){const stats=normalizeCrossStats(r.crossStats);if(stats)row.crossStats=stats}
 if(r.mode==='snake-online'&&r.final){const stats=normalizeSerpentStats(r.serpentStats);if(stats)row.serpentStats=stats}
 if(r.mode==='vote'&&r.final){const stats=normalizeVoteStats(r.voteStats);if(stats)row.voteStats=stats}
 if(r.mode==='odd'&&r.completed){const stats=normalizeOddStats(r.oddStats);if(stats)row.oddStats=stats}
 if(r.mode==='tower'&&r.completed){const stats=normalizeTowerStats(r.towerStats);if(stats)row.towerStats=stats}
 if(r.mode==='fruit'&&r.completed){const stats=normalizeFruitStats(r.fruitStats);if(stats)row.fruitStats=stats}
 if(r.mode==='floor'&&r.completed){const stats=normalizeFloorStats(r.floorStats);if(stats)row.floorStats=stats}
 return row;
};
const fp=r=>JSON.stringify(rowPayload(r));
const cleanRows=rows=>rows.filter(validRow).map(rowPayload);

export function createCloudProfile({store=storage,request=roomRequest,onChange=()=>{},online=()=>globalThis.navigator?.onLine!==false,deferMs=1100,onCredentialChange=detail=>{if(typeof globalThis.dispatchEvent==='function'&&typeof globalThis.CustomEvent==='function')globalThis.dispatchEvent(new CustomEvent('gamequiz:profile-changed',{detail}))}}={}){
 let state=store.get(cloudKey,{})||{},profile=profileValue(store.get(profileKey,{}));
 const sent=new Map();
 let active=null,timer=null,queued=false,epoch=0,loaded=false,status=state.nameConflict?'name-conflict':'local',lastError=state.nameConflict?'Ese nombre ya está ocupado. Elige otro; tus puntos están a salvo.':'',profileGeneration=0;
 function save(){store.set(cloudKey,state);store.set(profileKey,profile)}
 function credentialType(credential=state.credential){return typeof credential==='string'&&credential.startsWith('gqs1.')?'session':credential?'recovery':null}
 function accountId(credential){return /^gqs?1\.([a-f0-9-]{36})\.[a-f0-9]{64}$/i.exec(credential||'')?.[1]||null}
 function changed(previous,reason){if(previous!==state.credential){onCredentialChange({reason,accountId:accountId(state.credential),previousAccountId:accountId(previous)})}}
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
    const previous=state.credential;state.credential=data.credential;loaded=true;
    if(generation===profileGeneration)state.pendingProfile=false;
    apply(data,{generation});changed(previous,'create');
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
 function backupAndClear(){
  const backups=store.get('gq-profile-device-backups',[]);
  store.set('gq-profile-device-backups',[...backups,{date:Date.now(),profile,rows:readProgress(store),legacy:store.get('gq3-history',[]),duels:store.get('gq-duel-results',[]),cup:store.get('gq-cup',null),crucigramas:store.get('gq4-cruci-chile',null)}].slice(-3));
  store.remove('gq3-history');store.remove('gq-duel-results');store.remove('gq-cup');store.remove('gq4-cruci-chile');
  store.set(ledgerKey,{version:1,rows:[]});
 }
 function invalidate(){epoch++;clearTimeout(timer);timer=null;queued=false;sent.clear();profileGeneration++}
 function switchAccount(data,credential,reason){
  if(!data?.profile||!Array.isArray(data.rows)||typeof credential!=='string'||!credential)throw Error('No se pudo abrir ese perfil.');
  const previous=state.credential,same=previous===credential||(accountId(previous)&&accountId(previous)===accountId(credential));
  // Only an authenticated, matching account can keep pre-existing local scores.
  invalidate();if(!same)backupAndClear();
  mergeRows(data.rows);profile=profileValue(data.profile);
  state={credential,setup:true,summary:data.summary||null,revision:data.revision,lastSync:Date.now(),pendingProfile:false};loaded=true;data.rows.filter(validRow).forEach(r=>sent.set(r.id,fp(r)));save();changed(previous,reason);setStatus('synced');if(due())schedule();return profile;
 }
 let authGeneration=0;
 async function recover(credential){
  credential=String(credential||'').trim();
  if(!credential)throw Error('Escribe tu clave privada.');
  if(credentialType(credential)==='session')throw Error('Esa es una sesión, no una clave de recuperación.');
  const attempt=++authGeneration;
  if(credential===state.credential){loaded=false;await sync();if(status!=='synced')throw Error(lastError||'No se pudo recuperar.');return profile}
  const data=await request('profile/state',undefined,credential);
  if(attempt!==authGeneration)throw Error('Se inició otro cambio de cuenta.');
  return switchAccount(data,credential,'recover');
 }
 async function login(name,password){
  const attempt=++authGeneration;name=String(name||'').trim();
  if(!name||typeof password!=='string'||!password)throw Error('Completa tu nombre y contraseña.');
  validatePassword(password);
  const challenge=await request('profile/challenge?name='+encodeURIComponent(name),undefined,null);
  if(attempt!==authGeneration)throw Error('Se inició otro cambio de cuenta.');
  const proof=await derivePasswordProof(password,checkPasswordChallenge(challenge));
  password='';
  if(attempt!==authGeneration)throw Error('Se inició otro cambio de cuenta.');
  const data=await request('profile/login',{name,proof},null);
  if(attempt!==authGeneration)throw Error('Se inició otro cambio de cuenta.');
  if(credentialType(data?.credential)!=='session')throw Error('La nube no confirmó tu sesión.');
  return switchAccount(data,data.credential,'login');
 }
 async function security(passwordOptions){
  const previous=state.credential;
  if(!previous)throw Error('Primero guarda y sincroniza tu perfil.');
  const scope=epoch;
  const ensure=()=>{if(scope!==epoch||previous!==state.credential)throw Error('Se cambió el perfil.')};
  let result;
  if(passwordOptions===undefined){
   result=await request('profile/security',undefined,previous);
  }else{
   let {password,currentPassword}=passwordOptions;
   validatePassword(password,{name:profile.name,newPassword:true});
   const clientSalt=makeClientSalt();
   const proof=await derivePasswordProof(password,clientSalt,{name:profile.name,newPassword:true});password='';ensure();
   let currentProof;
   if(credentialType(previous)==='session'){
    const challenge=await request('profile/security',undefined,previous);ensure();
    currentProof=await derivePasswordProof(currentPassword,checkPasswordChallenge(challenge));currentPassword='';ensure();
   }
   result=await request('profile/security',{proof,clientSalt,...(currentProof?{currentProof}:{})},previous);
  }
  ensure();
  if(result?.credential&&credentialType(result.credential)==='session'){
   invalidate();state.credential=result.credential;loaded=false;save();changed(previous,'revoke');setStatus('synced');schedule(100);
  }
  // The replacement credential is internal only.
  return {passwordEnabled:!!result.passwordEnabled,sessionExpiresAt:result.sessionExpiresAt||null,credentialType:result.credentialType||credentialType()};
 }
 async function logout({revoke=false,currentPassword}={}){
  const previous=state.credential,attempt=++authGeneration;
  if(!previous)return;
  if(online()&&status!=='credential-error')await sync();
  if(attempt!==authGeneration||previous!==state.credential)throw Error('Se inició otro cambio de cuenta.');
  if(revoke){
   let currentProof;
   if(credentialType(previous)==='session'){
    const challenge=await request('profile/security',undefined,previous);
    if(attempt!==authGeneration||previous!==state.credential)throw Error('Se inició otro cambio de cuenta.');
    currentProof=await derivePasswordProof(currentPassword,checkPasswordChallenge(challenge));currentPassword='';
    if(attempt!==authGeneration||previous!==state.credential)throw Error('Se inició otro cambio de cuenta.');
   }
   await request('profile/revoke',{...(currentProof?{currentProof}:{})},previous)
  }
  else if(credentialType(previous)==='session'){
   try{await request('profile/logout',{},previous)}catch(e){if(e.status!==401&&e.status!==403)throw e}
  }
  if(attempt!==authGeneration||previous!==state.credential)throw Error('Se inició otro cambio de cuenta.');
  // Revoking password sessions with the recovery credential does not invalidate it.
  if(revoke&&credentialType(previous)==='recovery')return;
  invalidate();backupAndClear();profile=profileValue({});state={dismissed:true};loaded=false;save();changed(previous,revoke?'revoke':'logout');setStatus('local');
 }
 return {
  get profile(){return profile},get accountId(){return accountId(state.credential)},get credentialType(){return credentialType()},get recoveryCredential(){return credentialType()==='recovery'?state.credential||'':''},get credential(){return state.credential||''},get status(){return status},get lastError(){return lastError},get nameConflict(){return !!state.nameConflict},get summary(){return state.summary||null},
  get needsSetup(){return !state.setup&&!state.dismissed},get configured(){return !!state.setup},
  configure(value){setProfile(value);schedule(100);return profile},
  dismiss(){state.dismissed=true;save();notify()},
  roomFields(){return state.credential?{profileCredential:state.credential}:{}},
  recover,login,logout,security,sync,schedule,notify,
  refresh(){loaded=false;return sync()}
 }
}
