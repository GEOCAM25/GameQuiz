import test from 'node:test';
import assert from 'node:assert/strict';
import {VOTE_PACKS,VOTE_DECKS,VOTE_ROUNDS,votePack,voteRoundCount,voteDuration,selectVotePrompts} from '../arcade/vote-prompts.mjs';
import {createSocial,tickSocial,actionSocial,publicSocial,finishVoteEarly} from '../arcade/rush-social.mjs';
import {createMatch,addPlayer,begin,snapshot,gameAction,tick,playerLeft,validSettings} from '../arcade/engine.mjs';
import {rushLobbyInfo} from '../arcade/rush-meta.mjs';
import {roomProgress} from '../arcade/progress.mjs';
import {normalizeVoteStats,voteAchievementMedals} from '../arcade/vote-progress.mjs';
import {progressGameMedals} from '../arcade/levels.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';

const start=1000,players=Array.from({length:12},(_,i)=>({id:'p'+i,name:'Amigo '+i}));
const room=(n=3,pack='mix',rounds=4,seed=42)=>createSocial('vote',players.slice(0,n),seed,start,start+60000,false,{version:3,pack,rounds});
const vote=(g,by,target,now,round=g.cursor)=>actionSocial(g,by,{kind:'vote',round,targetId:target},now);
function rand(seed){let a=seed>>>0;return()=>((a=Math.imul(a,1664525)+1013904223>>>0)/4294967296)}
test('240 friendly original questions, 12 themes, five packs, valid duration and no repeats in one game',()=>{
 assert.equal(VOTE_DECKS.length,12);assert.equal(Object.keys(VOTE_PACKS).length,5);
 const all=VOTE_DECKS.flatMap(d=>d.prompts);assert.equal(all.length,240);assert.equal(new Set(all).size,240);
 for(const p of all){assert.match(p,/^¿Quién .+\?$/);assert.ok(p.length<=115);}
 for(const pack of Object.keys(VOTE_PACKS))for(let n=0;n<200;n++){
  for(const count of VOTE_ROUNDS){const a=selectVotePrompts(pack,count,rand(n)),b=selectVotePrompts(pack,count,rand(n));assert.equal(a.length,count);assert.deepEqual(a,b);assert.equal(new Set(a.map(x=>x.promptId)).size,count);assert.ok(a.every(x=>VOTE_PACKS[pack].themes.includes(x.theme)));for(let i=1;i<a.length;i++)assert.notEqual(a[i].theme,a[i-1].theme);}
 }
 assert.equal(votePack('unknown'),'mix');assert.equal(voteRoundCount(999),4);assert.equal(voteDuration(8),120000);
});
test('72-question recent window on rematches, avoids repeats across packs and refreshes after a series',()=>{
 for(const pack of Object.keys(VOTE_PACKS)){
  let recent=[];
  for(let i=0;i<25;i++){const next=selectVotePrompts(pack,8,rand(i),recent);for(const card of next)assert.ok(!recent.includes(card.promptId));const ids=next.map(x=>x.promptId);recent=[...recent.filter(x=>!ids.includes(x)),...ids].slice(-72);}
 }
 const r=createMatch({code:'ABCDE',seed:42,settings:{mode:'vote',votePack:'chile',voteRounds:8}});for(const p of players.slice(0,2))addPlayer(r,p,start);
 begin(r,start);const used=r.rush.rounds.map(x=>x.promptId);assert.deepEqual(r.voteRecent,used);assert.equal(snapshot(r,'p0',start).rush.vote,null);
 r.phase='lobby';r.rush=null;r.seed=43;begin(r,start+200000);assert.ok(r.rush.rounds.every(x=>!used.includes(x.promptId)));assert.equal(r.voteRecent.length,16);
 assert.ok(!Object.hasOwn(snapshot(r,'p0',start+203000),'voteRecent'));
});
test('vote v3 enforces real friends only, server duration and validated setup settings',()=>{
 assert.throws(()=>createSocial('vote',[players[0]],1,start,start+60000,true,{version:3}),/amigos/);
 assert.throws(()=>createSocial('vote',[players[0],{...players[1],bot:true}],1,start,start+60000,false,{version:3}),/amigos/);
 assert.throws(()=>createSocial('vote',[...players,{id:'extra'}],1,start,start+60000,false,{version:3}),/12 amigos/);
 assert.throws(()=>createSocial('vote',[players[0],players[0]],1,start,start+60000,false,{version:3}),/distintos/);
 const s=validSettings({mode:'vote',votePack:'chile',voteRounds:'8'});assert.deepEqual(s,{mode:'vote',votePack:'chile',voteRounds:8});
 const bad=validSettings({mode:'vote',votePack:'<script>',voteRounds:99});assert.deepEqual(bad,{mode:'vote'});
 const g=room(12,'chile',8);assert.equal(g.endAt-start,120000);assert.equal(g.rounds.length,8);assert.equal(g.rounds[7].end,g.endAt);
 const info=rushLobbyInfo('vote',players.slice(0,2).map(p=>({...p,connected:true,ready:true})),players[0].id,s);assert.match(info.duration,/120 s/);
});
test('modern ballots remain private before reveal; early reveal waits minimum four seconds and freezes ties',()=>{
 const g=room();tickSocial(g,start);
 assert.equal(publicSocial(g,'p0',start).vote.stage,'vote');
 vote(g,'p0','p1',start+100);vote(g,'p1','p0',start+200);vote(g,'p2','p2',start+300);
 const before=publicSocial(g,'p2',start+3999);assert.equal(before.vote.submitted,3);assert.equal(before.vote.myTarget,'p2');
 assert.ok(!('counts'in before.vote)&&!('leaders'in before.vote)&&!('rounds'in before));assert.ok(!JSON.stringify(before).includes('validVoters'));
 assert.equal(publicSocial(g,'p1',start+300).vote.myTarget,'p0');assert.ok(before.players.every(p=>p.score===0&&p.correct===0));
 tickSocial(g,start+3999);assert.equal(g.stage,'vote');tickSocial(g,start+4000);
 const frozen=publicSocial(g,'p2',start+4000).vote;assert.equal(frozen.stage,'reveal');assert.equal(frozen.voteEnds,start+4000);assert.equal(frozen.submitted,3);assert.equal(frozen.eligible,3);assert.equal(frozen.leaders.length,3);
 g.players[2].left=true;const after=publicSocial(g,'p0',start+4500).vote;assert.deepEqual(after.counts,frozen.counts);assert.deepEqual(after.leaders,frozen.leaders);assert.equal(after.eligible,3);
 assert.throws(()=>vote(g,'p0','p2',start+4501),/cerró/);
});
test('revote only if an open nominee leaves; other players do not learn the former choice',()=>{
 const g=room(4);tickSocial(g,start);vote(g,'p0','p1',start+100);
 assert.throws(()=>vote(g,'p0','p2',start+150),/una vez/);
 g.players[1].left=true;
 const mine=publicSocial(g,'p0',start+200).vote,other=publicSocial(g,'p2',start+200).vote;
 assert.equal(mine.myTarget,null);assert.equal(mine.invalidated,true);assert.equal(other.invalidated,false);assert.equal(other.myTarget,null);assert.equal(other.submitted,0);
 vote(g,'p0','p2',start+250);assert.equal(g.rounds[0].ballots.length,1);assert.equal(publicSocial(g,'p0',start+250).vote.myTarget,'p2');
 assert.throws(()=>vote(g,'p0','p3',start+260),/una vez/);assert.throws(()=>vote(g,'p2','p1',start+270),/válido/);
 vote(g,'p2','p3',start+280);vote(g,'p3','p2',start+290);tickSocial(g,start+4000);
 const r=publicSocial(g,'p0',start+4000).vote;assert.equal(r.submitted,3);assert.deepEqual(r.leaders,['p2']);assert.equal(r.counts.find(c=>c.id==='p2').count,2);
});
test('normal deadline, empty rounds, reconnect and immutable recap with no ballot leakage',()=>{
 let g=room(3,'família',6);tickSocial(g,start);vote(g,'p0','p1',start+100);const finish=g.rounds[0].voteEnds;
 assert.throws(()=>vote(g,'p1','p2',finish),/cerró/);
 let r=publicSocial(g,'p1',finish).vote;assert.equal(r.submitted,1);assert.equal(r.eligible,3);assert.deepEqual(r.leaders,['p1']);
 g=JSON.parse(JSON.stringify(g));g.players[1].left=true;
 assert.equal(publicSocial(g,'p0',finish+100).vote.submitted,1);tickSocial(g,g.endAt);
 const a=publicSocial(g,'p0',g.endAt),b=publicSocial(g,'p2',g.endAt);
 assert.equal(a.recap.length,6);assert.deepEqual(a.recap,b.recap);assert.equal(a.recap[1].submitted,0);assert.deepEqual(a.recap[1].leaders,[]);assert.equal(a.my.voted,1);assert.equal(b.my.voted,0);
 assert.equal(a.players.find(p=>p.id==='p0').score,10);assert.equal(b.players.find(p=>p.id==='p0').score,0);
 assert.doesNotMatch(JSON.stringify(a.recap),/ballots|validVoters|targetId|promptId/);
});
test('leaving with one friend ends modern party without a winner or invented future recap',()=>{
 const match=createMatch({code:'ABCDE',seed:5,settings:{mode:'vote'}});for(const p of players.slice(0,3))addPlayer(match,p,start);
 begin(match,start);const t=match.rush.startAt;tick(match,t);let a=snapshot(match,'p0',t);
 gameAction(match,match.players[0],{type:'rush',roundId:a.rush.roundId,input:{kind:'vote',round:0,targetId:'p1'}},t+100);
 match.players.splice(2);playerLeft(match,t+200);assert.equal(match.phase,'rush');
 match.players.splice(1);playerLeft(match,t+300);const out=snapshot(match,'p0',t+300);
 assert.equal(out.phase,'results');assert.equal(out.rush.forfeit,true);assert.deepEqual(out.rush.winners,[]);assert.equal(out.rush.recap.length,0);assert.equal(roomProgress(out),null);
});
test('a completed reveal remains credited even after an early room closure, but no full-session XP',()=>{
 const match=createMatch({code:'ABCDE',seed:5,settings:{mode:'vote'}});for(const p of players.slice(0,2))addPlayer(match,p,start);begin(match,start);const t=match.rush.startAt;tick(match,t);
 let s=snapshot(match,'p0',t);for(const p of match.players)gameAction(match,p,{type:'rush',roundId:s.rush.roundId,input:{kind:'vote',round:0,targetId:p.id}},t+100);
 tick(match,t+4000);match.players.splice(1);playerLeft(match,t+4100);
 const end=snapshot(match,'p0',t+4100),row=roomProgress(end,t+4100);assert.equal(end.rush.recap.length,1);assert.equal(end.rush.my.voted,1);assert.equal(row.completed,false);assert.equal(row.voteStats.forfeit,true);assert.equal(row.score,10);
});
test('modern snapshot masks rival votes in every public surface even at final, preserves own progress',()=>{
 const match=createMatch({code:'ABCDE',seed:5,settings:{mode:'vote',voteRounds:8,votePack:'chile'}});for(const p of players.slice(0,3))addPlayer(match,p,start);begin(match,start);
 for(const r of match.rush.rounds){tick(match,r.at);const s=snapshot(match,'p0',r.at);gameAction(match,match.players[0],{type:'rush',roundId:s.rush.roundId,input:{kind:'vote',round:r.round,targetId:'p1'}},r.at+100);}
 tick(match,match.rush.endAt);const a=snapshot(match,'p0',match.rush.endAt),b=snapshot(match,'p1',match.rush.endAt);
 for(const list of [b.players,b.rush.players,b.rush.ranking])assert.equal(list.find(p=>p.id==='p0').score,0);assert.equal(a.players.find(p=>p.id==='p0').score,80);
 assert.deepEqual(a.rush.recap,b.rush.recap);const row=roomProgress(a,match.rush.endAt);assert.equal(row.voteStats.voted,8);assert.equal(row.voteStats.rounds,8);assert.equal(row.total,8);assert.equal(row.win,null);
 const publicRow=profileSummary(mergeProfileRows([],[{...row,voteStats:{...row.voteStats,private:'ballots'}}],match.rush.endAt+1),true).bestGames[0];assert.equal(publicRow.voteTotalParticipations,8);assert.equal(publicRow.voteBestComplete,8);assert.equal(publicRow.votePackCount,1);assert.ok(!JSON.stringify(publicRow).includes('private')&&!Object.hasOwn(publicRow,'votePacks'));
 assert.equal(voteAchievementMedals(progressGameMedals([row])[0]).length,2);
 const legacy={...row};delete legacy.voteStats;assert.deepEqual(mergeCloudRows([legacy],[row])[0].voteStats,row.voteStats);
 assert.deepEqual(normalizeVoteStats({...row.voteStats,voted:999,rounds:999,forfeit:true,private:'x'}),{rules:3,pack:'chile',rounds:8,voted:8,forfeit:true});
});

