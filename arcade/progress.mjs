import {motorStatsOf,motorProgressDetail} from './motor-progress.mjs'
import {footballStatsOf,footballParticipated,footballProgressDetail} from './football-progress.mjs'
import {blindStatsOf,blindProgressDetail} from './blind-progress.mjs'
import {galleryStatsOf,galleryProgressDetail} from './gallery-progress.mjs'
import {partsProgressDetail} from './parts-progress.mjs'
import {retroProgressDetail} from './snake-retro-progress.mjs'
import {formulaProgressDetail} from './formula-progress.mjs'
import {hockeyProgressDetail} from './hockey-progress.mjs'
import {normalizeCrossStats,crossProgressDetail} from './cross-progress.mjs'
import {normalizeSerpentStats,serpentProgressDetail} from './serpent-progress.mjs'
import {normalizeVoteStats,voteProgressDetail} from './vote-progress.mjs'
import {normalizeOddStats,oddProgressDetail} from './odd-progress.mjs'
import {isRush} from './rush-meta.mjs'
import {bombTheme,bombForfeit,crownTheme,crownForfeit,floorForfeit,floorTheme} from './rush-arena.mjs'
import {normalizeFloorStats,floorProgressDetail} from './floor-progress.mjs';
import {normalizeFruitStats,fruitProgressDetail} from './fruit-progress.mjs';
import {fruitCoverage,towerWidthPercent,towerPrecision} from './rush-skill.mjs';
import {normalizeTowerStats,towerProgressDetail} from './tower-progress.mjs';
import {storage,esc} from './ui.mjs';
import {MODES} from './catalog.mjs';

const ledgerKey='gq95-progress-v1';
const quizModes=new Set(['trivia','party','numbers','memory','words','sequence','stroop','balance','reaction']);
const names=Object.fromEntries(MODES.map(m=>[m.id,m.name]));
const n=x=>Number.isFinite(+x)?Math.max(0,Math.floor(+x)):0;
const valid=x=>x&&typeof x.id==='string'&&typeof x.mode==='string';
const pretty=x=>n(x).toLocaleString('es-CL');
export const progressMode=r=>r.cup?'Copa Relámpago':r.mode==='duel'?'Duelo en mesa':names[r.mode]||r.mode;
const normalizeName=s=>String(s||'').trim().toLocaleLowerCase('es-CL').normalize('NFD').replace(/[\u0300-\u036f]/g,'');

