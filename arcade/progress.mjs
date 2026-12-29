import {isRush} from './rush-meta.mjs'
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
 const mode=state.settings.mode,p=state.players?.find(x=>x.id===state.me);if(!p)return null;
 const history=Array.isArray(state.history)?state.history:[];
 let completed=state.phase==='results'||state.phase==='reveal'&&history.length>=state.total&&state.settings.mode!=='bachillerato',total=history.length,detail='',win=null,acted=total>0;
 const kind=state.settings.pass||state.code==='COMPARTIDO'?'shared':state.code==='SOLO'?'solo':'online';
 let correct=n(p.correct),score=n(p.score),streak=n(p.bestStreak);
 if(isRush(mode)){
  const g=state.rush;if(!g||!g.finished||state.phase!=='results')return null;
  total=1;acted=completed=true;score=n(p.score);detail='Partida exprés · '+score+' puntos';
  if(mode!=='vote'&&g.ranking?.length>1&&g.winners?.length)win=g.winners.includes(state.me)?(g.winners.length===1?true:null):false;
 }else if(mode==='blind'){
  const g=state.blind,r=g?.board?.find(x=>x.id===state.me);if(!r)return null;
  total=g.rows.length;correct=r.correct;score=r.score;completed=g.done||state.phase==='results';acted=total>0||completed;
  detail=correct+'/5 desafíos';if(completed&&state.players.length>1){win=r.rank===1&&!r.timedOut;if(g.variant==='rounds'&&g.board.filter(x=>x.rank===1).length>1)win=null;}else if(completed&&kind==='solo')win=state.settings.target!=null?score===+state.settings.target?null:score>+state.settings.target:correct===5;
 }else if(mode==='football'){
  const g=state.football;if(!g?.stats||!g.stats.played)return null;
  completed=g.phase==='finished';total=completed?1:0;acted=g.playMs>=1000||completed;
  const st=g.stats;score=st.goals*200+st.assists*100+(completed?(g.winner===null?100:g.winner===st.team?300:0):0);correct=st.goals;
  detail=g.score.join('–')+' · '+st.goals+' goles · '+st.assists+' asistencias';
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
 }else if(mode==='race'&&state.race){
  const eliminated=state.race.eliminated?.[state.me],champion=state.race.champion;
  if(eliminated!==undefined){completed=true;total=Math.min(total,eliminated+1);win=false;detail='Eliminado en pista '+(eliminated+1)}
  else if(completed){win=champion===state.me;detail=win?'Campeón':'Finalizado'}
  acted=total>0||completed;
 }else if(mode==='ludo'){
  acted=state.ludo?.rolls>0;total=completed?1:0;detail=n(state.ludo?.seats?.find(x=>x.id===state.me)?.captures)+' capturas';
  if(completed&&state.ludo?.winner&&kind!=='shared')win=state.ludo.winner===state.me;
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
 const key7=[mode,state.total,state.settings.difficulty,state.settings.category,state.settings.time,state.settings.variant,mode==='motor'?'v9-'+p.vehicle:mode==='blind'?state.blind?.variant:mode==='domino'?'doble-'+state.domino?.max:''].join('|');
 return {id:roomIdentity(state),key7,date:now,startedAt:n(state.startedAt),mode,cup:!!state.settings.day,kind,score,correct,total,streak,completed,final:state.phase==='results',revision:isRush(mode)?state.rush?.seq:mode==='domino'?state.domino?.seq:mode==='blind'?state.blind?.seq:mode==='football'?(state.football?.stats?.goals||0)+(state.football?.stats?.assists||0)+(completed?10000:0):state.version,win,detail,accuracy:quizModes.has(mode)};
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
 return rows.slice(0,50).map(h=>`<div class="progress-entry"><div><b>${esc(progressMode(h))}</b><small>${esc(new Date(h.date).toLocaleString('es-CL'))} · ${esc(h.kind==='online'?'En línea':h.kind==='shared'?'Compartido':h.kind==='solo'?'Individual':'Guardado anteriormente')}</small></div><span>${esc(h.win===true?'🏆 Victoria':h.completed?'Completada':'En progreso')}${h.detail?' · '+esc(h.detail):h.accuracy?' · '+pretty(h.correct)+'/'+pretty(h.total)+' aciertos':''} · <b>${pretty(h.score)} pts</b></span></div>`).join('');
}
