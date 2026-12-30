import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CRUCI_LEVEL_WORDS,CRUCI_KEY_ROWS,cruciNormalize,cruciLevels,cruciDisplayAnswer,cruciLayout,cruciBlank,cruciProgress,cruciSolved,cruciComplete,cruciSolvedCount,cruciDay,cruciDailyIndex,cruciSaved,cruciMergeSaved,cruciUnlocked,cruciStars,cruciStats,cruciScore,cruciSelect,cruciNextWord,cruciMoveCursor,cruciType,cruciDelete,cruciClear,cruciHint,cruciCheck,cruciSecret} from '../arcade/cruci-core.mjs';
import {normalizeCruciStats,cruciRow,cruciProgressDetail,cruciAchievementMedals,accumulateCruciStats,preferCruciRecord} from '../arcade/cruci-progress.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {progressGameMedals,gameMedals} from '../arcade/levels.mjs';
import {gameMedalsSection,publicHTML} from '../arcade/leaderboard.mjs';
import {upsertProgress,readProgress} from '../arcade/progress.mjs';
const data=JSON.parse(fs.readFileSync('data/cruci-chile.json','utf8')),levels=cruciLevels(data),l=levels[0];
function solve(l,p=cruciBlank(l)){for(let i=0;i<l.words.length;i++){cruciSelect(p,l,i,0);cruciType(p,l,l.words[i].answer)}p.completedAt=1000;return p}
test('40 levels, 254 unique words and all 20 original secret words preserve saved IDs',()=>{
 assert.equal(levels.length,40);assert.deepEqual(levels.slice(0,20).map(x=>x.secret),'CHILE CUECA COPIHUE HUASO CONDOR PUDU CHILOE ATACAMA VALDIVIA NERUDA MISTRAL EMPANADA HUMITA CURANTO SANTIAGO RAPANUI HUEMUL PEBRE VOLANTIN CHOCLO'.split(' '));
 const words=levels.flatMap(x=>x.words.map(w=>w.answer));assert.equal(words.length,254);assert.equal(new Set(words).size,254);assert.deepEqual(levels.map(x=>x.words.length),[...CRUCI_LEVEL_WORDS]);
 for(const lev of levels){const layout=cruciLayout(lev);assert.equal(lev.words.map(w=>w.answer[w.cross]).join(''),lev.secret);assert.ok(lev.words.every((w,i)=>layout.starts[i]+w.cross===layout.cross&&layout.starts[i]+w.answer.length<=layout.columns));assert.ok(layout.columns<=30);}
});
test('invalid data never renders wrong intersections, duplicates, missing IDs, or illegal answers',()=>{
 for(const mutate of [d=>d.levels[0].id=9,d=>d.levels[0].secret='NOPE',d=>d.levels[0].words[0].cross=99,d=>d.levels[0].words[0].answer='pÉuco',d=>{const w=d.levels[0].words[1];w.answer='PEUCO';w.cross=0;d.levels[0].secret='CPILE'}]){
  const x=structuredClone(data);mutate(x);assert.throws(()=>cruciLevels(x),/inválid/);
 }
});
test('Spanish accents, ñ, spaces, punctuation and mobile paste normalize without changing Ñ to N',()=>{
 assert.equal(cruciNormalize('  caÑón: ¡Sí! '),'CAÑONSI');assert.equal(cruciNormalize('ñ'), 'Ñ');assert.equal(cruciNormalize('~'), '');assert.equal(cruciNormalize('Valparaíso 21'),'VALPARAISO');
 assert.equal(CRUCI_KEY_ROWS.join('').length,27);assert.equal(new Set(CRUCI_KEY_ROWS.join('')).size,27);
});
test('old local state preserves partially solved rows, exact hints, and does not invent modern stats for finished levels',()=>{
 const raw={level:1,progress:{1:{guesses:l.words.map(w=>[...w.answer]),hints:2},2:{guesses:levels[1].words.map((w,i)=>i===0?['C','O']:[]),hints:1}}};
 const s=cruciSaved(raw,levels,[],'2026-12-30');assert.equal(s.level,1);assert.equal(s.progress[1].legacy,true);assert.equal(s.progress[1].hints,2);assert.equal(cruciStats(s.progress[1],l),null);
 assert.equal(s.progress[2].guesses[0].join(''),'CO');assert.equal(s.progress[2].hints,1);assert.ok(cruciUnlocked(s,levels,1));assert.equal(cruciUnlocked(s,levels,2),false);
});
test('invalid progress and impossible jumps are clamped; only correct valid hint locks survive',()=>{
 const p=cruciProgress({guesses:l.words.map(w=>[...w.answer]),locks:[[0,0,-1,200],[],[],[],[]],row:999,cell:999,elapsed:Infinity,hints:999999,checks:1,errors:999},l);
 assert.deepEqual(p.locks[0],[0]);assert.equal(p.row,4);assert.equal(p.cell,l.words[4].answer.length-1);assert.equal(p.hints,216);assert.equal(p.errors,1);assert.equal(p.elapsed,0);
 const s=cruciSaved({level:39,progress:{1:{guesses:[]}}},levels,[],'2026-12-30');assert.equal(s.level,0);assert.equal(cruciUnlocked(s,levels,39),false);
});
test('cursor editing and paste target exact cells instead of collapsing blank gaps',()=>{
 const p=cruciBlank(l);cruciSelect(p,l,0,2);cruciType(p,l,'ú');assert.deepEqual(p.guesses[0],['','','U','','']);assert.equal(p.cell,3);cruciType(p,l,'c');assert.equal(p.guesses[0][3],'C');cruciMoveCursor(p,l,-2);assert.equal(p.cell,2);cruciDelete(p,l,true);assert.equal(p.guesses[0][2],'');cruciSelect(p,l,0,0);cruciType(p,l,'PEÚCO');assert.ok(cruciSolved(p,l,0));
});
test('revealed letters are locked, kept through clear and paste; solved rows never change',()=>{
 const p=cruciBlank(l);cruciSelect(p,l,0,3);assert.ok(cruciHint(p,l));assert.deepEqual(p.locks[0],[3]);assert.equal(p.guesses[0][3],'C');cruciSelect(p,l,0,3);cruciType(p,l,'Z');assert.equal(p.guesses[0][3],'C');assert.equal(p.guesses[0][4],'Z');cruciClear(p,l);assert.deepEqual(p.guesses[0],['','','','C','']);cruciSelect(p,l,0,0);cruciType(p,l,l.words[0].answer);assert.ok(cruciSolved(p,l,0));assert.equal(cruciClear(p,l),false);assert.equal(cruciHint(p,l),false);assert.equal(cruciDelete(p,l),false);
});
test('checking incomplete rows does not penalize; wrong full rows give incorrect indices and count one check',()=>{
 const p=cruciBlank(l);assert.deepEqual(cruciCheck(p,l),{status:'empty',wrong:[]});assert.equal(p.checks,0);cruciType(p,l,'PEXCO');const r=cruciCheck(p,l);assert.equal(r.status,'wrong');assert.deepEqual(r.wrong,[2]);assert.equal(p.checks,1);assert.equal(p.errors,1);cruciSelect(p,l,0,2);cruciType(p,l,'U');assert.ok(cruciSolved(p,l,0));assert.equal(cruciCheck(p,l).status,'solved');assert.equal(p.checks,1);
});
test('all 40 journeys finish from exact supplied answers, vertical positions stay hidden until solved',()=>{
 for(const lev of levels){const p=cruciBlank(lev);assert.equal(cruciSecret(p,lev),'·'.repeat(lev.words.length));for(let i=0;i<lev.words.length;i++){cruciSelect(p,lev,i,0);assert.ok(cruciType(p,lev,lev.words[i].answer));assert.equal(cruciSolvedCount(p,lev),i+1);assert.equal(cruciSecret(p,lev),lev.secret.slice(0,i+1)+'·'.repeat(lev.words.length-i-1));if(i<lev.words.length-1){cruciNextWord(p,lev);assert.equal(p.row,i+1)}}assert.ok(cruciComplete(p,lev));assert.equal(cruciStars(p),3);assert.equal(cruciStats(p,lev).words,lev.words.length)}
});
test('Chile date boundary and 40 consecutive daily rotations yield 40 distinct levels',()=>{
 assert.equal(cruciDay(new Date('2026-12-30T02:59:00Z')),'2026-12-29');assert.equal(cruciDay(new Date('2026-12-30T03:01:00Z')),'2026-12-30');
 const ids=new Set();for(let i=0;i<40;i++){const day=new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10);ids.add(cruciDailyIndex(day,40))}assert.equal(ids.size,40);
 const day='2026-12-30',id=cruciDailyIndex(day,40),s=cruciSaved({daily:{day,level:levels[id].id,progress:solve(levels[id])},dailyRecords:[{day,level:levels[id].id,stars:3,elapsed:12},{day,level:levels[id].id,stars:2,elapsed:13}]},levels,[],day);
 assert.ok(cruciComplete(s.daily.progress,levels[id]));assert.equal(s.dailyRecords.length,1);assert.equal(cruciSaved(s,levels,[],'2026-12-31').daily,null);
});
test('cloud recovery unlocks completed levels without transmitting draft guesses, and legacy unknown stars are not invented',()=>{
 const modern=cruciRow(1,l.words.length,0,cruciStats(solve(l),l),1000),legacy={id:'cruci-level:2',mode:'cruci',completed:true,total:5,date:2000};
 const s=cruciSaved({},levels,[modern,legacy],'2026-12-30');assert.ok(cruciComplete(s.progress[1],l));assert.ok(cruciComplete(s.progress[2],levels[1]));assert.equal(s.progress[1].legacy,false);assert.equal(s.progress[2].legacyUnknown,true);assert.ok(cruciUnlocked(s,levels,2));assert.equal(cruciUnlocked(s,levels,3),false);
 assert.equal(cruciSaved({},levels,[{...modern,total:999}], '2026-12-30').progress[1],undefined);
});
test('score is reproducible from verified shape, no arbitrary raw answers or claimed stars are retained',()=>{
 const p=solve(l);p.hints=1;p.checks=1;p.errors=1;p.elapsed=95;const st=cruciStats(p,l),n=normalizeCruciStats({...st,stars:999,score:99999,guesses:['PRIVADO'],answer:'PRIVADO'});assert.equal(n.stars,2);assert.equal(n.score,650);assert.equal(cruciScore(n),650);assert.equal(n.guesses,undefined);assert.equal(n.answer,undefined);assert.match(cruciProgressDetail(n),/1:35/);assert.equal(normalizeCruciStats({...st,errors:2}),null);assert.equal(normalizeCruciStats({...st,words:999}),null);assert.equal(normalizeCruciStats({...st,level:41}),null);
});
test('server and client dedupe a single level by ID, preserve earliest modern result and reject forged metadata',()=>{
 const p=solve(l),better=cruciRow(1,l.words.length,0,cruciStats(p,l),1000);p.hints=3;p.elapsed=55;const later=cruciRow(1,l.words.length,3,cruciStats(p,l),2000);
 assert.equal(preferCruciRecord(later,better),better);assert.equal(mergeCloudRows([better],[later])[0].cruciStats.stars,3);assert.equal(mergeProfileRows([later],[better],Date.now())[0].score,725);
 const malicious={...better,id:'cruci-level:2',cruciStats:{...better.cruciStats,score:999999,answer:'A'}};assert.equal(mergeProfileRows([],[malicious],Date.now()).length,0);
 const normalized=mergeProfileRows([],[{...better,score:9999,cruciStats:{...better.cruciStats,guess:'PRIVATE'}}],Date.now())[0];assert.equal(normalized.score,725);assert.equal(normalized.cruciStats.guess,undefined);
 const store={m:new Map(),get(k,d){return this.m.has(k)?this.m.get(k):d},set(k,v){this.m.set(k,v)}};
 assert.equal(upsertProgress(better,store).firstCompletion,true);assert.equal(upsertProgress({...better},store).firstCompletion,false);assert.equal(readProgress(store).length,1);
});
test('40 completed results award six clear medals and public aggregates never include draft answers',()=>{
 const rows=levels.map(x=>cruciRow(x.id,x.words.length,0,cruciStats(solve(x),x),1000+x.id));const cleaned=mergeProfileRows([],rows,Date.now()),s=profileSummary(cleaned,true),g=s.bestGames.find(x=>x.mode==='cruci');
 assert.equal(g.cruciLevels,40);assert.equal(g.cruciWords,254);assert.equal(g.cruciStars,120);assert.equal(g.cruciPerfect,40);assert.equal(g.wins,0);assert.equal(cruciAchievementMedals(g).length,6);assert.equal(g.cruciStats,undefined);
 const local=progressGameMedals(cleaned).find(x=>x.mode==='cruci');assert.equal(gameMedals(local).filter(x=>/Primer destino|Coleccionista de palabras|Ruta de diez niveles|Diez mapas perfectos|Mitad de Chile|Viaje completo/.test(x.name)).length,6);assert.match(gameMedalsSection([local]),/40\/40 niveles/);assert.match(publicHTML({name:'QA',summary:s}),/254 palabras/);
});

