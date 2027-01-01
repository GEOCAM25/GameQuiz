import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {zones,penaltyDifficulties,penaltyModes,dayKey,seedForDay,makePenaltyCup,currentPenalty,penaltyMeter,resolveShot,resolveSave,penaltyResult,penaltyCupKey,penaltyRandom} from '../arcade/penalty-cup-core.mjs'
import {normalizePenaltyCupStats,penaltyCupDetail,penaltyCupProgressRow,penaltyCupProgressFields} from '../arcade/penalty-cup-progress.mjs'
const perfect=(mode='copa',difficulty='normal',seed=123)=>{
 let g=makePenaltyCup(mode,difficulty,seed)
 while(!g.finished){
  const r=currentPenalty(g)
  g=resolveShot(g,r.target,r.center)
  g=resolveSave(g,r.striker,mode==='escuela'?99999:1000)
 }
 return g
}
test('six labelled, unique goal zones, physically separated by rows and columns',()=>{
 assert.equal(new Set(zones.map(z=>z.label)).size,6);assert.equal(new Set(zones.map(z=>z.x+':'+z.y)).size,6)
 for(const z of zones){assert.ok(z.x>=-1&&z.x<=1&&z.y>0&&z.y<1)}
})
test('three modes and difficulties, daily normal is fixed',()=>{
 assert.deepEqual(Object.keys(penaltyModes),['copa','diario','escuela'])
 assert.equal(makePenaltyCup('diario','experto').difficulty,'normal')
 assert.equal(makePenaltyCup('constructor','__proto__').mode,'copa')
 assert.ok(penaltyDifficulties.experto.window<penaltyDifficulties.normal.window)
 assert.ok(penaltyDifficulties.normal.reaction<penaltyDifficulties.tranquilo.reaction)
})
test('Santiago date changes at local midnight and daily seed is stable',()=>{
 const a=dayKey(new Date('2027-01-01T02:59:59Z')),b=dayKey(new Date('2027-01-01T03:00:00Z'))
 assert.equal(a,'2026-12-31');assert.equal(b,'2027-01-01');assert.notEqual(seedForDay(a),seedForDay(b))
 assert.deepEqual(makePenaltyCup('diario','normal',seedForDay(b)),makePenaltyCup('diario','experto',seedForDay(b)))
})
test('deterministic rounds always leave star unguarded, all possible zones and stadiums',()=>{
 const targets=new Set(),strikers=new Set(),venues=new Set()
 for(let s=0;s<1000;s++){
  const g=makePenaltyCup('copa','normal',s)
  assert.equal(g.rounds.length,5)
  for(const r of g.rounds){assert.notEqual(r.target,r.guarded);assert.ok(r.center>.35&&r.center<.65);targets.add(r.target);strikers.add(r.striker);venues.add(r.venue)}
 }
 assert.equal(targets.size,6);assert.equal(strikers.size,6);assert.equal(venues.size,3)
})
test('meter triangle wave and ideal window are bounded',()=>{
 const g=makePenaltyCup()
 for(let e=0;e<20000;e+=17){const m=penaltyMeter(g,e);assert.ok(m.position>=0&&m.position<=1);assert.equal(m.perfect,Math.abs(m.position-m.center)<=m.radius)}
 assert.equal(penaltyMeter(g,0).position,0)
 assert.equal(penaltyMeter(g,1300).position,1)
 assert.equal(penaltyMeter(g,2600).position,0)
})
test('invalid role, zones, nonfinite inputs do not mutate',()=>{
 const g=makePenaltyCup();assert.equal(resolveSave(g,0,100),g)
 for(const x of [null,-1,6,1.5,'1',NaN,Infinity])assert.equal(resolveShot(g,x,.5),g)
 for(const p of [null,-1,1.001,'1',NaN,Infinity])assert.equal(resolveShot(g,0,p),g)
 const h=resolveShot(g,0,.5);assert.equal(resolveShot(h,0,.5),h)
 for(const x of [-1,6,1.5,'1',NaN,Infinity])assert.equal(resolveSave(h,x,1000),h)
 for(const e of [null,-1,'1000',NaN,Infinity])assert.equal(resolveSave(h,1,e),h)
})
test('star perfect kick gives 200, weak and high kicks are missed',()=>{
 const g=makePenaltyCup(),r=currentPenalty(g)
 const h=resolveShot(g,r.target,r.center);assert.equal(h.score,200);assert.equal(h.goals,1);assert.equal(h.perfect,1)
 assert.equal(resolveShot(g,r.target,.12).goals,0);assert.equal(resolveShot(g,r.target,.95).goals,0)
 assert.equal(resolveShot(g,r.guarded,.17).goals,0);assert.equal(resolveShot(g,r.guarded,r.center).goals,1)
})
test('keeper timing, wrong aim, timeout and school have explicit outcomes',()=>{
 for(const [difficulty,d] of Object.entries(penaltyDifficulties)){
  let g=makePenaltyCup('copa',difficulty,77),r=currentPenalty(g)
  g=resolveShot(g,r.target,r.center)
  assert.equal(resolveSave(g,r.striker,d.reaction).saves,1)
  assert.equal(resolveSave(g,r.striker,d.reaction+.001).opponent,1)
  assert.equal(resolveSave(g,(r.striker+1)%6,d.reaction).opponent,1)
  assert.equal(resolveSave(g,null,d.reaction).opponent,1)
  if(d.reveal)assert.equal(resolveSave(g,r.striker,d.reveal-.001).opponent,1)
  assert.equal(resolveSave(g,r.striker,d.reveal).saves,1)
 }
 const g=makePenaltyCup('escuela'),r=currentPenalty(g)
 assert.equal(resolveSave(resolveShot(g,r.target,r.center),r.striker,99999).saves,1)
})
test('five complete shoot and save pairs, immutability, no extra round',()=>{
 const g=perfect();assert.equal(g.history.length,10);assert.equal(g.goals,5);assert.equal(g.saves,5);assert.equal(g.score,1750);assert.equal(g.opponent,0)
 assert.deepEqual(penaltyResult(g),{complete:true,stars:3,win:true,tie:false,score:1750,goals:5,saves:5,opponent:0,perfect:5})
 assert.equal(resolveShot(g,0,.5),g);assert.equal(resolveSave(g,0,100),g);assert.equal(currentPenalty(g),null)
 const p=makePenaltyCup();assert.equal(p.history.length,0);assert.equal(resolveShot(p,0,.5).history.length,1);assert.equal(p.history.length,0)
})
test('school is untimed and three rounds, no progress row',()=>{
 const g=perfect('escuela');assert.equal(g.history.length,6);assert.equal(g.saves,3);assert.equal(penaltyCupProgressRow(g,'penales:abcdefgh',1),null)
})
test('completed results replay exactly, arbitrary supplied score is ignored',()=>{
 for(const d of Object.keys(penaltyDifficulties)){
  const g=perfect('copa',d,17),r=penaltyCupProgressRow(g,'penales:abcdefgh',1)
  assert.ok(r);assert.equal(r.score,1750);assert.equal(r.total,10);assert.equal(r.correct,10);assert.equal(r.win,true);assert.equal(r.accuracy,false)
  assert.equal(normalizePenaltyCupStats({...r.penaltyCupStats,score:99999}).score,1750)
  assert.match(penaltyCupDetail(r.penaltyCupStats),/5–0/)
 }
})
test('daily requires exact real date, normal difficulty and matching seed',()=>{
 const day='2027-01-01',g=perfect('diario','normal',seedForDay(day)),r=penaltyCupProgressRow(g,'penales:abcdefgh',1,day)
 assert.ok(r);assert.equal(r.penaltyCupStats.day,day);assert.equal(normalizePenaltyCupStats({...r.penaltyCupStats,day:'2027-02-30'}),null)
 assert.equal(normalizePenaltyCupStats({...r.penaltyCupStats,seed:0}),null);assert.equal(normalizePenaltyCupStats({...r.penaltyCupStats,difficulty:'experto'}),null)
})
test('reject invalid, incomplete and invented records and noncompetitiveness',()=>{
 const g=perfect(),r=penaltyCupProgressRow(g,'penales:valid123',1),s=r.penaltyCupStats
 assert.equal(penaltyCupProgressRow(g,'zumba:valid123',1),null)
 assert.equal(penaltyCupProgressRow(makePenaltyCup(),'penales:valid123',1),null)
 for(const patch of [{actions:s.actions.slice(0,9)},{rules:2},{difficulty:'__proto__'},{mode:'escuela'},{seed:-1},{seed:2**32},{actions:[...s.actions,{role:'shoot',zone:0,power:.2}]}])assert.equal(normalizePenaltyCupStats({...s,...patch}),null)
 assert.equal(normalizePenaltyCupStats({...s,actions:s.actions.map((x,i)=>i===0?{...x,power:NaN}:x)}),null)
 assert.equal(normalizePenaltyCupStats({...s,actions:s.actions.map((x,i)=>i===1?{...x,elapsed:3001}:x)}),null)
 assert.equal(normalizePenaltyCupStats({...s,actions:s.actions.map((x,i)=>i===1?{...x,zone:6}:x)}),null)
 assert.equal(penaltyCupProgressFields(s).score,r.score)
})
test('all misses, ties, goals and saves correctly represented',()=>{
 let g=makePenaltyCup()
 for(let i=0;i<5;i++){const r=currentPenalty(g);g=resolveShot(g,r.guarded,.01);g=resolveSave(g,r.striker,1000)}
 const r=penaltyResult(g);assert.equal(r.tie,true);assert.equal(r.stars,2);assert.equal(r.score,750);assert.equal(penaltyCupProgressRow(g,'penales:abcdefgh',1).win,null)
 let lose=makePenaltyCup()
 for(let i=0;i<5;i++){lose=resolveShot(lose,0,.01);lose=resolveSave(lose,null,9999)}
 assert.equal(penaltyResult(lose).stars,1);assert.equal(penaltyCupProgressRow(lose,'penales:loss12345',1).win,false)
})
test('local keys isolated by mode, difficulty, account and day',()=>{
 const keys=[]
 for(const mode of ['copa','diario','escuela'])for(const dif of ['tranquilo','normal','experto'])for(const uid of ['guest','another'])keys.push(penaltyCupKey(mode,dif,uid,'2027-01-01'))
 assert.equal(new Set(keys).size,keys.length);assert.notEqual(penaltyCupKey('diario','normal','guest','2027-01-01'),penaltyCupKey('diario','normal','guest','2027-01-02'))
})
test('offline cache includes every new module, WebP and stylesheet',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8')
 for(const path of ['arcade/penalty-cup-core.mjs','arcade/penalty-cup-progress.mjs','arcade/pulse-penalty-cup.mjs','arcade/penalty-cup.css',...['stadium','keeper','striker'].flatMap(k=>[0,1,2].map(n=>'arcade/media/penalty-cup-'+k+'-'+n+'.webp'))])assert.ok(sw.includes('"'+path+'"'),path)
})
test('stress 5000 random completed cups, replay and exact totals',()=>{
 const random=penaltyRandom(2027)
 for(let n=0;n<5000;n++){
  let g=makePenaltyCup('copa',Object.keys(penaltyDifficulties)[n%3],n)
  while(!g.finished){
   g=resolveShot(g,Math.floor(random()*6),random())
   g=resolveSave(g,random()<.2?null:Math.floor(random()*6),random()*3000)
  }
  const row=penaltyCupProgressRow(g,'penales:stress-'+n,1);assert.ok(row);assert.equal(row.score,g.score);assert.equal(row.penaltyCupStats.opponent,5-g.saves);assert.ok(g.score<=1750&&g.score>=0)
 }
})

test('six new medals and numeric aggregates do not leak replay controls',async()=>{
 const {accumulatePenaltyCupStats,penaltyCupAchievementMedals}=await import('../arcade/penalty-cup-progress.mjs')
 let g={mode:'penales'}
 accumulatePenaltyCupStats(g,penaltyCupProgressRow(perfect('copa','experto',200),'penales:medal123',1))
 const day='2027-01-01';accumulatePenaltyCupStats(g,penaltyCupProgressRow(perfect('diario','normal',seedForDay(day)),'penales:medal456',1,day))
 assert.equal(g.pkGoals,10);assert.equal(g.pkSaves,10);assert.equal(g.pkBestScore,1750)
 assert.equal(penaltyCupAchievementMedals(g).length,6);assert.equal(penaltyCupAchievementMedals({},true).length,0)
 assert.ok(!JSON.stringify(g).includes('"actions"'))
})
