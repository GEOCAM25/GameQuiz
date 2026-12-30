// Synthetic group participation patterns; not human playtests.
import assert from 'node:assert/strict';
import {createSocial,publicSocial,tickSocial,actionSocial} from '../arcade/rush-social.mjs';
import {VOTE_PACKS,VOTE_ROUNDS,voteDuration} from '../arcade/vote-prompts.mjs';
const samples=Number(process.argv[2])||2400,policies=[1,.85,.6,.3],packs=Object.keys(VOTE_PACKS);
function rand(seed){let a=seed>>>0;return()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)}
let ballots=0,eligible=0,early=0,empty=0,ties=0,rounds=0;
for(let i=0;i<samples;i++){
 const r=rand(i+1),n=[2,6,12][i%3],count=VOTE_ROUNDS[Math.floor(i/3)%3],pack=packs[Math.floor(i/9)%packs.length],chance=policies[Math.floor(i/45)%4];
 const players=Array.from({length:n},(_,j)=>({id:'p'+j,name:'QA '+j})),start=1000;
 const g=createSocial('vote',players,i,start,start+voteDuration(count),false,{version:3,pack,rounds:count});
 for(const q of g.rounds){
  tickSocial(g,q.at);const choices=players.filter(()=>r()<chance).map(p=>({p,target:players[Math.floor(r()*n)],t:q.at+Math.floor(r()*11090)})).sort((a,b)=>a.t-b.t);
  for(const a of choices)actionSocial(g,a.p.id,{kind:'vote',round:q.round,targetId:a.target.id},a.t);
  tickSocial(g,q.at+11100);
  const v=publicSocial(g,'p0',q.at+11100).vote;
  assert.equal(v.stage,'reveal');assert.equal(v.submitted,choices.length);assert.equal(v.eligible,n);assert.equal(v.counts.reduce((a,b)=>a+b.count,0),choices.length);
  assert.ok(v.voteEnds>=q.at+4000&&v.voteEnds<=q.at+11100);
  if(v.voteEnds<q.at+11100){assert.equal(v.submitted,n);early++;}
  if(v.submitted===0){assert.equal(v.leaders.length,0);empty++;}
  if(v.leaders.length>1)ties++;
  ballots+=v.submitted;eligible+=v.eligible;rounds++;
  assert.doesNotMatch(JSON.stringify(v),/validVoters|ballots|promptId/);
 }
 tickSocial(g,g.endAt);const end=publicSocial(g,'p0',g.endAt);assert.equal(end.recap.length,count);assert.deepEqual(end.winners,[]);
 assert.ok(g.players.every(p=>Number.isInteger(p.correct)&&p.score===p.correct*10&&p.correct<=count));
}
console.log(JSON.stringify({matches:samples,rounds,ballots,eligible,early,empty,ties,participationPct:Math.round(ballots/eligible*1000)/10}));