test('same-device concurrent tabs preserve completed levels and never let stale timers erase later letters',()=>{
 const base=cruciSaved({},levels,[],'2026-12-30'),a=structuredClone(base),b=structuredClone(base);
 a.progress[1]=solve(l);a.progress[1].completedAt=1000;a.progress[2]=cruciBlank(levels[1]);a.progress[2].editedAt=100;cruciType(a.progress[2],levels[1],'CO');a.progress[2].elapsed=10;
 b.progress[1]=cruciBlank(l);b.progress[1].editedAt=2000;b.progress[1].elapsed=99;b.progress[2]=cruciBlank(levels[1]);b.progress[2].editedAt=110;cruciType(b.progress[2],levels[1],'C');b.progress[2].elapsed=5;
 b.progress[3]=solve(levels[2]);b.progress[3].completedAt=1200;
 const merge=cruciMergeSaved(a,b,levels,'2026-12-30');assert.ok(cruciComplete(merge.progress[1],l));assert.ok(cruciComplete(merge.progress[3],levels[2]));assert.equal(merge.progress[2].guesses[0].join(''),'C');assert.equal(merge.progress[2].elapsed,10);assert.equal(merge.progress[2].editedAt,110);
 const again=cruciMergeSaved(b,merge,levels,'2026-12-30');assert.ok(cruciComplete(again.progress[1],l));assert.equal(again.progress[2].guesses[0].join(''),'C');
});

