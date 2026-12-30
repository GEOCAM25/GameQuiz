import {SPY_CATEGORIES} from './impostor-words.mjs';
const bool=x=>typeof x==='boolean';
export function normalizeSpyStats(v){
 if(v?.rules!==2||![3,5,8].includes(v.rounds)||!['shared','online'].includes(v.kind)||!bool(v.ended)||!Array.isArray(v.records)||v.records.length<1||v.records.length>v.rounds||![null,true,false].includes(v.win))return null;
 const records=[],indices=new Set(),categories=new Set();let score=0,wins=0,votes=0,guesses=0,spyWins=0,detectiveWins=0;
 for(const r of v.records){
  if(!r||!Number.isInteger(r.round)||r.round<1||r.round>v.rounds||indices.has(r.round)||!SPY_CATEGORIES.slice(1).includes(r.category)||!['impostor','detective'].includes(r.role)||!['detectives','impostors','tie'].includes(r.winner)||!['clue','voted','guessed','guessCorrect','voteHit'].every(k=>bool(r[k]))||(!r.clue||!r.voted)&&!r.guessed||r.guessed&&r.role!=='impostor'||r.guessCorrect&&(!r.guessed||r.winner!=='impostors')||r.voteHit&&(r.role!=='detective'||!r.voted))return null;
  indices.add(r.round);categories.add(r.category);const won=r.role==='impostor'?r.winner==='impostors':r.winner==='detectives',points=100*Number(r.clue)+100*Number(r.voted)+200*Number(r.voteHit)+600*Number(won)+200*Number(r.guessCorrect);
  records.push({round:r.round,category:r.category,role:r.role,winner:r.winner,clue:r.clue,voted:r.voted,guessed:r.guessed,guessCorrect:r.guessCorrect,voteHit:r.voteHit,won,score:points});
  score+=points;wins+=Number(won);votes+=Number(r.voteHit);guesses+=Number(r.guessCorrect);spyWins+=Number(won&&r.role==='impostor');detectiveWins+=Number(won&&r.role==='detective');
 }
 records.sort((a,b)=>a.round-b.round);const completed=v.ended&&records.length>=Math.ceil(v.rounds/2);
 if(v.win!==null&&(!completed||v.kind!=='online'))return null;
 return {rules:2,rounds:v.rounds,kind:v.kind,ended:v.ended,completed,win:v.win,records,score,wins,votes,guesses,spyWins,detectiveWins,categories:[...categories]};
}
export function spyStatsOf(state){
 if(state.settings.spyRules!==2)return null;
 const records=state.history.map(h=>h.mine?.spyStats).filter(r=>r?.participated&&r.winner!=='cancelled'),kind=state.code==='COMPARTIDO'?'shared':'online',ended=state.phase==='results',rounds=state.total;
 const me=state.players.find(p=>p.id===state.me),top=Math.max(0,...state.players.map(p=>p.score));let win=null;
 if(ended&&kind==='online'&&records.length>=Math.ceil(rounds/2)&&state.players.filter(p=>p.score>0).length>=2)win=me.score===top?(state.players.filter(p=>p.score===top).length===1?true:null):false;
 return normalizeSpyStats({rules:2,rounds,kind,ended,win,records});
}
export const spyProgressDetail=s=>{s=normalizeSpyStats(s);return s?s.records.length+'/'+s.rounds+' casos · '+s.wins+' victorias · '+s.votes+' votos acertados · '+s.guesses+' palabras descubiertas':''};
export function accumulateSpyStats(g,row){const s=normalizeSpyStats(row.spyStats);if(!s)return g;g.spyCases=(g.spyCases||0)+s.records.length;g.spyDetectives=(g.spyDetectives||0)+s.detectiveWins;g.spyInfiltrators=(g.spyInfiltrators||0)+s.spyWins;g.spyVotes=(g.spyVotes||0)+s.votes;g.spyGuesses=(g.spyGuesses||0)+s.guesses;g.spyFull=(g.spyFull||0)+Number(s.ended&&s.records.length===s.rounds);g.spyCategories=[...new Set([...(g.spyCategories||[]),...s.categories])];return g}
export function spyAchievementMedals(g,pending=false){return [['🔎','Detective',g.spyDetectives>=1],['🕶️','Buen disfraz',g.spyInfiltrators>=1],['💡','Palabra secreta',g.spyGuesses>=1],['🎯','Cinco votos certeros',g.spyVotes>=5],['📁','Tres temáticas',g.spyCategories?.length>=3],['🛡️','Caso tras caso',g.spyFull>=1]].filter(x=>pending||x[2]).map(([mark,name,earned])=>({mark,name,earned:!!earned}))}
