import test from 'node:test';
import assert from 'node:assert/strict';
import {ODD_THEMES,ODD_LEVELS,oddBoard,oddHash,oddAccuracy,oddRank} from '../arcade/odd-puzzles.mjs';
import {oddArt,oddArtIds,oddArtLabel} from '../arcade/odd-art.mjs';
import {createSocial,actionSocial,tickSocial,publicSocial} from '../arcade/rush-social.mjs';
import {createMatch,addPlayer,begin,snapshot,gameAction,tick} from '../arcade/engine.mjs';
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs';
import {roomProgress} from '../arcade/progress.mjs';
import {normalizeOddStats,oddAchievementMedals} from '../arcade/odd-progress.mjs';
import {progressGameMedals,gameMedals} from '../arcade/levels.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';

const at=100_000,end=at+30_000,players=Array.from({length:30},(_,i)=>({id:'p'+i,name:'Jugador '+i}));
const odd=(seed=42,n=2,rules=3)=>createSocial('odd',players.slice(0,n),seed,at,end,n===1,rules);
const answer=b=>{let counts=new Map();b.tiles.forEach(t=>counts.set(t,(counts.get(t)||0)+1));assert.equal(counts.size,2);assert.equal([...counts.values()].filter(n=>n===1).length,1);return b.tiles.findIndex(t=>counts.get(t)===1)};
const input=(s,index=answer(s.board))=>({kind:'pick',board:s.board.board,index,attempt:s.my.attempt});
function hit(g,id,now,index){const s=publicSocial(g,id,now);return actionSocial(g,id,input(s,index),now)}
test('v3 has 128 distinct accessible original SVG symbols and no external assets',()=>{
 assert.equal(ODD_THEMES.length,8);assert.equal(oddArtIds.length,128);
 const art=oddArtIds.map(oddArt);assert.equal(new Set(art).size,128);
 for(const id of oddArtIds){const svg=oddArt(id);assert.ok(svg.startsWith('<svg viewBox="0 0 72 72"'));assert.match(svg,/aria-hidden="true"/);assert.ok(svg.includes('</svg>'));assert.doesNotMatch(svg,/<(?:image|script|foreignObject|text|use)\b|href=|javascript:/i);assert.ok(oddArtLabel(id)&&oddArtLabel(id)!==id);assert.equal(oddArt(id),svg);}
 assert.equal(oddArt('<script>'),'');
});
test('400 seeded series × 64 puzzles: exactly one outlier, all 64 pairs without repeats, balanced cells',()=>{
 for(let seed=1;seed<=400;seed++){
  const pairs=new Set(),themes=new Set(),positions=new Set(),h=oddHash(seed);let past=null,pastTheme=null;
  for(let i=0;i<64;i++){const b=oddBoard(h,i),target=answer(b);
   assert.equal(target,b.answer);assert.equal(b.size,ODD_LEVELS[b.level].size);assert.equal(b.tiles.length,b.size*b.size);
   assert.equal(b.bonus,(i+1)%5===0);if(past&&past.size===b.size)assert.notEqual(past.answer,target);
   assert.notEqual(pastTheme,b.theme);pastTheme=b.theme;
   const pair=[...new Set(b.tiles)].sort().join('|');assert.ok(!pairs.has(pair));pairs.add(pair);themes.add(b.theme);
   if(i%8===7){assert.equal(themes.size,8);themes.clear()}
   if(i>=12&&i<48){assert.ok(!positions.has(target));positions.add(target)}
   past=b;
  }
  assert.equal(positions.size,36);assert.equal(pairs.size,64);
 }
});
test('position and pair decks reshuffle after exhaustion, with no adjacent repeats across deck boundaries',()=>{
 for(let seed=0;seed<100;seed++){
  const h=oddHash(seed),pos1=[],pos2=[],pos3=[],themes=new Map();let prev=null;
  for(let n=0;n<125;n++){const b=oddBoard(h,n);if(n>=12&&n<48)pos1.push(b.answer);else if(n>=48&&n<84)pos2.push(b.answer);else if(n>=84&&n<120)pos3.push(b.answer);
   if(prev&&prev.size===b.size)assert.notEqual(prev.answer,b.answer);prev=b;
   const p=[...new Set(b.tiles)].sort().join('|'),old=themes.get(b.theme);assert.notEqual(old,p);themes.set(b.theme,p);
  }
  for(const a of [pos1,pos2,pos3])assert.equal(new Set(a).size,36);
  assert.notDeepEqual(pos1,pos2);assert.notDeepEqual(pos2,pos3);
 }
});
test('location distribution across 2400 seeds is not biased to a corner or first answer',()=>{
 const counts=Array(9).fill(0);
 for(let s=0;s<2400;s++)counts[oddBoard(oddHash(s),0).answer]++;
 for(const n of counts)assert.ok(Math.abs(n-2400/9)<75,counts.join(','));
});
test('v3 time, cooldown, stale board and duplicate receipt checks do not mutate state',()=>{
 const game=odd(),s=publicSocial(game,'p0',at),i=answer(s.board),bad=(i+1)%s.board.tiles.length;
 assert.equal(publicSocial(game,'p0',at-1).board,null);
 assert.throws(()=>actionSocial(game,'p0',input(s),at-1),/activa/);
 assert.throws(()=>actionSocial(game,'p0',{...input(s),attempt:null},at),/procesada/);const missing=input(s);delete missing.attempt;assert.throws(()=>actionSocial(game,'p0',missing,at),/Actualiza GameQuiz/);
 assert.throws(()=>actionSocial(game,'p0',{...input(s),index:-1},at),/no existe/);
 hit(game,'p0',at,bad);const next=publicSocial(game,'p0',at);
 assert.equal(next.my.last.points,0);assert.equal(next.my.attempt,1);assert.equal(next.my.stats.accuracy,0);
 assert.deepEqual(next.my.misses,[bad]);assert.equal(game.players[0].wrong,1);
 assert.throws(()=>actionSocial(game,'p0',input(s,bad),at+800),/procesada/);
 assert.throws(()=>hit(game,'p0',at+200,i),/Espera/);
 assert.throws(()=>hit(game,'p0',at+650,bad),/descartaste/);
 hit(game,'p0',at+650,i);let later=publicSocial(game,'p0',at+650);
 assert.equal(later.my.stats.accuracy,50);assert.equal(later.my.stats.cleanBoards,0);assert.deepEqual(later.my.misses,[]);assert.equal(later.my.attempt,2);assert.equal(later.board.board,1);
 assert.throws(()=>actionSocial(game,'p0',input(next,i),at+950),/cambió/);
 assert.throws(()=>hit(game,'p0',at+651,answer(later.board)),/Espera/);
 assert.equal(game.players[0].score,100);
 assert.throws(()=>actionSocial(game,'p0',input(later),end),/activa/);tickSocial(game,end);assert.equal(publicSocial(game,'p0',end).board,null);
});
test('privacy and serialization: private attempts, misses and exact pace cannot be inferred from rival payload',()=>{
 let game=odd(),a=publicSocial(game,'p0',at),b=publicSocial(game,'p1',at);
 assert.deepEqual(a.board,b.board);const miss=(answer(a.board)+1)%9;
 hit(game,'p0',at,miss);
 const others=publicSocial(game,'p1',at+1);
 assert.equal(others.my.attempt,0);assert.deepEqual(others.my.misses,[]);
 for(const p of others.players){assert.ok(!('misses' in p)&&!('boardAt' in p)&&!('themes' in p)&&!('attempt' in p)&&!('fastestMs' in p));}
 assert.ok(!('seed' in others)&&!('answer' in others.board));
 game=JSON.parse(JSON.stringify(game));const mine=publicSocial(game,'p0',at+1);
 assert.deepEqual(mine.my.misses,[miss]);assert.equal(mine.my.attempt,1);mine.my.misses.push(99);assert.deepEqual(game.players[0].misses,[miss]);
});
test('30 simultaneous players get the same series; equal performance gives shared first place',()=>{
 const g=odd(77,30);let t=at;
 for(let n=0;n<16;n++){
  const base=publicSocial(g,'p0',t).board,idx=answer(base);
  for(const p of players){const s=publicSocial(g,p.id,t);assert.deepEqual(s.board,base);actionSocial(g,p.id,input(s,idx),t)}
  t+=450;
 }
 assert.equal(new Set(g.players.map(p=>p.score)).size,1);assert.equal(g.players[0].correct,16);assert.equal(g.players[0].bonusCorrect,3);assert.equal(g.players[0].cleanBoards,16);assert.equal(g.players[0].themes.length,8);
 const last=g.players[29];last.left=true;
 assert.throws(()=>actionSocial(g,last.id,{kind:'pick',board:16,index:0,attempt:16},t),/inválida/);
 tickSocial(g,end);assert.equal(g.winners.length,29);assert.equal(oddRank(g.players,'p0'),1);
 assert.equal(oddRank(g.players,'p29'),null);assert.equal(oddRank(g.players,'missing'),null);
});
test('v1/v2 old links and active boards remain exactly reproducible, v3 is default and round-trips',()=>{
 const root='https://example.com/?room=SECRET&token=PRIVATE';
 for(const v of [1,2,3]){
  const room=createMatch({code:'SOLO',seed:113,settings:{mode:'odd',rushVersion:v}});addPlayer(room,players[0],at);begin(room,at);
  const s=snapshot(room,'p0',at+3000);
  assert.equal(room.rush.socialVersion,v);
  const u=challengeURL(root,'odd',s,555);assert.ok(!u.includes('SECRET')&&!u.includes('PRIVATE'));
  // snapshot lacks private seed? The local challenge producer passes the actual local room seed.
  const from=challengeURL(root,'odd',{...s,seed:room.seed},555),p=parseChallenge(from);
  assert.equal(p.config.rushVersion,v);assert.equal(p.config.challengeSeed,113);
  const replay=createMatch({code:'SOLO',seed:p.config.challengeSeed,settings:p.config});addPlayer(replay,players[0],at);begin(replay,at);
  assert.deepEqual(snapshot(replay,'p0',at+3000).rush.board,s.rush.board);
  if(v===1){assert.equal(s.rush.board.theme,'emoji');assert.equal(s.rush.oddRules,1);}
  if(v===2)assert.equal(s.rush.oddRules,2);
  if(v===3)assert.equal(s.rush.oddRules,3);
  const legacy=JSON.parse(JSON.stringify(room.rush));assert.deepEqual(publicSocial(legacy,'p0',at+3000).board,s.rush.board);
 }
 const r=createMatch({code:'SOLO',seed:42,settings:{mode:'odd'}});addPlayer(r,players[0],at);begin(r,at);assert.equal(r.rush.socialVersion,3);
 assert.equal(parseChallenge('https://example.com/?juego=cross&serie=42&marca=20&reglas=3').config.rushVersion,3);
});
test('odd progress records bounded private metrics, four medals, no list of individual boards in public profile',()=>{
 const room=createMatch({code:'SOLO',seed:42,settings:{mode:'odd'}});addPlayer(room,players[0],at);begin(room,at);
 for(let n=0;n<16;n++){const t=at+3000+n*500,s=snapshot(room,'p0',t);gameAction(room,room.players[0],{type:'rush',roundId:s.rush.roundId,input:input(s.rush)},t)}
 tick(room,at+33000);const s=snapshot(room,'p0',at+33000),row=roomProgress(s,at+33001);
 assert.ok(row.completed);assert.equal(row.oddStats.correct,16);assert.equal(row.oddStats.bonus,3);assert.equal(row.oddStats.accuracy,100);assert.equal(row.total,16);
 assert.equal(oddAchievementMedals(progressGameMedals([row])[0]).length,4);
 assert.equal(gameMedals(progressGameMedals([row])[0]).filter(m=>m.name.includes('·')).length>=4,true);
 const malformed=normalizeOddStats({...row.oddStats,correct:999,wrong:999,streak:999,bonus:999,clean:999,themes:['orbit','secret','orbit'],secret:'PRIVATE'});
 assert.equal(malformed.correct,125);assert.equal(malformed.wrong,47);assert.equal(malformed.bonus,25);assert.deepEqual(malformed.themes,['orbit']);assert.ok(!('secret' in malformed));
 const merged=mergeProfileRows([],[{...row,oddStats:{...row.oddStats,secret:'PRIVATE'}}],at+33001);assert.ok(!JSON.stringify(merged).includes('PRIVATE'));
 const pub=profileSummary(merged,true).bestGames[0];assert.equal(pub.oddFamilyCount,8);assert.equal(pub.oddBestAccuracy,100);assert.ok(!('oddStats'in pub)&&!('oddFamilies'in pub));
 const old={...row};delete old.oddStats;assert.deepEqual(mergeCloudRows([old],merged)[0].oddStats,row.oddStats);
 assert.equal(oddAccuracy(0,0),null);assert.equal(oddAccuracy(2,1),67);
});