test('two tabs solving different rows merge solved clues and revealed cells without inflating completed time',()=>{
 const a=cruciSaved({},levels,[],'2026-12-30'),b=structuredClone(a),pa=cruciBlank(l),pb=cruciBlank(l);
 cruciSelect(pa,l,0,0);cruciType(pa,l,l.words[0].answer);cruciSelect(pa,l,2,2);cruciHint(pa,l);pa.editedAt=100;pa.elapsed=20;
 cruciSelect(pb,l,1,0);cruciType(pb,l,l.words[1].answer);cruciSelect(pb,l,3,0);pb.editedAt=110;pb.elapsed=30;
 a.progress[1]=pa;b.progress[1]=pb;
 const s=cruciMergeSaved(a,b,levels,'2026-12-30'),p=s.progress[1];assert.ok(cruciSolved(p,l,0));assert.ok(cruciSolved(p,l,1));assert.equal(p.guesses[2][2],l.words[2].answer[2]);assert.deepEqual(p.locks[2],[2]);assert.equal(p.hints,1);assert.equal(p.elapsed,30);
 const completed=solve(l);completed.elapsed=18;a.progress[1]=completed;pb.elapsed=500;const c=cruciMergeSaved(a,b,levels,'2026-12-30');assert.equal(c.progress[1].elapsed,18);
});

