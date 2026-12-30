import {SPY_CATEGORIES,spyWords} from './impostor-words.mjs';
export const SPY_RULES=2;
export const SPY_PACES={quick:{name:'Exprés',role:7,clue:25,vote:18,runoff:12,guess:12},normal:{name:'Normal',role:12,clue:45,vote:30,runoff:20,guess:20},relaxed:{name:'Sin prisa',role:18,clue:65,vote:45,runoff:30,guess:30}};
export const SPY_VARIANTS={classic:'Categoría visible',mystery:'Categoría secreta'};
export function modernSpySettings(s={}){return {spyRules:2,spyRounds:[3,5,8].includes(+s.spyRounds)?+s.spyRounds:5,spyPace:Object.hasOwn(SPY_PACES,s.spyPace)?s.spyPace:'normal',spyCategory:SPY_CATEGORIES.includes(s.spyCategory)?s.spyCategory:'Surtido',spyCount:[0,1,2,3].includes(+s.spyCount)?+s.spyCount:0,spyVariant:Object.hasOwn(SPY_VARIANTS,s.spyVariant)?s.spyVariant:'classic',spyRunoff:s.spyRunoff!==false}}
export const spyNormalize=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
const cleanText=x=>String(x??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e]/g,'').trim().slice(0,60);
const clueLeaks=(clue,word)=>{const a=spyNormalize(clue),b=spyNormalize(word);return (' '+a+' ').includes(' '+b+' ')||a.replaceAll(' ','')===b.replaceAll(' ','')};
const current=(room,id)=>room.players.find(p=>p.id===id);
const present=(room,id)=>room.code==='COMPARTIDO'||!!current(room,id)?.connected;
const everyone=(room,ids,values)=>ids.every(id=>Object.hasOwn(values,id)||!present(room,id));
function phase(room,name,now){const s=room.impostor;room.phase=name;room.spyPhaseSeq=Math.max(room.spyPhaseSeq||0,s.phaseSeq||0)+1;s.phaseSeq=room.spyPhaseSeq;s.phaseAt=now;const t=SPY_PACES[s.settings.spyPace];room.deadline=now+t[name.slice(4)]*1000;room.pause=null;}
export function modernSpyStart(room,now,rng){
 const active=room.players.filter(p=>p.connected).map(p=>p.id);if(active.length<3)throw Error('El Impostor necesita al menos 3 personas conectadas.');
 const settings=modernSpySettings(room.settings),max=Math.min(3,Math.floor((active.length-1)/2)),auto=active.length>16?3:active.length>8?2:1,count=Math.min(max,settings.spyCount||auto),previous=new Set(room.impostor?.impostors||[]);
 room.spyRoleCounts??={};room.spyWordsUsed??=[];
 const order=active.map(id=>({id,uses:room.spyRoleCounts[id]||0,last:previous.has(id),rand:rng()})).sort((a,b)=>a.uses-b.uses||Number(a.last)-Number(b.last)||a.rand-b.rand);
 const impostors=order.slice(0,count).map(x=>x.id);for(const id of impostors)room.spyRoleCounts[id]=(room.spyRoleCounts[id]||0)+1;
 const bank=spyWords(settings.spyCategory);let available=bank.filter(w=>!room.spyWordsUsed.includes(w.id));if(!available.length){room.spyWordsUsed=room.spyWordsUsed.filter(id=>!bank.some(w=>w.id===id));available=bank;}
 const word=available[Math.min(available.length-1,Math.floor(rng()*available.length))];room.spyWordsUsed.push(word.id);
 room.impostor={rules:2,settings,round:room.index+1,phaseSeq:room.spyPhaseSeq||0,phaseAt:now,wordId:word.id,word:word.word,category:word.category,impostors,active,ready:{},clues:{},skips:{},votes:{},runoffVotes:{},runoffCandidates:[],locked:[],guesses:{},caught:[],outcome:null};
 room.startedAt=now;phase(room,'spy-role',now);
}
export function modernSpyPublic(room,me){
 const s=room.impostor;if(!s)return null;const result=['reveal','results'].includes(room.phase),active=s.active.includes(me),role=!active?'observer':s.impostors.includes(me)?'impostor':'detective',detective=role==='detective';const showClues=['spy-vote','spy-runoff','spy-guess','reveal','results'].includes(room.phase);
 const hiddenClues=Object.fromEntries(Object.keys(s.clues).map(k=>[k,'✓ Pista guardada']));
 return {rules:2,settings:s.settings,round:s.round,phaseSeq:s.phaseSeq,phaseAt:s.phaseAt,category:result||detective||role==='impostor'&&s.settings.spyVariant==='classic'?s.category:null,role,word:result||detective?s.word:null,active:[...s.active],readyIds:Object.keys(s.ready),myReady:!!s.ready[me],clues:showClues?{...s.clues}:hiddenClues,myClue:active?s.clues[me]||null:null,skipped:Object.keys(s.skips),voted:Object.keys(room.phase==='spy-runoff'?s.runoffVotes:s.votes),myVote:(room.phase==='spy-runoff'?s.runoffVotes:s.votes)[me]||null,runoffCandidates:room.phase==='spy-runoff'?[...s.runoffCandidates]:[],locked:room.phase==='spy-runoff'?[...s.locked]:[],impostorCount:s.impostors.length,caught:['spy-guess','reveal','results'].includes(room.phase)?[...s.caught]:[],myGuess:room.phase==='spy-guess'&&active?Object.hasOwn(s.guesses,me):false,outcome:result?s.outcome:null,...(result?{impostors:[...s.impostors],votes:{...s.votes},runoffVotes:{...s.runoffVotes},guesses:{...s.guesses}}:{})};
}
function tallyVotes(s,raw,allowed=s.active){
 const totals=Object.fromEntries(allowed.map(id=>[id,0]));for(const [v,id] of Object.entries(raw))if(s.active.includes(v)&&v!==id&&Object.hasOwn(totals,id))totals[id]++;
 return Object.entries(totals).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
function finishGuess(room,now,finish,reason='Los detectives encontraron a todos los impostores.'){finish('detectives',now,reason)}
function evaluateCaught(room,now,finish,caught){
 const s=room.impostor;s.caught=[...caught];
 if(!s.impostors.every(id=>caught.includes(id))){finish('impostors',now,'Al menos un impostor logró evitar la investigación.');return;}
 phase(room,'spy-guess',now);
}
function tally(room,now,finish,runoff=false){
 const s=room.impostor,raw=runoff?s.runoffVotes:s.votes,participants=Object.keys(raw).filter(id=>s.clues[id]&&!s.skips[id]);
 if(participants.length<Math.max(2,Math.ceil(s.active.filter(id=>present(room,id)).length/2))){finish('cancelled',now,'No hubo suficientes pistas y votos para resolver la ronda.');return;}
 const allowed=runoff?s.runoffCandidates:s.active,order=tallyVotes(s,Object.fromEntries(Object.entries(raw).filter(([id])=>participants.includes(id))),allowed),need=s.impostors.length-(runoff?s.locked.length:0),cut=order[need-1]?.[1];
 if(!cut){finish('tie',now,'No se alcanzaron suficientes votos distintos. Ronda empatada.');return;}
 const above=order.filter(x=>x[1]>cut).map(x=>x[0]),tied=order.filter(x=>x[1]===cut).map(x=>x[0]),slots=need-above.length;
 if(tied.length>slots){
  if(runoff||!s.settings.spyRunoff){finish('tie',now,'El empate no se resolvió. Sin victoria automática.');return;}
  s.locked=above;s.runoffCandidates=tied;phase(room,'spy-runoff',now);return;
 }
 evaluateCaught(room,now,finish,[...(runoff?s.locked:[]),...above,...tied.slice(0,slots)]);
}
export function modernSpyAction(room,p,a,now,finish){
 const s=room.impostor,id=p.id;if(!s?.active.includes(id)||!present(room,id))throw Error('No participas en esta ronda.');if(room.pause)throw Error('La ronda está pausada.');if(now>=room.deadline)throw Error('La fase terminó. Espera la siguiente.');
 if(a.phaseSeq!==s.phaseSeq)throw Error('La acción pertenece a una fase anterior.');
 if(a.kind==='ready'){
  if(room.phase!=='spy-role'||s.ready[id])throw Error('Tu tarjeta ya está lista.');s.ready[id]=true;
  if(everyone(room,s.active,s.ready))phase(room,'spy-clue',now);
 }else if(a.kind==='clue'||a.kind==='skip'){
  if(room.phase!=='spy-clue'||Object.hasOwn(s.clues,id))throw Error('Tu pista ya está guardada.');
  if(a.kind==='skip'){s.clues[id]='Sin pista';s.skips[id]=true;}else{
   const text=cleanText(a.text);if(text.length<2)throw Error('Escribe una pista de al menos 2 caracteres.');
   // Only the player who already knows the answer can get a direct-answer warning.
   // Impostor submissions never reveal whether a candidate word is correct.
   if(!s.impostors.includes(id)&&clueLeaks(text,s.word))throw Error('Da una pista sin escribir la palabra secreta.');
   s.clues[id]=text;
  }
  if(everyone(room,s.active,s.clues))phase(room,'spy-vote',now);
 }else if(a.kind==='vote'){
  const runoff=room.phase==='spy-runoff';if(!runoff&&room.phase!=='spy-vote')throw Error('La votación no está abierta.');
  const votes=runoff?s.runoffVotes:s.votes,allowed=runoff?s.runoffCandidates:s.active;
  if(Object.hasOwn(votes,id)||a.target===id||!allowed.includes(a.target))throw Error('Elige a otra persona válida una sola vez.');
  votes[id]=a.target;if(everyone(room,s.active,votes))tally(room,now,finish,runoff);
 }else if(a.kind==='guess'){
  if(room.phase!=='spy-guess'||!s.caught.includes(id)||Object.hasOwn(s.guesses,id))throw Error('No puedes adivinar ahora.');
  const text=cleanText(a.text);if(!text)throw Error('Escribe un intento.');s.guesses[id]=text;
  if(spyNormalize(text)===spyNormalize(s.word))finish('impostors',now,'Un impostor descubrió la palabra secreta.');
  else if(everyone(room,s.caught,s.guesses))finishGuess(room,now,finish);
 }else throw Error('Acción inválida.');
}
export function modernSpyTick(room,now,finish){
 const s=room.impostor;if(!s||s.outcome||room.pause)return;
 if(room.code!=='COMPARTIDO'&&(s.active.filter(id=>present(room,id)).length<3||s.impostors.some(id=>!current(room,id)))){finish('cancelled',now,'La ronda se anuló porque faltaron jugadores esenciales.');return;}
 if(now<room.deadline)return;
 if(room.phase==='spy-role')phase(room,'spy-clue',now);
 else if(room.phase==='spy-clue')phase(room,'spy-vote',now);
 else if(room.phase==='spy-vote')tally(room,now,finish,false);
 else if(room.phase==='spy-runoff')tally(room,now,finish,true);
 else if(room.phase==='spy-guess')finishGuess(room,now,finish,'El tiempo terminó sin adivinar la palabra.');
}
export function modernSpyScore(s,id,winner){
 const role=s.impostors.includes(id)?'impostor':'detective',active=s.active.includes(id),clue=active&&Object.hasOwn(s.clues,id)&&!s.skips[id],voted=active&&(Object.hasOwn(s.votes,id)||Object.hasOwn(s.runoffVotes,id)),guessed=role==='impostor'&&Object.hasOwn(s.guesses,id),guessCorrect=guessed&&spyNormalize(s.guesses[id])===spyNormalize(s.word),voteHit=role==='detective'&&[s.votes[id],s.runoffVotes[id]].some(v=>s.impostors.includes(v)),participated=active&&(clue&&voted||guessed),won=participated&&(role==='impostor'?winner==='impostors':winner==='detectives'),decisive=!['cancelled','tie'].includes(winner);
 const score=winner==='cancelled'||!participated?0:(clue?100:0)+(voted?100:0)+(voteHit?200:0)+(won&&decisive?600:0)+(guessCorrect?200:0);
 return {rules:2,round:s.round,category:s.category,role,clue,voted,guessed,guessCorrect,voteHit,participated,won,winner,score};
}