import {createGameServer} from '../server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';

async function group30(call,label){
 const host=await call('create',{name:label+' A',settings:{mode:'odd'}},null,201),group=[host];
 for(let i=1;i<30;i++)group.push(await call('join',{name:label+' '+i,code:host.state.code}));
 await call('join',{name:'Extra',code:host.state.code},null,400);
 for(const p of group.slice(1))await call('action',{type:'ready',ready:true},p.token);
 return {host,group,first:(await call('action',{type:'start'},host.token)).state};
}
test('Node 30-client room scores concurrently, reconnects private discard, and equal scores share rank',async t=>{
 let now=at;const app=createGameServer({clock:()=>now});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.server.address().port+'/api/';
 async function call(path,body,token,status=200){const res=await fetch(base+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 const {host,group,first}=await group30(call,'Odd HTTP'),rid=first.rush.roundId;
 assert.equal(first.rush.oddRules,3);now=first.rush.startAt+100;
 const current=(await call('state',null,host.token)).state.rush;
 const reply=await Promise.all(group.map(p=>call('action',{type:'rush',roundId:rid,input:{...input(current),score:999999,at:1}},p.token)));
 assert.ok(reply.every(r=>r.state.rush.my.attempt===1&&r.state.rush.board.board===1&&r.state.rush.players.find(x=>x.id===r.state.me).score===100));
 await call('action',{type:'rush',roundId:rid,input:input(current)},host.token,400);
 now+=700;
 const one=(await call('state',null,host.token)).state.rush,wrong=(answer(one.board)+1)%one.board.tiles.length;
 const error=(await call('action',{type:'rush',roundId:rid,input:input(one,wrong)},host.token)).state.rush;
 assert.deepEqual(error.my.misses,[wrong]);assert.equal(error.my.stats.accuracy,50);
 const anon=(await call('state',null,group[7].token)).state.rush;
 assert.deepEqual(anon.my.misses,[]);assert.equal(anon.my.attempt,1);
 const reconnect=(await call('state',null,host.token)).state.rush;assert.deepEqual(reconnect.my.misses,[wrong]);assert.equal(reconnect.my.attempt,2);
 now+=700;await call('action',{type:'rush',roundId:rid,input:input(reconnect,wrong)},host.token,400);
 const hostFinal=(await call('action',{type:'rush',roundId:rid,input:input(reconnect)},host.token)).state.rush;assert.equal(hostFinal.players.find(p=>p.id===host.state.me).score,160);
 // Other clients are left on one answer, the host remains the only leader.
 await call('action',{type:'leave'},group.at(-1).token);await call('state',null,group.at(-1).token,401);
 now=first.rush.endAt+2;await new Promise(r=>setTimeout(r,250));
 const results=await Promise.all(group.slice(0,-1).map(p=>call('state',null,p.token)));
 assert.ok(results.every(r=>r.state.phase==='results'));assert.deepEqual(results[0].state.rush.ranking,results[17].state.rush.ranking);assert.deepEqual(results[0].state.rush.winners,[host.state.me]);
 assert.equal(oddRank(results[0].state.rush.ranking,group[1].state.me),2);assert.equal(oddRank(results[0].state.rush.ranking,group[2].state.me),2);
 await call('action',{type:'replay'},group[1].token,403);const lobby=(await call('action',{type:'replay'},host.token)).state;assert.equal(lobby.phase,'lobby');assert.equal(lobby.rush,null);
});
test('D1 30 simultaneous picks, trusted CAS receipt, no private stats leak, and round expiry',async()=>{
 const sql=new DatabaseSync(':memory:');try{
 for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
 let now=at,force=false,retries=0;
 const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>{if(force&&query.startsWith('UPDATE game_rooms SET revision')){force=false;retries++;now+=900;return {meta:{changes:0}}}return {meta:st.run(...args)}}}}}}};
 async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.88',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 const {host,group,first}=await group30(call,'Odd D1'),rid=first.rush.roundId;
 now=first.rush.startAt+100;const start=(await call('state',null,host.token)).state.rush;
 const replies=await Promise.all(group.map(p=>call('action',{type:'rush',roundId:rid,input:input(start)},p.token)));
 assert.ok(replies.every(r=>r.state.rush.board.board===1&&r.state.rush.my.attempt===1));
 now+=400;const read=(await call('state',null,host.token)).state.rush,receipt=now;
 force=true;const outcome=await call('action',{type:'rush',roundId:rid,input:{...input(read),stamp:now-12345}},host.token);
 assert.equal(retries,1);assert.equal(outcome.state.rush.my.last.at,receipt);assert.equal(outcome.state.rush.my.readyAt,receipt+240);assert.equal(outcome.state.rush.my.attempt,2);
 const enemy=(await call('state',null,group[1].token)).state.rush;
 assert.equal(enemy.my.attempt,1);assert.equal(enemy.board.board,1);assert.ok(enemy.players.every(p=>!Object.hasOwn(p,'attempt')&&!Object.hasOwn(p,'themes')));
 await call('action',{type:'rush',roundId:rid,input:input(read)},host.token,400);
 now=first.rush.endAt+1;
 await call('action',{type:'rush',roundId:rid,input:input(outcome.state.rush)},host.token,400);
 const a=(await call('state',null,host.token)).state,b=(await call('state',null,group[1].token)).state;assert.equal(a.phase,'results');assert.deepEqual(a.rush.ranking,b.rush.ranking);assert.equal(a.rush.my.attempt,2);assert.equal(b.rush.my.attempt,1);
 assert.deepEqual(a.rush.winners,[host.state.me]);assert.ok(JSON.stringify(a.rush).length<20000);
 }finally{sql.close()}
});
test('125 maximum possible correct picks bound serialized match: 30 clients do not accumulate history',()=>{
 const g=odd(42,30);for(let n=0,t=at;t<end;n++,t+=240){const b=publicSocial(g,'p0',t);for(const p of players)actionSocial(g,p.id,input(b),t)}
 tickSocial(g,end);assert.equal(g.players[0].correct,125);assert.equal(g.winners.length,30);assert.ok(JSON.stringify(g).length<30000);assert.ok(JSON.stringify(publicSocial(g,'p3',end)).length<16000);
});