test('latest intentional level selection survives older background timer writes',()=>{
 const a=cruciSaved({},levels,[],'2026-12-30'),b=structuredClone(a);for(const s of [a,b]){s.progress[1]=solve(l);s.progress[2]=solve(levels[1])}
 a.level=1;a.selectedAt=100;b.level=2;b.selectedAt=200;
 assert.equal(cruciMergeSaved(a,b,levels,'2026-12-30').level,2);assert.equal(cruciMergeSaved(b,a,levels,'2026-12-30').level,2);
});

test('answer review restores spelling and accents without changing the actual grid answer',()=>{
 for(const lev of levels){assert.equal(cruciNormalize(cruciDisplayAnswer(lev.secret)),lev.secret);for(const w of lev.words)assert.equal(cruciNormalize(cruciDisplayAnswer(w.answer)),w.answer)}
 assert.equal(cruciDisplayAnswer('CHILOE'),'Chiloé');assert.equal(cruciDisplayAnswer('PINGUINO'),'pingüino');assert.equal(cruciDisplayAnswer('SANFERNANDO'),'San Fernando');assert.equal(cruciDisplayAnswer('RAIZ'),'raíz');
});
import {DatabaseSync} from 'node:sqlite';
import {profileAPI} from '../hosting/profiles.mjs';
test('D1 profile API syncs completed Cruci levels from two devices, dedupes records, and exposes only public aggregates',async t=>{
 const sql=new DatabaseSync(':memory:');for(const f of ['0001_game_profiles','0002_profile_names'])sql.exec(fs.readFileSync('drizzle/'+f+'.sql','utf8'));t.after(()=>sql.close());
 const db={prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}},now=1800000000000;
 const call=async(route,body,token,status=200,ip='192.0.2.121')=>{const req=new Request('https://game.local/api/profile/'+route,{method:body===undefined?'GET':'POST',headers:{'CF-Connecting-IP':ip,...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)}),r=await profileAPI(req,db,()=>now);assert.equal(r.status,status,await r.clone().text());return r.json()};
 const created=await call('create',{name:'Cruci QA',rows:[],shareProgress:true},undefined,201),token=created.credential;
 const a=cruciRow(1,5,0,cruciStats(solve(l),l),now-3000),b=cruciRow(2,5,0,cruciStats(solve(levels[1]),levels[1]),now-2000);
 await Promise.all([call('sync',{rows:[{...a,cruciStats:{...a.cruciStats,guesses:['PRIVATE ANSWERS']}}]},token,200),call('sync',{rows:[b]},token,200,'192.0.2.122')]);
 await call('sync',{rows:[{...a,score:999999,cruciStats:{...a.cruciStats,stars:999,score:999999}}]},token);
 const state=await call('state',undefined,token,200,'192.0.2.123');assert.equal(state.rows.length,2);assert.equal(state.summary.score,1450);assert.equal(state.summary.completed,2);assert.equal(state.rows.find(r=>r.id===a.id).cruciStats.guesses,undefined);assert.equal(state.summary.bestGames[0].cruciLevels,2);
 const restored=cruciSaved({},levels,state.rows,'2026-12-30');assert.ok(cruciComplete(restored.progress[1],l));assert.ok(cruciComplete(restored.progress[2],levels[1]));assert.ok(cruciUnlocked(restored,levels,2));const pub=await call('public?name=Cruci%20QA');assert.equal(pub.summary.bestGames[0].cruciWords,10);assert.equal(pub.rows,undefined);assert.ok(!JSON.stringify(pub).includes('PRIVATE ANSWERS'));assert.ok(!JSON.stringify(pub).includes('cruci-level:'));
 const rank=await call('leaderboard?mode=cruci');assert.equal(rank.players[0].score,1450);
});
test('12,000 deterministic mixed clue edits across 40 levels never corrupt cells, unlock hints or undo solved rows',()=>{
 let seed=0x1135661;const rand=n=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n};let edits=0;
 for(const lev of levels){let p=cruciBlank(lev);const solved=new Set();
  for(let j=0;j<300;j++){const row=rand(lev.words.length),w=lev.words[row];cruciSelect(p,lev,row,rand(w.answer.length));const locked=p.locks[row].slice();
   switch(rand(7)){case 0:cruciType(p,lev,'ABÑÉZ'[rand(5)]);break;case 1:cruciHint(p,lev);break;case 2:cruciClear(p,lev);break;case 3:cruciDelete(p,lev,!!rand(2));break;case 4:cruciCheck(p,lev);break;case 5:cruciMoveCursor(p,lev,rand(5)-2);break;case 6:cruciNextWord(p,lev,rand(2)?1:-1);break;}
   for(const i of locked)assert.equal(p.guesses[row][i],w.answer[i]);
   for(let i=0;i<lev.words.length;i++){assert.equal(p.guesses[i].length,lev.words[i].answer.length);assert.ok(p.guesses[i].every(v=>v===''||/^[A-ZÑ]$/.test(v)));assert.equal(new Set(p.locks[i]).size,p.locks[i].length);assert.ok(p.locks[i].every(k=>p.guesses[i][k]===lev.words[i].answer[k]));if(cruciSolved(p,lev,i))solved.add(i);if(solved.has(i))assert.ok(cruciSolved(p,lev,i));}
   if(j%20===0)p=cruciProgress(JSON.parse(JSON.stringify(p)),lev);edits++;
  }
 }
 assert.equal(edits,12000);
});

test('only the original 20 legacy levels can be recovered without statistics and they never claim new score',()=>{
 const legacy={id:'cruci-level:4',mode:'cruci',kind:'solo',completed:true,date:1000,total:5,score:999999,win:true,accuracy:true};
 const old=mergeProfileRows([],[legacy],Date.now())[0];assert.equal(old.score,0);assert.equal(old.win,null);assert.equal(old.accuracy,false);
 assert.equal(mergeProfileRows([],[{...legacy,id:'cruci-level:40',total:8}],Date.now()).length,0);assert.equal(cruciRow(40,8,0,null),null);assert.equal(cruciRow(1,5,0,{rules:2}),null);
});