function duelRow(row,profile={}){
 if(!Array.isArray(row?.names)||!Array.isArray(row.scores)||row.names.length!==2||row.scores.length!==2||!Number.isFinite(+row.date))return null;
 const own=row.names.findIndex(v=>normalizeName(v)===normalizeName(profile.name)),known=own>=0,top=Math.max(...row.scores.map(n));
 return {id:row.id||'duel:'+row.date+':'+JSON.stringify([row.names,row.scores]),mode:'duel',date:n(row.date),kind:'shared',completed:true,
  score:known?n(row.scores[own]):0,correct:0,total:n(row.rounds)||row.scores.reduce((s,v)=>s+n(v),0),streak:0,win:known?row.scores[0]===row.scores[1]?null:n(row.scores[own])===top:null,
  detail:row.names.join(' vs ')+' · '+row.scores.join('–'),accuracy:false};
}
function loadLedger(store=storage){
 const saved=store.get(ledgerKey,null);
 if(saved&&saved.version===1&&Array.isArray(saved.rows))return {version:1,rows:saved.rows.filter(valid)};
 const old=store.get('gq3-history',[]),legacy=Array.isArray(old)?old.filter(h=>h&&typeof h.mode==='string'):[];
 const rows=legacy.map((h,i)=>({...h,id:'legacy:'+n(h.date)+':'+h.mode+':'+i,date:n(h.date),score:n(h.score),total:n(h.total),correct:n(h.correct),streak:n(h.streak),kind:'legacy',completed:true,win:null,accuracy:quizModes.has(h.mode)}));
 const db={version:1,rows};store.set(ledgerKey,db);return db;
}
/** Read the durable ledger and import older same-device table duels without guessing the owner/winner. */
export function readProgress(store=storage){
 const db=loadLedger(store),old=store.get('gq-duel-results',[]),profile=store.get('gq3-profile',{}),ids=new Set(db.rows.map(r=>r.id));let changed=false;
 for(const h of Array.isArray(old)?old:[]){const row=duelRow(h,profile);if(row&&!ids.has(row.id)){db.rows.push(row);ids.add(row.id);changed=true;}}
 if(changed)store.set(ledgerKey,db);
 return db.rows.sort((a,b)=>b.date-a.date);
}
export function upsertProgress(row,store=storage){
 if(!valid(row))return {row:null,firstCompletion:false};
 const records=readProgress(store);let i=records.findIndex(r=>r.id===row.id);
 // An already saved legacy result can be recognized when reopening that exact result
 // (old client saved it after its final start time and before the current timestamp).
 if(i<0&&row.completed&&row.startedAt){i=records.findIndex(r=>r.id.startsWith('legacy:')&&r.mode===row.mode&&r.key7===row.key7&&r.score===row.score&&r.total===row.total&&r.date>=row.startedAt&&r.date<=row.startedAt+180000);}
 const prior=i<0?null:records[i];
 if(prior&&!row.completed&&prior.completed&&row.total<=prior.total)return {row:prior,firstCompletion:false};
 const firstCompletion=row.completed&&!prior?.completed;
 if(prior){
  row.date=prior.date||row.date;
  row.personal=prior.personal||false;
  if(prior.completed&&!row.completed){row.completed=true;row.win=prior.win;}
  // If an online reconnect provides a stale snapshot, do not regress confirmed stats.
  if(row.total<prior.total||(Number.isFinite(row.revision)&&Number.isFinite(prior.revision)&&row.revision<prior.revision))return {row:prior,firstCompletion:false};
  if(prior.final&&!row.final&&row.total===prior.total)return {row:prior,firstCompletion:false};
 }
 if(firstCompletion){const same=records.filter(r=>r.id!==row.id&&r.completed&&r.key7===row.key7&&!r.cup);row.personal=!!same.length&&same.every(r=>r.score<row.score);}
 if(prior&&JSON.stringify(prior)===JSON.stringify(row))return {row:prior,firstCompletion:false};
 if(i<0)records.push(row);else records[i]=row;
 store.set(ledgerKey,{version:1,rows:records});
 return {row,firstCompletion};
}

