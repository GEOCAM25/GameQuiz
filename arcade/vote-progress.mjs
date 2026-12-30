import {VOTE_PACKS,votePackInfo} from './vote-prompts.mjs';
const int=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):null;
// Store participation only. Never sync nominees, voters, prompt history,
// round results or individual ballots to profiles.
export function normalizeVoteStats(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||v.rules!==3||!Object.hasOwn(VOTE_PACKS,v.pack))return null;
 const rounds=int(v.rounds,8),voted=int(v.voted,8);if(rounds===null||voted===null)return null;
 return {rules:3,pack:v.pack,rounds,voted:Math.min(rounds,voted),forfeit:v.forfeit===true};
}
export function voteProgressDetail(v){const s=normalizeVoteStats(v);if(!s)return '';return votePackInfo(s.pack).name+' · '+s.voted+'/'+s.rounds+' votos válidos'+(s.forfeit?' · junta interrumpida':'');}
export function accumulateVoteStats(aggregate,row){
 const s=row?.completed?normalizeVoteStats(row.voteStats):null;if(!s||s.forfeit)return aggregate;
 aggregate.voteTotalParticipations=(aggregate.voteTotalParticipations||0)+s.voted;
 if(s.voted===s.rounds&&s.rounds>=4)aggregate.voteBestComplete=Math.max(aggregate.voteBestComplete||0,s.rounds);
 if(s.voted>0){aggregate.votePacks=[...new Set([...(aggregate.votePacks||[]),s.pack])].sort();aggregate.votePackCount=aggregate.votePacks.length;}
 return aggregate;
}
export function voteAchievementMedals(stats,includePending=false){
 if(stats?.mode!=='vote')return [];
 return [
  {mark:'💌',name:'Presente · 4 o más sin omitir',earned:stats.voteBestComplete>=4},
  {mark:'🎉',name:'Maratón de amigos · 8/8 votos',earned:stats.voteBestComplete>=8},
  {mark:'🤝',name:'Pandilla constante · 20 votos',earned:stats.voteTotalParticipations>=20},
  {mark:'🌈',name:'Explorador · 5 colecciones',earned:stats.votePackCount>=5}
 ].filter(m=>includePending||m.earned);
}
