// Repeatable stress QA with irregular frame cadence, missed/early/wrong steps,
// refill cooldowns, imperfect challenge decisions, and pauses represented by
// skipped wall-clock intervals. Run: node scripts/franco-carnaval-balance.mjs
import assert from 'node:assert/strict'
import {makeDance,advanceDance,doStep,refuel,summary} from '../arcade/franco-core.mjs'
import {challenge,activeSlot,watching,partyCount,falling,isMemory} from '../arcade/franco-party.mjs'
import {francoProgressRow} from '../arcade/franco-progress.mjs'
let seed=0x561fe2d1
const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
const report={}
for(const mode of ['fiesta','carnaval','clase','turbo']){
 const metrics={runs:0,finished:0,won:0,failed:0,actions:0,recorded:0,stars:[0,0,0,0],maxPoints:0,fullChallenges:0}
 for(let run=0;run<1500;run++){
  const g=makeDance(mode,run%60),skill=(run%5+1)/5
  let prior=0,steps=0
  while(g.phase!=='done'&&++steps<10000){
   const dt=12+Math.floor(random()*105),before=g.points
   // Random simulated pauses do not advance the game clock.
   if(random()<.015){const snapshot=structuredClone(g);advanceDance(g,0);assert.deepEqual(g,snapshot)}
   advanceDance(g,dt)
   if(g.phase!=='done'){
    if(run%7!==0&&run%11!==0&&g.water<15+30*skill&&random()<.8*skill)refuel(g,'water')
    if(run%7!==0&&run%13!==0&&g.energy<15+35*skill&&random()<.8*skill)refuel(g,'energy')
    const b=challenge(g)
    if(b){
     const slot=activeSlot(b,g.time),drop=b.kind==='rain'?falling(b,g.time)[0]:null
     let dir=null
     if(slot&&!slot.hit&&(b.kind!=='traffic'||slot.green))dir=slot.dir
     else if(drop)dir=drop.lane
     else if(isMemory(b)&&!watching(b,g.time)&&b.count<3)dir=(b.answers||b.seq)[b.count]
     else if(b.kind==='clap'&&b.count<20)dir=b.count%2?3:0
     if(dir!==null&&random()<skill*.32){doStep(g,random()<skill?dir:Math.floor(random()*4));metrics.actions++}
     else if(random()<.006){doStep(g,Math.floor(random()*4));metrics.actions++}
    }else{
     const n=g.notes[g.i]
     if(n&&Math.abs(n.t-g.time)<(mode==='turbo'?140:235)&&random()<skill*.33){doStep(g,random()<skill?n.dir:(n.dir+1)%4);metrics.actions++}
     else if(random()<.0015){doStep(g,Math.floor(random()*4));metrics.actions++}
    }
   }
   assert.ok(g.water>=0&&g.water<=100&&g.energy>=0&&g.energy<=100)
   assert.ok(g.students>=0&&g.students<=6&&g.points>=before&&g.points>=prior)
   assert.equal(g.i,g.hits+g.misses)
   assert.ok(g.perfect<=g.hits&&g.maxCombo<=g.hits)
   for(const b of g.events)assert.ok(b.count>=0&&(!b.won||b.count>=b.goal))
   prior=g.points
  }
  assert.equal(g.phase,'done')
  assert.ok(['fin','sed','cansancio'].includes(g.reason))
  const s=summary(g);metrics.runs++;metrics.stars[s.stars]++
  if(g.reason==='fin')metrics.finished++;else metrics.failed++
  if(s.won)metrics.won++
  if(partyCount(g)===4)metrics.fullChallenges++
  metrics.maxPoints=Math.max(metrics.maxPoints,g.points)
  const row=francoProgressRow(g,'zumba:stress-'+mode+'-'+run,1800000000000,'2027-01-01')
  if(row)metrics.recorded++
  assert.equal(!!row,g.points>0||g.hits>0,mode+' run '+run)
  assert.equal(g.sceneStats.reduce((n,s)=>n+s.hits,0),g.hits)
  assert.equal(g.sceneStats.reduce((n,s)=>n+s.misses,0),g.misses)
 }
 report[mode]=metrics
}
console.log(JSON.stringify(report,null,2))