import {createGameServer} from '../server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';

async function realGroup(call,label){
 const h=await call('create',{name:label+' A',settings:{mode:'vote',votePack:'chile',voteRounds:8}},null,201),group=[h];
 for(let i=1;i<12;i++)group.push(await call('join',{name:label+' '+i,code:h.state.code}));
 await call('join',{name:'Extra',code:h.state.code},null,400);
 for(const p of group.slice(1))await call('action',{type:'ready',ready:true},p.token);
 return {h,group,first:(await call('action',{type:'start'},h.token)).state};
}
const move=(s,target,round=s.vote.round)=>({type:'rush',roundId:s.roundId,input:{kind:'vote',round,targetId:target}});
async function twelveVotes(call,clock,label){
 const {h,group,first}=await realGroup(call,label),ids=group.map(p=>p.state.me);
 assert.equal(first.rush.voteRules,3);assert.equal(first.rush.voteRounds,8);assert.equal(first.rush.endAt-first.rush.startAt,120000);
 await clock(first.rush.startAt+100);
 let s=(await call('state',null,h.token)).state.rush;
 const replies=await Promise.all(group.map((p,i)=>call('action',move(s,ids[i]),p.token)));
 assert.ok(replies.every((r,i)=>r.state.rush.vote.myTarget===ids[i]));
 let hidden=(await call('state',null,h.token)).state.rush;
 assert.equal(hidden.vote.submitted,12);assert.equal(hidden.vote.stage,'vote');assert.ok(!('counts'in hidden.vote));assert.ok(hidden.players.every(p=>p.score===0));
 await call('action',move(s,ids[1]),h.token,400);
 await clock(first.rush.startAt+4000);
 const revealed=(await call('state',null,group[10].token)).state.rush;
 assert.equal(revealed.vote.stage,'reveal');assert.equal(revealed.vote.leaders.length,12);assert.equal(revealed.vote.submitted,12);
 assert.equal(revealed.vote.myTarget,ids[10]);assert.ok(revealed.vote.counts.every(x=>x.count===1));
 const freeze=structuredClone(revealed.vote.counts);
 await call('action',{type:'leave'},group[11].token);await call('state',null,group[11].token,401);
 assert.deepEqual((await call('state',null,h.token)).state.rush.vote.counts,freeze);
 await clock(first.rush.startAt+15100);
 s=(await call('state',null,h.token)).state.rush;
 assert.equal(s.vote.round,1);
 await call('action',move(s,ids[1]),h.token);
 await call('action',{type:'leave'},group[1].token);
 const own=(await call('state',null,h.token)).state.rush,other=(await call('state',null,group[2].token)).state.rush;
 assert.equal(own.vote.invalidated,true);assert.equal(other.vote.invalidated,false);assert.equal(other.vote.myTarget,null);assert.equal(other.vote.submitted,0);
 await call('action',move(s,ids[2]),h.token);
 assert.equal((await call('state',null,h.token)).state.rush.vote.myTarget,ids[2]);
 assert.equal((await call('state',null,group[2].token)).state.rush.vote.myTarget,null);
 await clock(first.rush.endAt+2);
 const all=await Promise.all(group.filter((_,i)=>i!==1&&i!==11).map(p=>call('state',null,p.token)));
 assert.ok(all.every(x=>x.state.phase==='results'&&x.state.rush.winners.length===0));
 const a=all[0].state,b=all[1].state;
 assert.equal(a.rush.my.voted,2);assert.equal(b.rush.my.voted,1);assert.deepEqual(a.rush.recap,b.rush.recap);
 for(const list of [b.players,b.rush.ranking,b.rush.players])assert.equal(list.find(p=>p.id===a.me).score,0);
 assert.doesNotMatch(JSON.stringify(a.rush),/ballots|validVoters|promptId/);
 await call('action',{type:'replay'},h.token);
 return {h,group};
}
test('Node HTTP: twelve private votes, twelve-way tie, nominee exits and replacement, reconnect, final recap and replay',async t=>{
 let now=100000;const app=createGameServer({clock:()=>now});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.server.address().port+'/api/';
 async function call(path,body,token,status=200){const res=await fetch(base+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 await twelveVotes(call,async v=>{now=v;await new Promise(r=>setTimeout(r,260))},'Voto HTTP');
});
function d1(){
 const sql=new DatabaseSync(':memory:');
 for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
 let now=100000,forceDelay=0,retries=0;
 const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>{if(forceDelay&&query.startsWith('UPDATE game_rooms SET revision')){now+=forceDelay;forceDelay=0;retries++;return {meta:{changes:0}}}return {meta:st.run(...args)}}}}}}};
 let ip='192.0.2.'+(Math.floor(Math.random()*100)+100);
 async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip,...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 return {sql,call,set:v=>now=v,delay:v=>forceDelay=v,retries:()=>retries};
}
test('D1 SQLite semantics: twelve simultaneous room votes, CAS and private scores',async()=>{
 const d=d1();try{await twelveVotes(d.call,d.set,'Voto D1')}finally{d.sql.close()}
});
test('D1 server receipt survives CAS and rejects late/shadow votes; v2 persisted room remains playable',async()=>{
 const d=d1(),{sql,call}=d;
 try{
 const a=await call('create',{name:'Antigua A',settings:{mode:'vote'}},null,201),b=await call('join',{name:'Antigua B',code:a.state.code});
 await call('action',{type:'ready',ready:true},b.token);let first=(await call('action',{type:'start'},a.token)).state;
 const code=a.state.code,stored=JSON.parse(sql.prepare('SELECT payload FROM game_rooms WHERE code=?').get(code).payload);
 const old=createSocial('vote',stored.players,stored.seed,stored.rush.startAt,stored.rush.endAt,false,2);old.roundId=stored.rush.roundId;stored.rush=old;
 sql.prepare('UPDATE game_rooms SET payload=? WHERE code=?').run(JSON.stringify(stored),code);
 d.set(first.rush.startAt+100);let s=(await call('state',null,a.token)).state.rush;assert.notEqual(s.voteRules,3);
 await call('action',move(s,b.state.me),a.token);
 assert.equal((await call('state',null,a.token)).state.rush.vote.myTarget,b.state.me);
 d.set(first.rush.endAt+5);assert.equal((await call('state',null,a.token)).state.phase,'results');
 await call('action',{type:'replay'},a.token);await call('action',{type:'ready',ready:true},b.token);
 first=(await call('action',{type:'start'},a.token)).state;assert.equal(first.rush.voteRules,3);
 const receipt=first.rush.startAt+100;d.set(receipt);
 s=(await call('state',null,a.token)).state.rush;d.delay(900);
 const result=await call('action',{...move(s,b.state.me),input:{...move(s,b.state.me).input,at:1}},a.token);
 assert.equal(d.retries(),1);assert.equal(result.state.rush.vote.myTarget,b.state.me);
 const persisted=JSON.parse(sql.prepare('SELECT payload FROM game_rooms WHERE code=?').get(code).payload);assert.equal(persisted.rush.players.find(p=>p.id===a.state.me).last.at,receipt);
 d.set(first.rush.startAt+11100);await call('action',move(s,a.state.me),b.token,400);
 const end=(await call('state',null,b.token)).state.rush;assert.equal(end.vote.stage,'reveal');assert.equal(end.vote.submitted,1);assert.deepEqual(end.vote.leaders,[b.state.me]);
 }finally{sql.close()}
});
test('2000 malformed or foreign round vote actions preserve the ballot and score',()=>{
 const g=room();tickSocial(g,start);
 for(let i=0;i<2000;i++){const input=[{kind:'vote',round:-i-1,targetId:'p0'},{kind:'vote',round:'0',targetId:'p0'},{kind:'vote',round:0,targetId:'<x>'},{kind:'vote',round:999,targetId:'p0'},{kind:'move',round:0,targetId:'p0'}][i%5];assert.throws(()=>actionSocial(g,'p0',input,start+100))}
 assert.equal(g.rounds[0].ballots.length,0);assert.equal(g.players[0].score,0);
});

