import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {makeDance,advanceDance,doStep,refuel,summary,instruction,modes} from '../arcade/franco-core.mjs'
import {challenge,partyCount,watching,falling,locker,looks,venues,upcoming,echoIndex} from '../arcade/franco-party.mjs'

const go=(g,t)=>advanceDance(g,t-g.time)
const party=seed=>makeDance('fiesta',seed)

test('Fiesta · las cuatro pruebas dejan tiempo para cada flecha en las 60 combinaciones',()=>{
 const steps=new Set(),echo=new Set(),rain=new Set()
 for(let seed=0;seed<60;seed++){
  const g=party(seed)
  assert.equal(g.duration,64000)
  assert.equal(g.notes.length,39)
  assert.equal(g.events.length,4)
  assert.equal(g.notes[0].dir,0)
  for(const [i,n] of g.notes.entries()){
   assert.ok(!i||n.t-g.notes[i-1].t>=500)
   assert.equal(n.scene,Math.floor(n.t/16000))
   assert.ok(venues[n.scene])
   for(const b of g.events)assert.ok(n.t+modes.fiesta.window<b.start||n.t-modes.fiesta.window>b.end)
  }
  const [drops,,memory]=g.events
  for(let ms=drops.start;ms<drops.end;ms+=20){
   const lanes=falling(drops,ms).map(d=>d.lane)
   assert.equal(new Set(lanes).size,lanes.length)
  }
  echo.add(memory.seq.join(''));rain.add(drops.drops.map(d=>d.lane).join(''));steps.add(g.notes.map(n=>n.dir).join(''))
 }
 assert.ok(steps.size>=5&&echo.size>=8&&rain.size>=4)
})
test('Fiesta · es posible terminar con cuatro retos, las tres estrellas y los seis alumnos',()=>{
 for(let seed=0;seed<60;seed++){
  const g=party(seed)
  for(let t=-1900;t<=64000;t+=100){
   go(g,t)
   if(g.phase!=='dance')continue
   if(g.water<=34)assert.ok(refuel(g,'water'))
   if(g.energy<=34)assert.ok(refuel(g,'energy'))
   const b=challenge(g)
   if(!b){
    const next=g.notes[g.i]
    if(next?.t===g.time)assert.ok(doStep(g,next.dir))
   }else if(b.kind==='rain'){
    const drop=falling(b,t)[0]
    if(drop)assert.ok(doStep(g,drop.lane))
   }else if(b.kind==='echo'&&!watching(b,t)&&b.count<3&&t%500===0)assert.ok(doStep(g,b.seq[b.count]))
   else if(b.kind==='clap'&&t%500===0)assert.ok(doStep(g,b.count%2?3:0))
  }
  assert.equal(g.reason,'fin')
  assert.equal(partyCount(g),4)
  assert.equal(g.hits,39)
  assert.equal(g.perfect,g.hits)
  assert.equal(g.students,6)
  assert.equal(g.rescueAt,null)
  assert.equal(summary(g).stars,3)
  assert.ok(g.waterCount>=2&&g.energyCount>=2)
  assert.ok(g.events.every(e=>e.settled))
  const finished=structuredClone(g)
  go(g,100000);doStep(g,0);refuel(g,'water')
  assert.deepEqual(g,finished)
 }
})
test('Lluvia · cada premio se atrapa una vez y recarga la barra correspondiente',()=>{
 const g=party(1),rain=g.events[0]
 go(g,8400)
 assert.equal(upcoming(g).kind,'rain')
 for(const [i,d] of rain.drops.entries()){
  go(g,d.start+100)
  const before=g[d.kind],pts=g.points
  assert.ok(doStep(g,d.lane))
  assert.equal(g[d.kind],Math.min(100,before+7))
  assert.equal(g.points-pts,i===4?600:100)
  assert.ok(!doStep(g,d.lane))
 }
 assert.equal(rain.count,8)
 assert.equal(g.hits,0)
 assert.equal(g.points,1300)
 go(g,15000)
 assert.ok(rain.won)
 assert.equal(challenge(g),undefined)
})
test('Estatua · se conserva el premio al beber y se pierde al tocar una flecha',()=>{
 const g=party(2),freeze=g.events[1]
 go(g,0);doStep(g,0)
 go(g,freeze.start)
 assert.match(instruction(g),/Estatua/)
 const moved=structuredClone(g)
 assert.equal(doStep(moved,1),false)
 assert.equal(moved.events[1].broken,true)
 for(const play of [g,moved]){assert.ok(refuel(play,'water'));go(play,freeze.end)}
 assert.ok(freeze.won)
 assert.equal(moved.events[1].won,false)
 assert.equal(g.points-moved.points,500)
 go(g,freeze.end+50)
 assert.equal(g.points-moved.points,500)
 const idle=party(2);go(idle,freeze.end)
 assert.equal(partyCount(idle),0)
})
test('Memoria · la demostración no suma y una equivocación permite volver a intentarlo',()=>{
 const g=party(0),b=g.events[2]
 go(g,20000);refuel(g,'water');refuel(g,'energy')
 go(g,35000);refuel(g,'water');refuel(g,'energy')
 for(const [i,dir] of b.seq.entries()){
  go(g,b.start+450+1000*i)
  assert.equal(echoIndex(b,g.time),i)
  assert.equal(doStep(g,dir),false)
  assert.equal(b.count,0)
 }
 go(g,b.start+3500)
 assert.equal(watching(b,g.time),false)
 assert.equal(doStep(g,(b.seq[0]+1)%4),false)
 assert.match(instruction(g),/otra vez/)
 for(const dir of b.seq){advanceDance(g,360);assert.ok(doStep(g,dir))}
 assert.equal(doStep(g,0),false)
 assert.equal(b.count,3);assert.ok(b.won)
 assert.equal(g.points,800)
})
test('Palmas · no se puede ganar repitiendo una mano ni acumulando pulsaciones instantáneas',()=>{
 const g=party(0)
 for(let t=17000;t<=51000;t+=17000){go(g,t);refuel(g,'water');refuel(g,'energy')}
 const b=g.events[3]
 go(g,b.start)
 assert.ok(doStep(g,0));assert.ok(!doStep(g,3))
 for(let i=1;i<20;i++){
  advanceDance(g,220)
  assert.ok(!doStep(g,i%2?0:3))
  assert.ok(doStep(g,i%2?3:0))
 }
 advanceDance(g,220)
 assert.ok(!doStep(g,0))
 assert.ok(b.won);assert.equal(g.points,1500)
})
test('Rescate · se gana con un reto y solo se aplica una vez, incluso si ambas barras se agotan',()=>{
 const g=party(1)
 for(const d of g.events[0].drops.slice(0,5)){
  go(g,d.start+100);doStep(g,d.lane)
 }
 assert.equal(partyCount(g),1)
 for(let t=15000;t<48000&&!g.rescueAt;t+=100)go(g,t)
 assert.ok(g.rescueAt&&g.water>=40&&g.energy>=40)
 assert.equal(g.zero,0)
 const first=g.rescueAt
 while(g.phase!=='done')advanceDance(g,100)
 assert.equal(g.rescueAt,first)
 assert.equal(g.reason,'sed')
 const idle=party(1);go(idle,32000)
 assert.equal(idle.rescueAt,null)
 assert.equal(idle.reason,'sed')
})
test('Vestuario · dos trajes gratis, Electro con dos retos y Rey de la pista con los cuatro',()=>{
 assert.deepEqual(looks.map(l=>l.goal),[0,0,2,4])
 for(const bad of [null,{},true,{best:42,chosen:9},{best:'4',chosen:3},{best:-1,chosen:-2}])assert.deepEqual(locker(bad),{best:0,chosen:0})
 for(let best=0;best<=4;best++)for(let chosen=0;chosen<4;chosen++){
  assert.deepEqual(locker({best,chosen}),{best,chosen:best>=looks[chosen].goal?chosen:0})
 }
})
test('Música, escenarios y rutinas son parte de la instalación y no se incluye la página de prueba',()=>{
 const worker=readFileSync('sw.js','utf8')
 for(const file of ['audio/franco-fiesta.mp3','audio/franco-publico.mp3','arcade/media/franco-gira.webp','arcade/franco-party.mjs','arcade/franco-party-view.mjs']){
  assert.ok(statSync(file).size>1000)
  assert.ok(worker.includes(file))
 }
 assert.ok(!worker.includes('fiesta-qa.html'))
})

