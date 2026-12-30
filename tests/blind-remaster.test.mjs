import test from 'node:test';import assert from 'node:assert/strict'
import {createMatch,addPlayer,begin,tick,snapshot,gameAction,playerLeft,pauseAction} from '../arcade/engine.mjs'
import {blindBank,blindNormalize,blindPromptsV2,blindMetrics,BLIND_RULES} from '../arcade/blind-content.mjs'
import {BLIND_RACE_MS,BLIND_ROUND_MS} from '../arcade/blind.mjs'
import {blindStatsOf,normalizeBlindStats,accumulateBlindStats,blindAchievementMedals,blindPersonalRecords} from '../arcade/blind-progress.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs'
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const room=(variant='rounds',count=2,difficulty='normal',version=2,seed=123)=>{const r=createMatch({code:count===1?'SOLO':'TESTX',seed,settings:{mode:'blind',blindVariant:variant,blindDifficulty:difficulty,blindVersion:version}});for(let i=0;i<count;i++)addPlayer(r,{id:'p'+i,name:'Jugador '+i},1000);begin(r,1000);return r}
const answer=(r,i,now,val,round)=>{const p=r.players.find(x=>x.id==='p'+i),q=snapshot(r,p.id,now).blind.question;return gameAction(r,p,{type:'blind',roundId:round??q?.id,value:val??q?.prompt},now)}
test('curated Spanish bank has diverse words and phrases at three difficulties; deterministic challenges remain unique',()=>{
 for(const d of ['easy','normal','hard']){const b=blindBank(d);assert.ok(b.words.length>=60&&b.phrases.length>=35);for(const w of [...b.words,...b.phrases])assert.match(blindNormalize(w),/^[a-zñ ]+$/);for(let seed=1;seed<=300;seed++){const a=blindPromptsV2(rng(seed),seed,d);assert.deepEqual(a,blindPromptsV2(rng(seed),seed,d));assert.equal(a.length,5);assert.equal(new Set(a.map(q=>q.prompt)).size,5);assert.equal(a.filter(q=>q.prompt.includes(' ')).length,2)}}
 assert.ok(blindBank('hard').words.reduce((n,s)=>n+s.length,0)/blindBank('hard').words.length>blindBank('easy').words.reduce((n,s)=>n+s.length,0)/blindBank('easy').words.length);
 assert.equal(blindNormalize('  NIÑO tomó CAFÉ  '),'niño tomo cafe');assert.notEqual(blindNormalize('año'),blindNormalize('ano'))
})
test('versioned challenge links reproduce the bank and difficulty while old links remain on legacy prompts',()=>{
 const r=room('race',1,'hard',2,123);const url=challengeURL('https://game.local/?room=ABCDE','blind',r,1234),parsed=parseChallenge(url);
 assert.equal(parsed.config.blindVersion,2);assert.equal(parsed.config.blindDifficulty,'hard');assert.equal(parsed.config.challengeSeed,123);assert.equal(parsed.config.target,1234);
 const old=parseChallenge('https://game.local/?juego=blind&serie=123&marca=1000&blindVariant=race');assert.equal(old.config.blindVersion,1);
 const legacy=room('race',1,'normal',1,123);assert.equal(legacy.blind.rules,1);assert.ok(legacy.rounds[0].id.includes('-blind-')&&!legacy.rounds[0].id.includes('-blind-v2-'));
 const online=room('race',2);const invite=new URL(challengeURL('https://game.local/?room=ABCDE','blind',online,2000));assert.equal(invite.searchParams.has('marca'),false);assert.equal(invite.searchParams.has('room'),false)
})
test('temporary disconnection does not silently skip an unfinished challenge; explicit leave allows next round',()=>{
 const r=room();r.players[1].connected=false;answer(r,0,r.startedAt+1000);assert.equal(r.index,0);r.players[1].connected=true;answer(r,1,r.startedAt+2000);assert.equal(r.index,1);
 const t=r.blind.roundAt+1000;r.players=r.players.filter(p=>p.id!=='p1');playerLeft(r,t);answer(r,0,t);assert.equal(r.index,2)
})
test('blind v2 group pause freezes timing and previously finished racers keep their exact elapsed',()=>{
 const r=room('race',2),begin=r.startedAt;for(let i=0;i<5;i++)answer(r,0,begin+500*(i+1));const old=snapshot(r,'p0').blind.board[0].elapsed;
 pauseAction(r,r.players[1],{type:'pause'},begin+3000);assert.ok(r.pause);assert.throws(()=>answer(r,1,begin+3100),/pausada/);const original=r.deadline;tick(r,begin+3500);assert.equal(r.deadline,original);
 pauseAction(r,r.players[1],{type:'resume'},begin+4000);tick(r,begin+6999);assert.ok(r.pause);tick(r,begin+7000);assert.equal(r.pause,null);assert.equal(r.deadline,original+4000);assert.equal(snapshot(r,'p0').blind.board[0].elapsed,old);assert.throws(()=>pauseAction(r,r.players[1],{type:'pause'},begin+7100),/Ya usaste/)
})
test('same exact finishing time is a neutral race tie and no artificial winner if nobody reaches meta',()=>{
 const r=room('race',2),t=r.startedAt;for(let i=0;i<5;i++){const now=t+500*(i+1);answer(r,0,now);answer(r,1,now)}
 const a=snapshot(r,'p0'),b=snapshot(r,'p1');assert.equal(a.phase,'results');assert.ok(a.blind.board.every(x=>x.rank===1));assert.equal(blindStatsOf(a).win,null);assert.equal(roomProgress(b).win,null);
 const q=room('race',2);answer(q,0,q.startedAt+500);tick(q,q.deadline);const state=snapshot(q,'p0');assert.equal(state.blind.board[0].finish,0);assert.equal(state.blind.rows.length,5);assert.equal(roomProgress(state).win,null);assert.equal(roomProgress(snapshot(q,'p1')),null)
})
test('idle timeouts do not award a result; actual wrong attempts and accuracy remain honest',()=>{
 const r=room('rounds',1);for(let i=0;i<5;i++)tick(r,r.deadline);assert.equal(r.phase,'results');assert.equal(roomProgress(snapshot(r,'p0')),null);
 const q=room('race',1);answer(q,0,q.startedAt+600,'zxzxzx');answer(q,0,q.startedAt+1000);tick(q,q.deadline);const s=snapshot(q,'p0'),g=blindStatsOf(s);assert.ok(g);assert.equal(g.correct,1);assert.equal(g.mistakes,1);assert.equal(g.accuracy,50);assert.equal(g.activeMs,180000);assert.equal(g.times.length,1);assert.equal(roomProgress(s).score,g.points)
})
test('profile stats recompute points, accuracy and WPM, never accept raw prompts or forged counters',()=>{
 const r=room('race',1,'easy');for(let i=0;i<5;i++)answer(r,0,r.startedAt+1000*(i+1));const s=blindStatsOf(snapshot(r,'p0'));assert.ok(s);assert.equal(s.correct,5);assert.equal(s.accuracy,100);assert.equal(s.activeMs,5000);assert.equal(s.win,true);
 assert.equal(normalizeBlindStats({...s,points:99999}),null);assert.equal(normalizeBlindStats({...s,times:[0]}),null);assert.equal(normalizeBlindStats({...s,activeMs:1}),null);const a=normalizeBlindStats({...s,wpm:99999,prompt:'privado'});assert.equal(a.wpm,s.wpm);assert.equal(a.prompt,undefined);
 const summary=accumulateBlindStats({mode:'blind'},{completed:true,blindStats:s});assert.equal(summary.blindPerfect,1);assert.ok(blindAchievementMedals(summary).some(m=>m.name.includes('perfecto')))
})
test('thirty typists receive the same seed prompts and race ranks are stable across all finishers',()=>{
 const r=room('race',30,'normal'),t=r.startedAt;
 for(let i=0;i<30;i++)assert.equal(snapshot(r,'p'+i).blind.question.prompt,r.rounds[0].prompt);
 for(let step=0;step<5;step++)for(let i=0;i<30;i++)answer(r,i,t+500*(step+1)+i);
 assert.equal(r.phase,'results');const board=snapshot(r,'p0').blind.board;assert.equal(board.length,30);assert.deepEqual(board.map(b=>b.rank),Array.from({length:30},(_,i)=>i+1));assert.equal(board[0].id,'p0');assert.ok(board.every(b=>b.correct===5))
})

