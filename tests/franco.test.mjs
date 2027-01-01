
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {BEAT,PEOPLE,makeDance,routine,advanceDance,doStep,refuel,lesson,summary,instruction,makeKey} from '../arcade/franco-core.mjs'
import {postTitle,directoryPosts,postCover} from '../arcade/pulso-directory.mjs'

test('Pulso encuentra al profe y carga las ilustraciones y la música de la clase',()=>{
 for(const query of ['Franco Alvarado','plátano','zumba','profe'])assert.ok(directoryPosts({query}).includes('zumba'))
 assert.match(postTitle('zumba'),/Franco/)
 const sw=readFileSync('sw.js','utf8')
 for(const path of [postCover('zumba'),'arcade/media/franco-cara.webp','audio/franco-pulso.mp3']){
  assert.ok(statSync(path).size>4096)
  assert.ok(sw.includes(path),path)
 }
 assert.notEqual(makeKey('p1','clase'),makeKey('p2','clase'))
 assert.notEqual(makeKey('p1','turbo'),makeKey('p1','clase'))
})
test('Ensayo espera sin castigo, enseña los dos recursos y deja bailar a los seis',()=>{
 const g=makeDance('ensayo')
 advanceDance(g,60000)
 assert.equal(g.water,100)
 assert.equal(doStep(g,1),false)
 assert.equal(g.i,0)
 assert.equal(g.misses,0)
 for(const [i,n] of g.notes.entries()){
  advanceDance(g,1000)
  const need=i===5?'water':i===9?'energy':''
  assert.equal(lesson(g),need)
  if(need){
   assert.match(instruction(g),i===5?/Agua/:/Plátano/)
   assert.equal(doStep(g,n.dir),false)
   assert.equal(refuel(g,need),true)
   assert.equal(lesson(g),'')
  }
  assert.equal(doStep(g,n.dir),true)
 }
 assert.equal(g.students,PEOPLE)
 assert.equal(g.points,2300)
 assert.equal(g.reason,'ensayo')
 assert.equal(g.hits,12)
 assert.equal(summary(g).precision,100)
 assert.equal(summary(g).stars,0)
})
for(const [mode,count] of [['clase',39],['turbo',70]])test(mode+' se puede ganar en todas las variantes cuidando a Franco',()=>{
 const variants=new Set()
 for(let seed=0;seed<5;seed++){
  const g=makeDance(mode,seed)
  assert.equal(g.notes.length,count)
  variants.add(JSON.stringify(g.notes))
  assert.deepEqual(g.notes,routine(mode,seed))
  assert.equal(doStep(g,0),false)
  assert.equal(refuel(g,'water'),false)
  for(let t=-2000+BEAT;t<=48000;t+=BEAT){
   advanceDance(g,BEAT)
   if(g.phase!=='dance')continue
   if(g.water<=32)assert.ok(refuel(g,'water'))
   if(g.energy<=38)assert.ok(refuel(g,'energy'))
   const n=g.notes[g.i]
   if(n?.t===t){
    assert.equal(n.scene,g.scene)
    assert.equal(doStep(g,n.dir),true)
    assert.equal(doStep(g,n.dir),false)
   }
  }
  assert.equal(g.reason,'fin')
  assert.equal(g.perfect,count)
  assert.equal(g.maxCombo,count)
  assert.equal(g.students,6)
  assert.equal(g.misses,0)
  assert.ok(g.waterCount>0&&g.energyCount>0)
  assert.equal(summary(g).stars,3)
  assert.ok(summary(g).won)
  const done=structuredClone(g)
  advanceDance(g,1000);doStep(g,0);refuel(g,'energy')
  assert.deepEqual(g,done)
 }
 assert.equal(variants.size,5)
})
test('La sed acelera el cansancio y la botella permite recuperarse durante la cuenta de gracia',()=>{
 const g=makeDance(),wet=makeDance()
 advanceDance(g,2000+19000);advanceDance(wet,2000+19000)
 assert.ok(refuel(wet,'water'))
 assert.equal(refuel(wet,'water'),false)
 advanceDance(g,8000);advanceDance(wet,8000)
 assert.equal(g.water,0)
 assert.ok(g.energy<wet.energy)
 assert.ok(g.zero>0&&g.zero<334)
 const both=structuredClone(g)
 assert.ok(refuel(g,'energy'))
 advanceDance(both,4650)
 assert.equal(both.energy,0)
 assert.ok(refuel(both,'water'))
 assert.ok(both.zero>4900)
 assert.ok(refuel(both,'energy'))
 assert.equal(both.zero,0)
 assert.equal(doStep(g,g.notes[g.i].dir),false)
 advanceDance(g,4650)
 const late=structuredClone(g)
 assert.equal(refuel(g,'water'),true)
 assert.equal(g.zero,0)
 assert.equal(refuel(g,'water'),false)
 advanceDance(g,1000);advanceDance(late,1000)
 assert.equal(g.phase,'dance')
 assert.equal(late.reason,'sed')
 assert.equal(summary(late).won,false)
})
test('Plátano y agua tienen efectos independientes, y beber por sí solo no alcanza',()=>{
 const g=makeDance()
 advanceDance(g,22000)
 assert.ok(refuel(g,'water'))
 advanceDance(g,20000)
 assert.ok(refuel(g,'water'))
 assert.equal(g.energy,0)
 assert.ok(g.zero>0)
 const late=structuredClone(g),water=g.water
 assert.ok(refuel(g,'energy'))
 assert.equal(g.water,water)
 assert.equal(g.zero,0)
 assert.ok(g.energy>0)
 advanceDance(g,8000);advanceDance(late,8000)
 assert.equal(g.reason,'fin')
 assert.equal(summary(g).won,false)
 assert.equal(late.reason,'cansancio')
})
test('El tiempo, los pasos equivocados y la racha controlan la participación de la clase',()=>{
 const g=makeDance()
 advanceDance(g,2000)
 for(const d of [-1,4,undefined,'0',NaN])assert.equal(doStep(g,d),false)
 assert.equal(g.i,0)
 assert.equal(doStep(g,0),true)
 assert.equal(g.combo,1)
 assert.equal(g.students,3)
 advanceDance(g,2000)
 assert.equal(doStep(g,1),false)
 assert.equal(g.combo,0)
 assert.equal(g.students,2)
 advanceDance(g,2451)
 assert.equal(g.misses,2)
 assert.equal(g.i,3)
 assert.equal(g.students,1)
})