function roomIdentity(s){const oneRound=['football','pool','domino','bowling','ludo','bingo'].includes(s.settings.mode);return String(s.matchId||[s.code,s.settings.mode,oneRound?s.startedAt:s.history?.[0]?.id||s.question?.id||s.startedAt].join(':'))+':'+s.me;}
export function roomProgress(state,now=Date.now()){
 if(state?.settings?.mode==='galeria'&&(!state.gallery?.submitted||!state.gallery?.rank?.some(x=>x.count)))return null;
 if(!state?.settings||state.settings.practice||state.settings.mode==='karaoke'||state.phase==='lobby')return null;
 const mode=state.settings.mode,p=state.players?.find(x=>x.id===state.me);if(!p)return null;const motorStats=mode==='motor'&&state.settings.motorRules===2?motorStatsOf(state):null;if(mode==='motor'&&state.settings.motorRules===2&&!motorStats)return null;const footballStats=mode==='football'&&state.football?.rules===2?footballStatsOf(state):null;const blindStats=mode==='blind'&&state.blind?.rules===2?blindStatsOf(state):null;const galleryStats=mode==='galeria'&&state.gallery?.rules===2?galleryStatsOf(state):null;if(mode==='galeria'&&state.gallery?.rules===2&&!galleryStats)return null;
 const history=Array.isArray(state.history)?state.history:[];
 let completed=state.phase==='results'||state.phase==='reveal'&&history.length>=state.total&&state.settings.mode!=='bachillerato',total=history.length,detail='',win=null,acted=total>0;
 const kind=state.settings.pass||state.code==='COMPARTIDO'?'shared':state.code==='SOLO'?'solo':'online';
 let correct=n(p.correct),score=n(p.score),streak=n(p.bestStreak),floorStats=null,fruitStats=null,towerStats=null,oddStats=null,voteStats=null,serpentStats=null,crossStats=null;
 if(isRush(mode)){
  const g=state.rush;if(!g||!g.finished||state.phase!=='results')return null;
  total=1;acted=completed=true;score=n(p.score);detail='Partida exprés · '+score+' puntos';
  if(mode==='bomb'){
   const forfeit=bombForfeit(g);if(forfeit&&(!Number.isFinite(g.finishedAt)||g.finishedAt-g.startAt<1000))return null;
   const seat=g.players?.find(x=>x.id===state.me),finish=g.finishedAt??(g.event?.kind==='finish'?g.event.at:g.endAt);
   if(seat&&Number.isFinite(finish))detail=bombTheme(g.arenaTheme).name+' · '+n(seat.passes)+' pases · '+n(Math.round(((seat.eliminatedAt??finish)-g.startAt)/1000))+' s · '+n(seat.padsUsed)+' turbo'+(forfeit?' · abandono':'');
  }
  if(mode==='crown'){
   const forfeited=crownForfeit(g);if(forfeited&&(!Number.isFinite(g.finishedAt)||g.finishedAt-g.startAt<1000))return null;
   const seat=g.players?.find(x=>x.id===state.me);if(seat)detail=crownTheme(g.arenaTheme).name+' · '+(Math.floor(n(seat.carryMs)/100)/10).toFixed(1)+' s con corona · '+n(seat.steals)+(n(seat.steals)===1?' robo':' robos')+' · reinado '+(n(seat.longestHoldMs)/1000).toFixed(1)+' s'+(forfeited?' · abandono':'');
  }
  if(mode==='floor'){
   const forfeit=floorForfeit(g);if(forfeit&&(!Number.isFinite(g.finishedAt)||g.finishedAt-g.startAt<1000))return null;
   const seat=g.players?.find(x=>x.id===state.me),finish=g.finishedAt??g.endAt;
   if(seat&&Number.isFinite(finish)){
     floorStats=normalizeFloorStats({map:g.arenaTheme??'glacier',survivalMs:Math.max(0,(seat.eliminatedAt??finish)-g.startAt),tiles:n(seat.touched),jumps:n(seat.jumps),landings:n(seat.safeLandings),forfeit});
     detail=floorProgressDetail(floorStats);
   }
  }
  if(mode==='cross'&&g.crossRules===3){
   const seat=g.players.find(x=>x.id===state.me);if(!seat||!seat.moveSeq&&!seat.best)return null;
   completed=!g.forfeit;acted=!!seat.moveSeq;crossStats=normalizeCrossStats({rules:3,route:g.route,pace:g.pace,best:seat.best,misses:seat.misses,safe:seat.safeLandings,road:seat.roadLandings,river:seat.riverLandings,near:seat.nearMisses,checkpoint:seat.checkpoint,clean:seat.bestClean,finishMs:seat.finishAt==null?null:Math.max(0,seat.finishAt-g.startAt),forfeit:g.forfeit});detail=crossProgressDetail(crossStats)||detail;
   if(kind==='solo'&&state.settings.target!=null&&!g.forfeit)win=score===+state.settings.target?null:score>+state.settings.target;
  }
  if(mode==='snake-online'&&g.serpentRules===2){
   const i=g.players.findIndex(x=>x.id===state.me),m=g.match,forfeit=g.endReason==='abandono';
   if(i<0||forfeit&&m.steps===0)return null;
   completed=!forfeit;acted=m.steps>0;serpentStats=normalizeSerpentStats({rules:2,theme:m.theme,speed:m.speed,food:m.food[i],gold:m.gold[i],lives:m.lives[i],length:m.longest[i],steps:m.stepsAlive[i],walls:m.landedObstacles,forfeit});
   detail=serpentProgressDetail(serpentStats)||detail;
  }
  if(mode==='vote'&&g.voteRules===3){
   const totalRounds=g.my?.total||0;if(g.forfeit&&!totalRounds)return null;
   total=totalRounds;correct=n(g.my?.voted);completed=!g.forfeit&&correct>0;acted=total>0;
   voteStats=normalizeVoteStats({rules:3,pack:g.votePack,rounds:total,voted:correct,forfeit:g.forfeit});
   detail=voteProgressDetail(voteStats)||detail;
  }
  if(mode==='odd'&&g.oddRules===3){
   const seat=g.players.find(x=>x.id===state.me),metrics=g.my?.stats;if(seat&&metrics){oddStats=normalizeOddStats({rules:3,correct:seat.correct,wrong:seat.wrong,streak:seat.bestStreak,clean:metrics.cleanBoards,bonus:metrics.bonusCorrect,themes:metrics.themes,fastestMs:metrics.fastestMs});detail=oddProgressDetail(oddStats)||detail;correct=n(seat.correct);total=Math.max(1,correct+n(seat.wrong));if(kind==='solo'&&state.settings.target!=null)win=score===+state.settings.target?null:score>+state.settings.target;}
  }
  if(mode==='tower'&&g.lane){
   const l=g.lane,rules=g.towerRules===2?2:1;
   towerStats=normalizeTowerStats({rules,floors:Math.max(0,n(l.floor)-1),perfect:n(l.perfect),streak:n(l.bestCombo),width:towerWidthPercent(l),failed:!!l.done,precision:towerPrecision(l),style:g.towerStyle});
   if(towerStats)detail=towerProgressDetail(towerStats);
  }
  if(mode==='fruit'&&g.lane){
   const coverage=fruitCoverage(g,g.lane),rules=g.fruitRules===2?2:1;
   fruitStats=normalizeFruitStats({rules,total:coverage.total,cut:coverage.cut,bombs:n(g.lane.bombs),combo:n(g.lane.bestCombo),types:n(g.lane.types?.length),stars:n(g.lane.stars),burst:n(g.lane.bestSwipe)});
   if(fruitStats)detail=fruitProgressDetail(fruitStats);
  }
  if(mode!=='vote'&&!(mode==='cross'&&g.crossRules===3&&kind==='solo'&&state.settings.target!=null)&&g.ranking?.length>1&&g.winners?.length)win=g.winners.includes(state.me)?(g.winners.length===1?true:null):false;
 }else if(mode==='blind'){
  const g=state.blind,r=g?.board?.find(x=>x.id===state.me);if(!r)return null;
  total=g.rows.length;correct=r.correct;score=r.score;completed=g.rules===2?state.phase==='results':g.done||state.phase==='results';acted=g.rules===2?(g.metrics?.attempts||0)>0:total>0||completed;if(g.rules===2&&(!acted||state.phase==='results'&&!blindStats))return null;
  detail=blindStats?blindProgressDetail(blindStats):correct+'/5 desafíos';if(blindStats)win=blindStats.win;else if(completed&&state.players.length>1){win=r.rank===1&&!r.timedOut;if(g.variant==='rounds'&&g.board.filter(x=>x.rank===1).length>1)win=null;}else if(completed&&kind==='solo')win=state.settings.target!=null?score===+state.settings.target?null:score>+state.settings.target:correct===5;
 }else if(mode==='football'){
  const g=state.football;if(!g?.stats||!g.stats.played)return null;
  completed=g.phase==='finished';total=completed?1:0;acted=g.rules===2?footballParticipated(g.stats):g.playMs>=1000||completed;if(g.rules===2&&(!acted||completed&&!footballStats))return null;
  const st=g.stats;score=st.goals*200+st.assists*100+(completed?(g.winner===null?100:g.winner===st.team?300:0):0);correct=st.goals;
  detail=footballStats?footballProgressDetail(footballStats):g.score.join('–')+' · '+st.goals+' goles · '+st.assists+' asistencias';
  if(completed)win=g.winner===null?null:g.winner===st.team;
 }else if(mode==='domino'){
  const g=state.domino,seat=g?.seats?.find(x=>x.id===state.me);if(!seat)return null;
  acted=g.turns>0||completed;total=completed?1:0;detail=(seat.played||0)+' fichas puestas · doble '+g.max;
  if(completed)win=g.winner===null?null:g.winner===state.me;
 }else if(mode==='pool'){
  const g=state.pool,seat=g?.ids?.indexOf(state.me);if(!g||seat<0)return null;
  acted=g.shots>0;total=completed?1:0;detail=g.points?.[seat]+' bolas embocadas';
  if(completed&&g.winner>=0)win=g.winner===seat;
 }else if(mode==='bowling'){
  const lane=state.bowling?.lane;if(!lane)return null;
  completed=lane.done;total=Math.min(lane.total,(lane.done?lane.total:lane.index));acted=lane.frames?.some(f=>f.length>0)||false;
  detail=total+'/'+lane.total+' cuadros';
  if(state.phase==='results'&&completed&&state.players.length>1){const max=Math.max(...state.players.map(x=>n(x.score)));win=score===max&&state.players.filter(x=>n(x.score)===max).length>1?null:score===max;}
 }else if(mode==='duel-online'){
  acted=total>0;completed=state.phase==='results'&&state.duel?.outcome?.reason!=='left';
  if(completed&&state.duel?.winner)win=state.duel.winner===state.me;
 }else if(mode==='motor'&&motorStats){
  score=motorStats.points;correct=motorStats.races.length;detail=motorProgressDetail(motorStats);win=completed?motorStats.win:null;acted=true;
 }else if(mode==='race'&&state.race){
  const eliminated=state.race.eliminated?.[state.me],champion=state.race.champion;
  if(eliminated!==undefined){completed=true;total=Math.min(total,eliminated+1);win=false;detail='Eliminado en pista '+(eliminated+1)}
  else if(completed){win=champion===state.me;detail=win?'Campeón':'Finalizado'}
  acted=total>0||completed;
 }else if(mode==='ludo'){
  acted=state.ludo?.rolls>0;total=completed?1:0;detail=n(state.ludo?.seats?.find(x=>x.id===state.me)?.captures)+' capturas';
  if(completed&&state.ludo?.winner&&kind!=='shared')win=state.ludo.winner===state.me;
 }else if(mode==='galeria'&&galleryStats){
  acted=completed=true;total=1;score=galleryStats.points;correct=Number(galleryStats.win===true);streak=0;win=galleryStats.win;detail=galleryProgressDetail(galleryStats);
 }else if(mode==='bingo'){
  acted=!!state.bingo?.called?.length;total=completed?1:0;detail=n(state.bingo?.marks?.length)+' números marcados';
  if(completed&&state.bingo?.winner)win=state.bingo.winner===state.me;
 }else{
  if(completed&&state.players.length>1&&kind!=='shared'){
   const best=Math.max(...state.players.map(x=>n(x.score)));
   win=score!==best?false:state.players.filter(x=>n(x.score)===best).length===1?true:null;
  }else if(completed&&state.settings.target!=null)win=score===+state.settings.target?null:score>+state.settings.target;
  else if(completed&&kind==='solo'&&state.total>0&&correct===state.total)win=true;
 }
 if(!acted&&!completed&&!state.myAnswer)return null;
 const key7=[mode,state.total,state.settings.difficulty,state.settings.category,state.settings.time,state.settings.variant,mode==='motor'?(state.settings.motorRules===2?'v2-'+p.vehicle+'-'+state.settings.motorWeather+'-'+state.settings.motorStart+'-'+state.settings.motorDifficulty:'v9-'+p.vehicle):mode==='blind'?state.blind?.variant:mode==='domino'?'doble-'+state.domino?.max:mode==='fruit'&&state.rush?.fruitRules===2?'cosecha-v2':mode==='tower'&&state.rush?.towerRules===2?'torre-v2':mode==='odd'&&state.rush?.oddRules===3?'observacion-v3':mode==='vote'&&state.rush?.voteRules===3?'voto-v3-'+state.rush.votePack:''].join('|');
 return {id:roomIdentity(state),key7,date:now,startedAt:n(state.startedAt),mode,cup:!!state.settings.day,kind,score,correct,total,streak,completed,final:state.phase==='results',revision:isRush(mode)?state.rush?.seq:mode==='domino'?state.domino?.seq:mode==='blind'?state.blind?.seq:mode==='football'?(state.football?.rules===2?(state.football?.seq||0)+(completed?1000000:0):(state.football?.stats?.goals||0)+(state.football?.stats?.assists||0)+(completed?10000:0)):state.version,win,detail,...(floorStats?{floorStats}:{}),...(fruitStats?{fruitStats}:{}),...(towerStats?{towerStats}:{}),...(oddStats?{oddStats}:{}),...(voteStats?{voteStats}:{}),...(serpentStats?{serpentStats}:{}),...(crossStats?{crossStats}:{}),...(galleryStats?{galleryStats}:{}),...(blindStats?{blindStats}:{}),...(footballStats?{footballStats}:{}),...(motorStats?{motorStats}:{}),accuracy:quizModes.has(mode)};
}
export function recordRoomProgress(state,store=storage,now=Date.now()){return upsertProgress(roomProgress(state,now),store);}
export function recordTableDuel(row,store=storage){return upsertProgress(duelRow(row,store.get('gq3-profile',{})),store);}
export function summarizeProgress(rows=readProgress()){
 const sum={played:rows.length,completed:0,rounds:0,wins:0,score:0,streak:0,correct:0,quizTotal:0,games:0};
 const games=new Set();
 for(const r of rows){sum.completed+=Number(!!r.completed);sum.rounds+=n(r.total);sum.wins+=Number(r.win===true);sum.score+=n(r.score);sum.streak=Math.max(sum.streak,n(r.streak));games.add(r.mode);
  if(r.accuracy){sum.correct+=Math.min(n(r.correct),n(r.total));sum.quizTotal+=n(r.total);}
 }
 sum.games=games.size;return sum;
}
export function progressStatsHTML(rows=readProgress(),compact=false){
 const s=summarizeProgress(rows),metrics=[[s.played,'Partidas / niveles'],[s.completed,'Terminadas'],[s.wins,'Victorias'],[s.rounds,'Rondas jugadas'],[s.score,'Puntos acumulados'],[s.games,'Juegos distintos']];
 if(compact){metrics.splice(1,1);metrics.splice(4,1);}else metrics.push([s.quizTotal?Math.round(s.correct/s.quizTotal*100)+'%':'—','Aciertos en quiz'],[s.streak,'Mejor racha']);
 return '<div class="stats-grid">'+metrics.map(([v,t])=>'<div class="stat"><b>'+esc(typeof v==='number'?pretty(v):v)+'</b><small>'+esc(t)+'</small></div>').join('')+'</div>';
}
export function progressListHTML(rows=readProgress()){
 if(!rows.length)return '<div class="empty-state"><div class="empty-icon">✦</div><p>Tu progreso aparecerá desde la primera ronda jugada.</p><button class="btn btn-primary" data-nav="games">Explorar juegos</button></div>';
 return rows.slice(0,50).map(h=>`<div class="progress-entry"><div><b>${esc(progressMode(h))}</b><small>${esc(new Date(h.date).toLocaleString('es-CL'))} · ${esc(h.kind==='online'?'En línea':h.kind==='shared'?'Compartido':h.kind==='solo'?'Individual':'Guardado anteriormente')}</small></div><span>${esc(h.win===true?'🏆 Victoria':h.completed?'Completada':(h.mode==='vote'&&h.voteStats?.forfeit||h.mode==='snake-online'&&h.serpentStats?.forfeit||h.mode==='cross'&&h.crossStats?.forfeit)?'Interrumpida':h.mode==='vote'&&h.final?'Sin participación':'En progreso')}${(h.mode==='floor'&&floorProgressDetail(h.floorStats)||h.mode==='fruit'&&fruitProgressDetail(h.fruitStats)||h.mode==='tower'&&towerProgressDetail(h.towerStats)||h.mode==='odd'&&oddProgressDetail(h.oddStats)||h.mode==='vote'&&voteProgressDetail(h.voteStats)||h.mode==='snake-online'&&serpentProgressDetail(h.serpentStats)||h.mode==='cross'&&crossProgressDetail(h.crossStats)||h.mode==='hockey'&&hockeyProgressDetail(h.hockeyStats)||h.mode==='formula'&&formulaProgressDetail(h.formulaStats)||h.mode==='snake'&&retroProgressDetail(h.snakeRetroStats)||h.mode==='partes'&&partsProgressDetail(h.partsStats)||h.mode==='galeria'&&galleryProgressDetail(h.galleryStats)||h.mode==='blind'&&blindProgressDetail(h.blindStats)||h.mode==='motor'&&motorProgressDetail(h.motorStats)||h.mode==='football'&&footballProgressDetail(h.footballStats)||h.detail)?' · '+esc(h.mode==='floor'&&floorProgressDetail(h.floorStats)||h.mode==='fruit'&&fruitProgressDetail(h.fruitStats)||h.mode==='tower'&&towerProgressDetail(h.towerStats)||h.mode==='odd'&&oddProgressDetail(h.oddStats)||h.mode==='vote'&&voteProgressDetail(h.voteStats)||h.mode==='snake-online'&&serpentProgressDetail(h.serpentStats)||h.mode==='cross'&&crossProgressDetail(h.crossStats)||h.mode==='hockey'&&hockeyProgressDetail(h.hockeyStats)||h.mode==='formula'&&formulaProgressDetail(h.formulaStats)||h.mode==='snake'&&retroProgressDetail(h.snakeRetroStats)||h.mode==='partes'&&partsProgressDetail(h.partsStats)||h.mode==='galeria'&&galleryProgressDetail(h.galleryStats)||h.mode==='blind'&&blindProgressDetail(h.blindStats)||h.mode==='motor'&&motorProgressDetail(h.motorStats)||h.mode==='football'&&footballProgressDetail(h.footballStats)||h.detail):h.accuracy?' · '+pretty(h.correct)+'/'+pretty(h.total)+' aciertos':''} · <b>${pretty(h.score)} pts</b></span></div>`).join('');
}