import {createHash} from 'node:crypto';
test('v53 legacy golden digest: 60 seeds × 24 puzzles × 2 versions, scores and misses exact',()=>{
 function fixture(v){const h=createHash('sha256');for(let seed=1;seed<=60;seed++){
  const g=createSocial('odd',[{id:'p',name:'QA'}],seed,1000,31000,true,v);let t=1100;
  for(let i=0;i<24;i++){const s=publicSocial(g,'p',t),b=s.board,ans=answer(b);h.update(JSON.stringify(b));
   if(i%4===2){actionSocial(g,'p',{kind:'pick',board:i,index:(ans+1)%b.tiles.length},t);t+=660;h.update(JSON.stringify(publicSocial(g,'p',t).my.last));}
   actionSocial(g,'p',{kind:'pick',board:i,index:ans},t);t+=200;h.update(JSON.stringify(publicSocial(g,'p',t).my.last));
  }h.update(String(g.players[0].score));
 }return h.digest('hex')}
 assert.equal(fixture(1),'1b64f3803e17825574bf4f691095186a9b91440b68f17956b70590457e01ea8a');
 assert.equal(fixture(2),'a9791dcd77f84237a120bb70f29bcbf5747d1341098058a14335dbb7eb6ae69e');
});
test('zero-score online round does not manufacture a winner, even after wrong answers and departure',()=>{
 const g=odd(42,3),b=publicSocial(g,'p0',at).board,wrong=(answer(b)+1)%b.tiles.length;
 for(const p of g.players)hit(g,p.id,at,wrong);
 g.players[2].left=true;tickSocial(g,end);
 assert.deepEqual(g.winners,[]);assert.ok(g.players.every(p=>p.score===0));assert.equal(publicSocial(g,'p0',end).my.stats.accuracy,0);
});