test('round competition with actual wrong attempts but zero correct is neutral',()=>{
 const r=room('rounds',2);answer(r,0,r.startedAt+600,'zxzxzx');answer(r,1,r.startedAt+700,'zzzzzz');for(let i=0;i<5;i++)tick(r,r.deadline);assert.equal(r.phase,'results');
 for(const id of ['p0','p1']){const state=snapshot(r,id);assert.equal(blindStatsOf(state).win,null);assert.equal(roomProgress(state).win,null)}
});
test('round prompts do not appear in public snapshot until synchronized start',()=>{
 const r=room('rounds',2),at=r.startedAt;
 const before=snapshot(r,'p0',at-1),hidden=before.blind.question;assert.equal(hidden,null);assert.equal(before.question,null);
 const seq=r.blind.seq;tick(r,at);assert.ok(r.blind.seq>seq);assert.equal(snapshot(r,'p0',at).blind.question.prompt,r.rounds[0].prompt);
 answer(r,0,at+800);answer(r,1,at+1000);assert.equal(snapshot(r,'p0',r.blind.roundAt-1).blind.question,null);
 const old=r.blind.seq;tick(r,r.blind.roundAt);assert.ok(r.blind.seq>old);assert.equal(snapshot(r,'p0',r.blind.roundAt).blind.question.prompt,r.rounds[1].prompt);
 const legacy=room('rounds',2,'normal',1);assert.ok(snapshot(legacy,'p0',legacy.startedAt-1).blind.question);
});
test('personal scores only compare matching version, difficulty, game and mode',()=>{
 const r=room('race',1,'easy');for(let i=0;i<5;i++)answer(r,0,r.startedAt+1000*(i+1));
 const stats=blindStatsOf(snapshot(r,'p0'));const base={mode:'blind',completed:true,kind:'solo',score:stats.points,blindStats:stats};
 const saved=blindPersonalRecords([base,{...base,kind:'online'}, {...base,blindStats:{...stats,variant:'rounds'}},{...base,blindStats:{...stats,difficulty:'hard'}},{...base,mode:'trivia'},{...base,cup:true},{...base,blindStats:undefined}], 'race','easy');
 assert.equal(saved.solo.played,1);assert.equal(saved.online.played,1);assert.equal(saved.solo.points,stats.points);assert.equal(saved.solo.wpm,stats.wpm);
 assert.deepEqual(blindPersonalRecords([base],'rounds','normal'),{solo:null,online:null});
});
test('rate limiting applies to retries for the same prompt, not the next correctly advanced word',()=>{
 const r=room('race',1);const at=r.startedAt+1000;answer(r,0,at,'zzzzzz');assert.throws(()=>answer(r,0,at+100),/Espera un instante/);
 answer(r,0,at+350);answer(r,0,at+400);assert.equal(r.blind.lanes.p0.correct,2);
});
test('online v2 prompt IDs and match identity never expose the underlying deterministic bank seed',()=>{
 const r=room('race',2,'hard',2,135791357),r2=room('race',2,'hard',2,135791357);
 assert.deepEqual(r.rounds.map(q=>q.prompt),r2.rounds.map(q=>q.prompt));assert.notEqual(r.rounds[0].id,r2.rounds[0].id);
 assert.match(r.rounds[0].id,/^br2-[a-f0-9]{32}-0$/);
 for(const now of [r.startedAt-1,r.startedAt,r.startedAt+100]){const state=snapshot(r,'p0',now);assert.doesNotMatch(state.matchId,/135791357/);if(state.blind.question)assert.doesNotMatch(state.blind.question.id,/135791357/);assert.equal(state.seed,undefined)}
 const solo=room('race',1,'hard',2,135791357);assert.equal(solo.rounds[0].id,'135791357-blind-v2-0');
});
