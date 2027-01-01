import {orchardDetail} from './snake-orchard-core.mjs'
import {oracleDetail} from './oracle-chance-core.mjs'
import {centralDetail} from './central-routes-core.mjs'
import {trainDetail} from './train-case-core.mjs'
import {nightDetail} from './night-delivery-progress.mjs'
import {meadowDetail} from './meadow-magic-progress.mjs'
import {pizzaFestivalDetail} from './pizza-festival-progress.mjs'
import {penaltyCupDetail} from './penalty-cup-progress.mjs'
import {francoDetail} from './franco-progress.mjs'
import {triviaStatsOf,triviaProgressDetail} from './trivia-progress.mjs';
import {partyStatsOf,partyProgressDetail} from './party-progress.mjs';
import {balanceStatsOf,balanceProgressDetail} from './balance-progress.mjs';
import {stroopStatsOf,stroopProgressDetail} from './stroop-progress.mjs';
import {spyStatsOf,spyProgressDetail} from './impostor-progress.mjs';
import {golfStatsOf,golfProgressDetail} from './golf-progress.mjs'
import {poolStatsOf,poolProgressDetail} from './pool-progress.mjs'
import {dominoStatsOf,dominoProgressDetail} from './domino-progress.mjs'
import {bowlingStatsOf,bowlingProgressDetail} from './bowling-progress.mjs'
import {saltoStatsOf,saltoProgressDetail} from './salto-progress.mjs'
import {bachStatsOf,bachProgressDetail} from './bach-progress.mjs'
import {bingoStatsOf,bingoProgressDetail} from './bingo-progress.mjs'
import {cruciProgressDetail} from './cruci-progress.mjs'
import {ludoStatsOf,ludoProgressDetail} from './ludo-progress.mjs'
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
export const progressMode=r=>r.cup?'Copa Relámpago':r.mode==='duel'?'Duelo en mesa':r.mode==='zumba'?'Zumba con Franco':r.mode==='penales'?'Penales de barrio':r.mode==='pizza'?'Pizzería festival':r.mode==='snake-mini'?'Serpiente mini':r.mode==='luck'?'Oráculo':r.mode==='central'?'Central de rescate':r.mode==='casefile'?'El último tren':r.mode==='aurora'?'Aurora Austral':r.mode==='road'?'Turno de noche':r.mode==='meadow'?'Jardín de margaritas':names[r.mode]||r.mode;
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
 if(prior&&((row.mode==='aurora'&&row.id.startsWith('aurora:daily-'))||(row.mode==='casefile'&&row.id.startsWith('train:daily-'))||(row.mode==='central'&&row.id.startsWith('central:daily-'))||(row.mode==='luck'&&row.id.startsWith('oracle:daily-'))||(row.mode==='snake-mini'&&row.id.startsWith('orchard:daily-')))&&row.score<prior.score)return {row:prior,firstCompletion:false};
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
 const mode=state.settings.mode,p=state.players?.find(x=>x.id===state.me);if(!p)return null;const triviaStats=mode==='trivia'&&state.settings.triviaRules===2?triviaStatsOf(state):null;if(mode==='trivia'&&state.settings.triviaRules===2&&!triviaStats)return null;const partyStats=mode==='party'&&state.settings.partyRules===2?partyStatsOf(state):null;if(mode==='party'&&state.settings.partyRules===2&&!partyStats)return null;const balanceStats=mode==='balance'&&state.settings.balanceRules===2?balanceStatsOf(state):null;if(mode==='balance'&&state.settings.balanceRules===2&&!balanceStats)return null;const stroopStats=mode==='stroop'&&state.settings.stroopRules===2?stroopStatsOf(state):null;if(mode==='stroop'&&state.settings.stroopRules===2&&!stroopStats)return null;const spyStats=mode==='impostor'&&state.settings.spyRules===2?spyStatsOf(state):null;if(mode==='impostor'&&state.settings.spyRules===2&&!spyStats)return null;const golfStats=mode==='golf'&&state.settings.golfRules===2?golfStatsOf(state):null;if(mode==='golf'&&state.settings.golfRules===2&&!golfStats)return null;const poolStats=mode==='pool'&&state.pool?.rules===2?poolStatsOf(state):null;if(mode==='pool'&&state.pool?.rules===2&&!poolStats)return null;const dominoStats=mode==='domino'&&state.domino?.rules===2?dominoStatsOf(state):null;if(mode==='domino'&&state.domino?.rules===2&&!dominoStats)return null;const bowlingStats=mode==='bowling'&&state.bowling?.rules===2?bowlingStatsOf(state):null;if(mode==='bowling'&&state.bowling?.rules===2&&!bowlingStats)return null;const saltoStats=mode==='race'&&state.race?.rules===2?saltoStatsOf(state):null;if(mode==='race'&&state.race?.rules===2&&!saltoStats)return null;const bachStats=mode==='bachillerato'&&state.settings.bachRules===2?bachStatsOf(state):null;if(mode==='bachillerato'&&state.settings.bachRules===2&&!bachStats)return null;const bingoStats=mode==='bingo'&&state.bingo?.rules===2?bingoStatsOf(state):null;if(mode==='bingo'&&state.bingo?.rules===2&&!bingoStats)return null;const ludoStats=mode==='ludo'&&state.ludo?.rules===2?ludoStatsOf(state):null;if(mode==='ludo'&&state.ludo?.rules===2&&!ludoStats)return null;const motorStats=mode==='motor'&&state.settings.motorRules===2?motorStatsOf(state):null;if(mode==='motor'&&state.settings.motorRules===2&&!motorStats)return null;const footballStats=mode==='football'&&state.football?.rules===2?footballStatsOf(state):null;const blindStats=mode==='blind'&&state.blind?.rules===2?blindStatsOf(state):null;const galleryStats=mode==='galeria'&&state.gallery?.rules===2?galleryStatsOf(state):null;if(mode==='galeria'&&state.gallery?.rules===2&&!galleryStats)return null;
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
 }else if(mode==='domino'&&dominoStats){
  score=dominoStats.score;correct=dominoStats.wins;total=dominoStats.records.length;completed=dominoStats.completed;win=dominoStats.win;detail=dominoProgressDetail(dominoStats);acted=true;
 }else if(mode==='domino'){
  const g=state.domino,seat=g?.seats?.find(x=>x.id===state.me);if(!seat)return null;
  acted=g.turns>0||completed;total=completed?1:0;detail=(seat.played||0)+' fichas puestas · doble '+g.max;
  if(completed)win=g.winner===null?null:g.winner===state.me;
 }else if(mode==='trivia'&&triviaStats){score=triviaStats.score;correct=triviaStats.correct;total=triviaStats.records.length;completed=triviaStats.completed;win=triviaStats.win;detail=triviaProgressDetail(triviaStats);acted=true;
 }else if(mode==='party'&&partyStats){score=partyStats.score;correct=partyStats.correct;total=partyStats.records.length;completed=partyStats.completed;win=partyStats.win;detail=partyProgressDetail(partyStats);acted=true;
 }else if(mode==='balance'&&balanceStats){score=balanceStats.score;correct=balanceStats.correct;total=balanceStats.records.length;completed=balanceStats.completed;win=balanceStats.win;detail=balanceProgressDetail(balanceStats);acted=true;
 }else if(mode==='stroop'&&stroopStats){score=stroopStats.score;correct=stroopStats.correct;total=stroopStats.records.length;completed=stroopStats.completed;win=stroopStats.win;detail=stroopProgressDetail(stroopStats);acted=true;
 }else if(mode==='impostor'&&spyStats){
  score=spyStats.score;correct=spyStats.wins;total=spyStats.records.length;completed=spyStats.completed;win=spyStats.win;detail=spyProgressDetail(spyStats);acted=true;
 }else if(mode==='golf'&&golfStats){
  score=golfStats.score;correct=golfStats.sunk;total=golfStats.records.length;completed=golfStats.completed;win=golfStats.win;detail=golfProgressDetail(golfStats);acted=true;
 }else if(mode==='pool'&&poolStats){
  score=poolStats.score;correct=poolStats.wins;total=poolStats.records.length;completed=poolStats.completed;win=poolStats.win;detail=poolProgressDetail(poolStats);acted=true;
 }else if(mode==='pool'){
  const g=state.pool,seat=g?.ids?.indexOf(state.me);if(!g||seat<0)return null;
  acted=g.shots>0;total=completed?1:0;detail=g.points?.[seat]+' bolas embocadas';
  if(completed&&g.winner>=0)win=g.winner===seat;
 }else if(mode==='bowling'&&bowlingStats){
  score=bowlingStats.score;correct=bowlingStats.strikes+bowlingStats.spares;total=bowlingStats.rounds;completed=bowlingStats.completed;win=bowlingStats.win;detail=bowlingProgressDetail(bowlingStats);acted=true;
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
 }else if(mode==='race'&&saltoStats){
  score=saltoStats.points;correct=saltoStats.qualified;total=saltoStats.rounds.length;completed=saltoStats.ended;win=saltoStats.win;detail=saltoProgressDetail(saltoStats);acted=true;
 }else if(mode==='race'&&state.race){
  const eliminated=state.race.eliminated?.[state.me],champion=state.race.champion;
  if(eliminated!==undefined){completed=true;total=Math.min(total,eliminated+1);win=false;detail='Eliminado en pista '+(eliminated+1)}
  else if(completed){win=champion===state.me;detail=win?'Campeón':'Finalizado'}
  acted=total>0||completed;
 }else if(mode==='ludo'&&ludoStats){
  acted=true;completed=ludoStats.completed;total=ludoStats.ended?1:0;score=ludoStats.score;correct=Number(ludoStats.win===true);win=ludoStats.win;streak=0;detail=ludoProgressDetail(ludoStats);
 }else if(mode==='ludo'){
  acted=state.ludo?.rolls>0;total=completed?1:0;detail=n(state.ludo?.seats?.find(x=>x.id===state.me)?.captures)+' capturas';
  if(completed&&state.ludo?.winner&&kind!=='shared')win=state.ludo.winner===state.me;
 }else if(mode==='galeria'&&galleryStats){
  acted=completed=true;total=1;score=galleryStats.points;correct=Number(galleryStats.win===true);streak=0;win=galleryStats.win;detail=galleryProgressDetail(galleryStats);
 }else if(mode==='bachillerato'&&bachStats){
  acted=true;completed=bachStats.completed;total=bachStats.rounds.length;detail=bachProgressDetail(bachStats);win=bachStats.win;score=bachStats.points;correct=bachStats.accepted;streak=0;
 }else if(mode==='bingo'&&bingoStats){
  acted=true;completed=bingoStats.completed;total=bingoStats.ended?1:0;detail=bingoProgressDetail(bingoStats);win=bingoStats.win;score=bingoStats.score;correct=Number(bingoStats.full);streak=0;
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
 const key7=[mode,state.total,state.settings.difficulty,state.settings.category,state.settings.time,state.settings.variant,...(triviaStats?['trivia-v2-'+triviaStats.pack+'-'+triviaStats.difficulty+'-'+triviaStats.clock]:[]),...(partyStats?['party-v2-'+partyStats.pack+'-'+partyStats.difficulty+'-'+partyStats.clock]:[]),...(balanceStats?['balance-v2-'+balanceStats.mode+'-'+balanceStats.difficulty+'-'+balanceStats.clock]:[]),...(stroopStats?['stroop-v2-'+stroopStats.style+'-'+stroopStats.mode+'-'+stroopStats.difficulty+'-'+stroopStats.clock]:[]),mode==='ludo'&&state.ludo?.rules===2?'v2-'+state.ludo.variant+'-'+state.ludo.difficulty+'-'+state.ludo.blockades+'-'+state.ludo.threeSixes:mode==='motor'?(state.settings.motorRules===2?'v2-'+p.vehicle+'-'+state.settings.motorWeather+'-'+state.settings.motorStart+'-'+state.settings.motorDifficulty:'v9-'+p.vehicle):mode==='bowling'&&bowlingStats?'v2-'+bowlingStats.format+'-'+bowlingStats.oil+'-'+bowlingStats.ball+'-'+bowlingStats.bumpers+'-'+kind:mode==='race'&&saltoStats?'v2-'+saltoStats.variant+'-'+saltoStats.difficulty+'-'+kind:mode==='blind'?state.blind?.variant:mode==='bachillerato'&&bachStats?'v2-'+bachStats.seconds+'-'+bachStats.grace+'-'+bachStats.reviewMode+'-'+kind:mode==='bingo'&&state.bingo?.rules===2?'v2-'+state.bingo.settings.bingoFormat+'-'+state.bingo.settings.bingoCards+'-'+state.bingo.settings.bingoPrize+'-'+state.bingo.settings.bingoCaller+'-'+kind:mode==='golf'&&golfStats?'v2-'+golfStats.world+'-'+golfStats.holes+'-'+golfStats.difficulty+'-'+golfStats.clock+'-'+golfStats.guide+'-'+kind:mode==='pool'&&poolStats?'v2-'+poolStats.variant+'-'+poolStats.series+'-'+poolStats.cloth+'-'+poolStats.difficulty+'-'+poolStats.call+'-'+kind:mode==='domino'&&dominoStats?'v2-'+dominoStats.max+'-'+dominoStats.format+'-'+dominoStats.variant+'-'+dominoStats.difficulty+'-'+kind:mode==='domino'?'doble-'+state.domino?.max:mode==='fruit'&&state.rush?.fruitRules===2?'cosecha-v2':mode==='tower'&&state.rush?.towerRules===2?'torre-v2':mode==='odd'&&state.rush?.oddRules===3?'observacion-v3':mode==='vote'&&state.rush?.voteRules===3?'voto-v3-'+state.rush.votePack:''].join('|');
 return {id:roomIdentity(state),key7,date:now,startedAt:n(state.startedAt),mode,cup:!!state.settings.day,kind,score,correct,total,streak,completed,final:state.phase==='results',revision:triviaStats?triviaStats.records.length*1000+(triviaStats.ended?999:0):partyStats?partyStats.records.length*1000+(partyStats.ended?999:0):balanceStats?balanceStats.records.length*1000+(balanceStats.ended?999:0):stroopStats?stroopStats.records.length*1000+(stroopStats.ended?999:0):spyStats?spyStats.records.length*1000+(spyStats.ended?999:0):golfStats?golfStats.records.length*1000+(golfStats.ended?999:0):bowlingStats?bowlingStats.records.length*1000+(bowlingStats.ended?999:0):saltoStats?saltoStats.rounds.length*10000+(saltoStats.ended?9999:0):mode==='bachillerato'&&bachStats?bachStats.rounds.length*100000+(bachStats.ended?99999:0):mode==='bingo'&&state.bingo?.rules===2?state.bingo.seq+(state.bingo.ended&&state.bingo.reason!=='left'?1000000:0):mode==='ludo'&&state.ludo?.rules===2?(state.ludo.seq||0)+(state.ludo.ended&&state.ludo.reason!=='left'?1000000:0):isRush(mode)?state.rush?.seq:mode==='pool'&&poolStats?state.pool?.seq:mode==='domino'?state.domino?.seq:mode==='blind'?state.blind?.seq:mode==='football'?(state.football?.rules===2?(state.football?.seq||0)+(completed?1000000:0):(state.football?.stats?.goals||0)+(state.football?.stats?.assists||0)+(completed?10000:0)):state.version,win,detail,...(floorStats?{floorStats}:{}),...(fruitStats?{fruitStats}:{}),...(towerStats?{towerStats}:{}),...(oddStats?{oddStats}:{}),...(voteStats?{voteStats}:{}),...(serpentStats?{serpentStats}:{}),...(crossStats?{crossStats}:{}),...(galleryStats?{galleryStats}:{}),...(blindStats?{blindStats}:{}),...(footballStats?{footballStats}:{}),...(motorStats?{motorStats}:{}),...(saltoStats?{saltoStats}:{}),...(bowlingStats?{bowlingStats}:{}),...(dominoStats?{dominoStats}:{}),...(poolStats?{poolStats}:{}),...(triviaStats?{triviaStats}:{}),...(partyStats?{partyStats}:{}),...(balanceStats?{balanceStats}:{}),...(stroopStats?{stroopStats}:{}),...(spyStats?{spyStats,accuracy:false}:{}),...(golfStats?{golfStats}:{}),...(ludoStats?{ludoStats}:{}),...(bingoStats?{bingoStats}:{}),...(bachStats?{bachStats}:{}),accuracy:quizModes.has(mode)};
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
 return rows.slice(0,50).map(h=>`<div class="progress-entry"><div><b>${esc(progressMode(h))}</b><small>${esc(new Date(h.date).toLocaleString('es-CL'))} · ${esc(h.kind==='online'?'En línea':h.kind==='shared'?'Compartido':h.kind==='solo'?'Individual':'Guardado anteriormente')}</small></div><span>${esc(h.win===true?'🏆 Victoria':h.completed?'Completada':h.mode==='zumba'&&h.final?'Interrumpida':(h.mode==='vote'&&h.voteStats?.forfeit||h.mode==='snake-online'&&h.serpentStats?.forfeit||h.mode==='cross'&&h.crossStats?.forfeit)?'Interrumpida':h.mode==='vote'&&h.final?'Sin participación':h.mode==='ludo'&&h.ludoStats?.reason==='no-contest'?'Sin resultado':h.mode==='ludo'&&h.ludoStats?.reason==='left'?'Interrumpida':'En progreso')}${(h.mode==='snake-mini'&&orchardDetail(h.snakeOrchardStats)||h.mode==='luck'&&oracleDetail(h.oracleChanceStats)||h.mode==='central'&&centralDetail(h.centralRoutesStats)||h.mode==='casefile'&&trainDetail(h.trainCaseStats)||h.mode==='road'&&nightDetail(h.nightDeliveryStats)||h.mode==='meadow'&&meadowDetail(h.meadowMagicStats)||h.mode==='pizza'&&pizzaFestivalDetail(h.pizzaFestivalStats)||h.mode==='penales'&&penaltyCupDetail(h.penaltyCupStats)||h.mode==='zumba'&&francoDetail(h.francoStats)||h.mode==='floor'&&floorProgressDetail(h.floorStats)||h.mode==='fruit'&&fruitProgressDetail(h.fruitStats)||h.mode==='tower'&&towerProgressDetail(h.towerStats)||h.mode==='odd'&&oddProgressDetail(h.oddStats)||h.mode==='vote'&&voteProgressDetail(h.voteStats)||h.mode==='snake-online'&&serpentProgressDetail(h.serpentStats)||h.mode==='cross'&&crossProgressDetail(h.crossStats)||h.mode==='hockey'&&hockeyProgressDetail(h.hockeyStats)||h.mode==='formula'&&formulaProgressDetail(h.formulaStats)||h.mode==='snake'&&retroProgressDetail(h.snakeRetroStats)||h.mode==='partes'&&partsProgressDetail(h.partsStats)||h.mode==='galeria'&&galleryProgressDetail(h.galleryStats)||h.mode==='blind'&&blindProgressDetail(h.blindStats)||h.mode==='cruci'&&cruciProgressDetail(h.cruciStats)||h.mode==='ludo'&&ludoProgressDetail(h.ludoStats)||h.mode==='motor'&&motorProgressDetail(h.motorStats)||h.mode==='race'&&saltoProgressDetail(h.saltoStats)||h.mode==='bowling'&&bowlingProgressDetail(h.bowlingStats)||h.mode==='football'&&footballProgressDetail(h.footballStats)||h.detail)?' · '+esc(h.mode==='snake-mini'&&orchardDetail(h.snakeOrchardStats)||h.mode==='luck'&&oracleDetail(h.oracleChanceStats)||h.mode==='central'&&centralDetail(h.centralRoutesStats)||h.mode==='casefile'&&trainDetail(h.trainCaseStats)||h.mode==='road'&&nightDetail(h.nightDeliveryStats)||h.mode==='meadow'&&meadowDetail(h.meadowMagicStats)||h.mode==='pizza'&&pizzaFestivalDetail(h.pizzaFestivalStats)||h.mode==='penales'&&penaltyCupDetail(h.penaltyCupStats)||h.mode==='zumba'&&francoDetail(h.francoStats)||h.mode==='floor'&&floorProgressDetail(h.floorStats)||h.mode==='fruit'&&fruitProgressDetail(h.fruitStats)||h.mode==='tower'&&towerProgressDetail(h.towerStats)||h.mode==='odd'&&oddProgressDetail(h.oddStats)||h.mode==='vote'&&voteProgressDetail(h.voteStats)||h.mode==='snake-online'&&serpentProgressDetail(h.serpentStats)||h.mode==='cross'&&crossProgressDetail(h.crossStats)||h.mode==='hockey'&&hockeyProgressDetail(h.hockeyStats)||h.mode==='formula'&&formulaProgressDetail(h.formulaStats)||h.mode==='snake'&&retroProgressDetail(h.snakeRetroStats)||h.mode==='partes'&&partsProgressDetail(h.partsStats)||h.mode==='galeria'&&galleryProgressDetail(h.galleryStats)||h.mode==='blind'&&blindProgressDetail(h.blindStats)||h.mode==='cruci'&&cruciProgressDetail(h.cruciStats)||h.mode==='ludo'&&ludoProgressDetail(h.ludoStats)||h.mode==='motor'&&motorProgressDetail(h.motorStats)||h.mode==='race'&&saltoProgressDetail(h.saltoStats)||h.mode==='bowling'&&bowlingProgressDetail(h.bowlingStats)||h.mode==='football'&&footballProgressDetail(h.footballStats)||h.detail):h.accuracy?' · '+pretty(h.correct)+'/'+pretty(h.total)+' aciertos':''} · <b>${pretty(h.score)} pts</b></span></div>`).join('');
}