test('D1 deployment migration keeps an already-started v2 room playable with the old request shape',async()=>{
 const sql=new DatabaseSync(':memory:');try{
 for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
 const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>({meta:st.run(...args)})}}}}};
 let now=at;
 async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.90',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 const a=await call('create',{name:'Odd antigua A',settings:{mode:'odd'}},null,201),b=await call('join',{name:'Odd antigua B',code:a.state.code});
 await call('action',{type:'ready',ready:true},b.token);const started=(await call('action',{type:'start'},a.token)).state,code=a.state.code;
 // Emulate the exact persisted pre-upgrade state from the v2 constructor.
 const stored=JSON.parse(sql.prepare('SELECT payload FROM game_rooms WHERE code=?').get(code).payload);
 const old=createSocial('odd',stored.players,stored.seed,stored.rush.startAt,stored.rush.endAt,false,2);old.roundId=stored.rush.roundId;stored.rush=old;
 sql.prepare('UPDATE game_rooms SET payload=? WHERE code=?').run(JSON.stringify(stored),code);
 now=started.rush.startAt+100;const legacy=(await call('state',null,a.token)).state;
 assert.equal(legacy.rush.oddRules,2);assert.equal(legacy.rush.my.attempt,undefined);
 const move={type:'rush',roundId:legacy.rush.roundId,input:{kind:'pick',board:legacy.rush.board.board,index:answer(legacy.rush.board)}};
 const same=await Promise.all([call('action',move,a.token),call('action',move,b.token)]);
 assert.ok(same.every(r=>r.state.rush.oddRules===2&&r.state.rush.players.find(p=>p.id===r.state.me).score===100));
 now=started.rush.endAt+5;const done=(await call('state',null,a.token)).state;
 assert.equal(done.phase,'results');assert.equal(done.rush.winners.length,2);
 await call('action',{type:'replay'},a.token);await call('action',{type:'ready',ready:true},b.token);
 const newRound=(await call('action',{type:'start'},a.token)).state;assert.equal(newRound.rush.oddRules,3);assert.equal(newRound.rush.my.attempt,0);
 }finally{sql.close()}
});

test('2000 malformed or stale modern picks never award points, alter attempts or reveal future pieces',()=>{
 const game=odd(111),stable=publicSocial(game,'p0',at),right=answer(stable.board);
 for(let i=0;i<2000;i++){
  const cases=[{kind:'pick',board:'0',index:right,attempt:0},{kind:'pick',board:0,index:'0',attempt:0},{kind:'pick',board:0,index:-1-i,attempt:0},{kind:'pick',board:0,index:right,attempt:i+1},{kind:'other',board:0,index:right,attempt:0},{kind:'pick',board:99+i,index:right,attempt:0},{kind:'pick',board:0,index:NaN,attempt:0},{kind:'pick',board:0,index:right,attempt:null}];
  assert.throws(()=>actionSocial(game,'p0',cases[i%cases.length],at+Math.min(i,100)));
 }
 const after=publicSocial(game,'p0',at+200);assert.deepEqual(after.board,stable.board);assert.equal(after.my.attempt,0);assert.equal(game.players[0].score,0);assert.equal(game.players[0].wrong,0);
 hit(game,'p0',at+250,right);assert.equal(game.players[0].correct,1);assert.equal(game.players[0].score,100);
});