import {createHash} from 'node:crypto';
test('v54 golden: 200 seeded legacy rooms × 4 rounds, unchanged snapshots and scores',()=>{
 const hash=createHash('sha256'),members=players.slice(0,3);
 for(let i=0;i<200;i++){
  const g=createSocial('vote',members,i,1000,61000,false,2);
  for(const r of g.rounds){
   tickSocial(g,r.at);hash.update(JSON.stringify(publicSocial(g,'p0',r.at)));
   for(let n=0;n<3;n++)if((i+r.round+n)%4!==0)actionSocial(g,'p'+n,{kind:'vote',round:r.round,targetId:'p'+((n+i+r.round)%3)},r.at+100+n*50);
   tickSocial(g,r.voteEnds);hash.update(JSON.stringify(publicSocial(g,'p1',r.voteEnds)));
  }
  tickSocial(g,g.endAt);hash.update(JSON.stringify(publicSocial(g,'p2',g.endAt)));
 }
 assert.equal(hash.digest('hex'),'2623f6edf224256e843b113e4f786854168e807440e9ba2fccd4731ff572400c');
});
test('full 12-seat room, 96 ballots and 8 recaps stays bounded; private choices and future prompts cannot leak',()=>{
 const g=room(12,'fiesta',8);
 let maxPublic=0;
 for(const q of g.rounds){
  tickSocial(g,q.at);for(const p of players)vote(g,p.id,p.id,q.at+100,q.round);
  const open=publicSocial(g,'p0',q.at+999);assert.ok(!Object.hasOwn(open.vote,'counts'));
  for(const future of g.rounds.slice(q.round+1))assert.ok(!JSON.stringify(open).includes(future.prompt));
  tickSocial(g,q.at+4000);
  const after=publicSocial(g,'p0',q.at+4000);assert.equal(after.vote.leaders.length,12);assert.ok(!('recap'in after));
  maxPublic=Math.max(maxPublic,JSON.stringify(after).length);
 }
 tickSocial(g,g.endAt);const final=publicSocial(g,'p0',g.endAt);assert.equal(final.recap.length,8);assert.ok(final.players.every(p=>p.id==='p0'?p.score===80:p.score===0));assert.ok(maxPublic<10000);assert.ok(JSON.stringify(final).length<15000);assert.ok(JSON.stringify(g).length<25000);
});
