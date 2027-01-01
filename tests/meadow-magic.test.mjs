import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {meadowModes,meadowDifficulties,meadowFlowers,pollinators,petalCount,makeMeadow,meadowTask,startMemory,togglePetal,submitPetals,choosePollination,waterFlower,showMeadowHint,expireMeadow,nextMeadow,meadowResult,roundScore,meadowKey} from '../arcade/meadow-magic-core.mjs'
import {normalizeMeadowStats,meadowProgressFields,meadowProgressRow,meadowDetail,accumulateMeadowStats,meadowAchievementMedals} from '../arcade/meadow-magic-progress.mjs'
import {penaltyRandom,dayKey,seedForDay} from '../arcade/penalty-cup-core.mjs'
function correct(g,ms=0){
 const t=meadowTask(g)
 if(t.type==='petalos'){for(let i=0;i<t.target;i++)g=togglePetal(g,i);return submitPetals(g,ms)}
 if(t.type==='polinizacion')return choosePollination(g,t.target,ms)
 g=startMemory(g);for(const id of t.sequence)g=waterFlower(g,id,ms);return g
}
function perfect(mode='jardin',difficulty='normal',seed=123,ms=0){
 let g=makeMeadow(mode,difficulty,seed)
 while(!g.finished){g=correct(g,ms);assert.equal(g.stage,'feedback');g=nextMeadow(g)}
 return g
}
test('three modes, three difficulty levels, six distinct rounds and school',()=>{
 assert.equal(makeMeadow('escuela').rounds.length,3);assert.equal(makeMeadow('diario','experto').difficulty,'normal')
 assert.equal(makeMeadow('constructor','__proto__').mode,'jardin')
 for(const d of Object.keys(meadowDifficulties))for(let s=0;s<1000;s++){
  const g=makeMeadow('jardin',d,s);assert.equal(g.rounds.length,6)
  for(const type of ['petalos','polinizacion','riego'])assert.equal(g.rounds.filter(t=>t.type===type).length,2)
  for(let i=0;i<g.rounds.length;i++){
   const t=g.rounds[i];assert.ok(t.venue>=0&&t.venue<=2);if(i)assert.notEqual(t.type,g.rounds[i-1].type)
   if(t.type==='petalos'){assert.equal(t.n,meadowDifficulties[d].petals);assert.ok(t.target>0&&t.target<t.n)}
   if(t.type==='polinizacion'){assert.equal(new Set(t.choices).size,4);assert.ok(t.choices.includes(t.target));assert.ok(pollinators[t.animal])}
   if(t.type==='riego'){assert.equal(t.sequence.length,meadowDifficulties[d].memory);assert.ok(t.sequence.every(x=>meadowFlowers[x]));assert.ok(t.sequence.slice(1).every((x,j)=>x!==t.sequence[j]))}
  }
 }
})
test('Santiago daily is stable and valid, daily uses Normal only',()=>{
 const day=dayKey(new Date('2027-01-01T03:00:00Z'));assert.equal(day,'2027-01-01');assert.deepEqual(makeMeadow('diario','experto',seedForDay(day)),makeMeadow('diario','tranquilo',seedForDay(day)))
})
function findType(type,d='normal',mode='jardin'){
 let seed=0,g=makeMeadow(mode,d,seed)
 while(meadowTask(g).type!==type)g=makeMeadow(mode,d,++seed)
 return g
}
test('petals are individually reversible and bounded, fraction math correct',()=>{
 let g=findType('petalos'),t=meadowTask(g);assert.equal(petalCount(g.mask),0)
 const n=togglePetal(g,0);assert.equal(petalCount(n.mask),1);assert.equal(petalCount(g.mask),0);assert.equal(togglePetal(n,0).mask,0)
 for(const i of [-1,t.n,NaN,Infinity,'1',1.1])assert.equal(togglePetal(g,i),g)
 g=submitPetals(g,0);assert.equal(g.errors,1);assert.equal(g.stage,'play');assert.equal(g.score,0)
 for(let i=0;i<t.target;i++)g=togglePetal(g,i)
 g=submitPetals(g,0);assert.equal(g.stage,'feedback');assert.equal(g.score,165);assert.equal(g.history[0].proof.mask,(1<<t.target)-1)
})
test('pollinators have valid visual symbols and targets; incorrect choice can retry',()=>{
 let g=findType('polinizacion'),t=meadowTask(g);assert.ok(pollinators[t.animal].fact)
 const wrong=t.choices.find(i=>i!==t.target);g=choosePollination(g,wrong,100);assert.equal(g.errors,1);assert.equal(g.stage,'play');assert.equal(choosePollination(g,4,100),g)
 g=choosePollination(g,t.target,100);assert.equal(g.stage,'feedback');assert.equal(g.history[0].proof.choice,t.target);assert.equal(g.history[0].correct,true)
})
test('memory study untimed, order enforced and wrong choice resets progress',()=>{
 let g=findType('riego'),t=meadowTask(g);assert.equal(g.stage,'study');assert.equal(expireMeadow(g,999999),g);assert.equal(waterFlower(g,t.sequence[0],0),g)
 g=startMemory(g);g=waterFlower(g,t.sequence[0],100);assert.equal(g.memory.length,1)
 g=waterFlower(g,(t.sequence[1]+1)%4,200);assert.equal(g.memory.length,0);assert.equal(g.errors,1)
 for(const i of t.sequence)g=waterFlower(g,i,300)
 assert.equal(g.stage,'feedback');assert.deepEqual(g.history[0].proof.memory,t.sequence)
})
test('hint capped, timer bounded, school not timed',()=>{
 for(const d of Object.keys(meadowDifficulties)){let g=findType('petalos',d),limit=meadowDifficulties[d].time;g=showMeadowHint(g);g=showMeadowHint(g);assert.equal(showMeadowHint(g),g);assert.equal(expireMeadow(g,limit-1),g);g=expireMeadow(g,limit);assert.equal(g.history[0].correct,false);assert.equal(g.score,0)}
 let school=findType('petalos','normal','escuela');assert.equal(expireMeadow(school,99999),school);school=correct(school,999999);assert.equal(school.history[0].correct,true);assert.equal(school.score,100)
})
test('perfect total 1080, six stars tasks, school no competitive row',()=>{
 const g=perfect();assert.equal(g.score,1080);assert.deepEqual(meadowResult(g),{complete:true,hits:6,score:1080,perfect:6,stars:3})
 assert.equal(nextMeadow(g),g);assert.equal(meadowTask(g),null)
 const s=perfect('escuela');assert.equal(s.history.length,3);assert.equal(s.score,300);assert.equal(meadowProgressRow(s,'meadow:school123',1),null)
})
test('elapsed, mistakes and hints change score monotonically, no negative score',()=>{
 for(let i=0;i<100;i++){const a=roundScore(true,i*100,0,0,22000,'jardin'),b=roundScore(true,i*100,1,1,22000,'jardin');assert.ok(a>=b&&b>=40&&a<=180)}
 assert.equal(roundScore(false,0,0,0,22000,'jardin'),0);assert.equal(roundScore(true,0,0,0,22000,'escuela'),100)
})
test('competitive proof validated and arbitrary score ignored',()=>{
 const g=perfect(),row=meadowProgressRow(g,'meadow:valid1234',1);assert.ok(row);assert.equal(row.score,1080);assert.equal(row.correct,6);assert.equal(row.total,6);assert.equal(row.accuracy,false);assert.match(meadowDetail(row.meadowMagicStats),/6\/6/)
 const s=row.meadowMagicStats;assert.equal(normalizeMeadowStats({...s,points:999999}).points,1080)
 for(const patch of [{rules:2},{seed:-1},{mode:'escuela'},{difficulty:'__proto__'},{rounds:s.rounds.slice(1)},{rounds:s.rounds.map((x,i)=>i?x:{...x,elapsed:Infinity})},{rounds:s.rounds.map((x,i)=>i?x:{...x,hints:3})}])assert.equal(normalizeMeadowStats({...s,...patch}),null)
 const t=s.rounds[0],proof=t.type==='petalos'?{mask:0}:t.type==='polinizacion'?{choice:null}:{memory:[]}
 assert.equal(normalizeMeadowStats({...s,rounds:s.rounds.map((x,i)=>i?x:{...x,proof})}),null)
 const day='2027-01-01',daily=perfect('diario','normal',seedForDay(day)),r=meadowProgressRow(daily,'meadow:daily1234',1,day);assert.ok(r);assert.equal(normalizeMeadowStats({...r.meadowMagicStats,day:'2027-02-30'}),null)
})
test('six medals and numeric aggregates without private replay details',()=>{
 const a={mode:'meadow'},day='2027-01-01'
 accumulateMeadowStats(a,meadowProgressRow(perfect('jardin','experto'),'meadow:expert1234',1));accumulateMeadowStats(a,meadowProgressRow(perfect('diario','normal',seedForDay(day)),'meadow:daily1234',1,day))
 assert.equal(a.mgHits,12);assert.equal(a.mgPerfect,12);assert.equal(meadowAchievementMedals(a).length,5);assert.equal(meadowAchievementMedals(a,true).length,6);assert.ok(!JSON.stringify(a).includes('proof'))
})
test('local best keys isolate user and daily date',()=>{
 const keys=[];for(const m of Object.keys(meadowModes))for(const d of Object.keys(meadowDifficulties))for(const u of ['guest','other'])keys.push(meadowKey(m,d,u,'2027-01-01'))
 assert.equal(new Set(keys).size,keys.length);assert.notEqual(meadowKey('diario','normal','guest','2027-01-01'),meadowKey('diario','normal','guest','2027-01-02'))
})
test('5000 seeded complete varied sessions have exact replay totals',()=>{
 const r=penaltyRandom(201),ids=Object.keys(meadowDifficulties)
 for(let i=0;i<5000;i++){
  let g=makeMeadow('jardin',ids[i%3],i);const limit=meadowDifficulties[g.difficulty].time
  while(!g.finished){if(g.stage==='study')g=startMemory(g);if(r()<.25)g=expireMeadow(g,limit);else {if(r()<.25)g=showMeadowHint(g);g=correct(g,Math.floor(r()*limit))}assert.equal(g.stage,'feedback');g=nextMeadow(g)}
  const row=meadowProgressRow(g,'meadow:stress-'+i,1);assert.ok(row);assert.equal(row.score,g.score);assert.ok(row.score<=1080&&row.score>=0)
 }
})
test('all new media and modules are offline cached',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
 for(const p of ['arcade/meadow-magic-core.mjs','arcade/meadow-magic-progress.mjs','arcade/pulse-meadow-magic.mjs','arcade/meadow-magic.css',...['garden-0','garden-1','garden-2','bee-0','bee-1','bee-2','bee-fly','bird','butterfly','flower-0','flower-1','flower-2','flower-3'].map(x=>'arcade/media/meadow-magic-'+x+'.webp')])assert.ok(sw.includes('"'+p+'"'),p)
})

test('every competitive garden has a fraction challenge and a count or subtraction challenge',()=>{
 const seen=new Set()
 for(let seed=0;seed<200;seed++){
  const g=makeMeadow('jardin','normal',seed),petals=g.rounds.filter(t=>t.type==='petalos')
  assert.equal(petals.filter(t=>t.variant==='fraction').length,1)
  for(const p of petals){seen.add(p.variant);assert.ok(p.target>=2&&p.target<p.n);if(p.variant==='fraction')assert.equal(p.target,p.n/4)}
 }
 assert.equal(seen.size,3)
})
