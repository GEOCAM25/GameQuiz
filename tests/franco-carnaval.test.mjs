import {training,demos,demoAction,demoCurrent} from '../arcade/franco-training.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {francoProgressRow,normalizeFrancoStats,francoProgressFields} from '../arcade/franco-progress.mjs'
import {readProgress,upsertProgress,progressMode,summarizeProgress,progressListHTML} from '../arcade/progress.mjs'
import {mergeProfileRows} from '../hosting/profiles.mjs'
import {mergeCloudRows} from '../arcade/cloud-profile.mjs'
import {readFileSync,statSync} from 'node:fs'
import {makeDance,routine,advanceDance,doStep,refuel,modes,instruction,summary,makeKey} from '../arcade/franco-core.mjs'
import {makeCarnival,isParty,challenge,activeSlot,watching,opposite,partyCount,localDateKey,dailySeed,carnivalJournal,recordCarnival,medalDays,carnivalVenues} from '../arcade/franco-party.mjs'
const go=(g,t)=>advanceDance(g,t-g.time)
function care(g){
 if(g.water<=33)refuel(g,'water')
 if(g.energy<=35)refuel(g,'energy')
}
function perfectCarnival(seed){
 const g=makeDance('carnaval',seed)
 for(let t=-1950;t<=64000;t+=50){
  go(g,t)
  if(g.phase!=='dance')continue
  care(g)
  const b=challenge(g)
  if(!b){
   const note=g.notes[g.i]
   if(note?.t===g.time)assert.ok(doStep(g,note.dir))
  }else if(b.kind==='mirror'){
   if(!watching(b,t)&&b.count<b.goal&&t%400===0)assert.ok(doStep(g,b.answers[b.count]))
  }else{
   const slot=activeSlot(b,t)
   if(slot&&!slot.hit&&(b.kind!=='traffic'||slot.green))assert.ok(doStep(g,slot.dir))
  }
 }
 return g
}
test('Carnaval tiene cuatro pruebas originales y escenarios diferenciados; Fiesta clásica conserva sus reglas',()=>{
 assert.equal(isParty('carnaval'),true)
 assert.equal(isParty('fiesta'),true)
 assert.equal(isParty('clase'),false)
 for(let seed=0;seed<60;seed++){
  const g=makeDance('carnaval',seed),classic=makeDance('fiesta',seed)
  assert.deepEqual(g.events.map(e=>e.kind),['spotlight','traffic','mirror','finale'])
  assert.deepEqual(classic.events.map(e=>e.kind),['rain','freeze','echo','clap'])
  assert.equal(g.duration,64000)
  assert.equal(g.notes.length,39)
  assert.deepEqual(g.notes,routine('carnaval',seed))
  assert.ok(carnivalVenues.length===4)
  for(const n of g.notes)for(const b of g.events)assert.ok(n.t+modes.carnaval.window<b.start||n.t-modes.carnaval.window>b.end)
  for(const b of g.events.filter(b=>b.kind==='spotlight'||b.kind==='finale')){
   assert.ok(b.slots.every((s,i)=>s.start>b.start&&s.end<b.end&&s.dir>=0&&s.dir<4&&s.start<s.end&&(!i||s.start>=b.slots[i-1].end)))
   assert.ok(b.slots.length>=b.goal)
  }
 }
})
test('Carnaval se puede ganar en las 60 combinaciones de la rutina, sin rescate automático',()=>{
 for(let seed=0;seed<60;seed++){
  const g=perfectCarnival(seed)
  assert.equal(g.reason,'fin',seed)
  assert.equal(g.points>0,true)
  assert.equal(g.hits,39)
  assert.equal(g.perfect,39)
  assert.equal(g.misses,0)
  assert.equal(g.students,6)
  assert.equal(g.rescueAt,null)
  assert.equal(partyCount(g),4)
  assert.equal(g.events[0].count,7)
  assert.equal(g.events[1].count,2)
  assert.equal(g.events[2].count,3)
  assert.equal(g.events[3].count,10)
  assert.equal(summary(g).stars,3)
  assert.equal(g.sceneStats.reduce((n,s)=>n+s.hits,0),g.hits)
  assert.equal(g.sceneStats.reduce((n,s)=>n+s.perfect,0),g.perfect)
  const end=structuredClone(g)
  advanceDance(g,90000);doStep(g,0);refuel(g,'energy')
  assert.deepEqual(g,end)
 }
})
test('Las luces se detienen fuera de su ventana, no aceptan otra flecha ni repetición instantánea',()=>{
 const g=makeDance('carnaval',1),b=g.events[0]
 for(const [i,slot] of b.slots.entries()){
  go(g,slot.start-1)
  assert.equal(activeSlot(b,g.time),undefined)
  assert.equal(doStep(g,slot.dir),false)
  go(g,slot.start)
  assert.equal(activeSlot(b,g.time),slot)
  const score=g.points
  assert.equal(doStep(g,(slot.dir+1)%4),false)
  assert.equal(doStep(g,slot.dir),true)
  assert.equal(doStep(g,slot.dir),false)
  assert.equal(g.points-score,i===4?600:100)
  go(g,slot.end)
  assert.equal(activeSlot(b,g.time),undefined)
 }
 assert.equal(b.count,7);assert.ok(b.won)
})
test('Semáforo exige dos luces verdes y ninguna tecla en rojo; el premio se confirma al terminar',()=>{
 for(let seed=0;seed<60;seed++){
  const a=makeDance('carnaval',seed),b=a.events[1]
  go(a,20000);care(a)
  go(a,b.start)
  const dirty=structuredClone(a)
  for(const g of [a,dirty]){
   const e=g.events[1]
   for(let i=0;i<4;i++){
    go(g,e.start+i*500+25)
    const slot=activeSlot(e,g.time)
    assert.equal(slot,e.slots[i])
    if(slot.green){
     assert.match(instruction(g),/Verde/)
     assert.ok(doStep(g,slot.dir))
     assert.equal(doStep(g,slot.dir),false)
    }else{
     assert.match(instruction(g),/Rojo/)
     if(g===dirty)assert.equal(doStep(g,(slot.dir+2)%4),false)
    }
   }
   assert.equal(e.count,2)
   assert.equal(e.won,false)
   go(g,e.end)
  }
  assert.equal(a.events[1].won,true)
  assert.equal(dirty.events[1].won,false)
  assert.equal(dirty.events[1].broken,true)
  assert.equal(a.points-dirty.points,500)
 }
})
test('Espejo enseña las tres flechas y luego pide sus opuestos, permite reintentar y no duplica puntos',()=>{
 assert.deepEqual([0,1,2,3].map(opposite),[3,2,1,0])
 for(let seed=0;seed<60;seed++){
  const g=makeDance('carnaval',seed),b=g.events[2]
  for(const t of [18000,33000]){go(g,t);refuel(g,'water');refuel(g,'energy')}
  go(g,b.start+300)
  assert.equal(watching(b,g.time),true)
  assert.match(instruction(g),/opuestos/)
  assert.equal(doStep(g,b.answers[0]),false)
  go(g,b.start+3500);assert.equal(watching(b,g.time),false)
  for(let i=0;i<3;i++){
   assert.equal(doStep(g,b.seq[i]),false)
   assert.ok(doStep(g,b.answers[i]))
   advanceDance(g,250)
  }
  assert.ok(b.won)
  assert.equal(g.points,800)
  assert.equal(doStep(g,b.answers[2]),false)
 }
})
test('Gran coreografía final no puede completarse manteniendo una sola tecla',()=>{
 const g=makeDance('carnaval',1),b=g.events[3]
 for(const t of [15000,30000,45000,56000]){go(g,t);refuel(g,'water');refuel(g,'energy')}
 for(const slot of b.slots){
  go(g,slot.start+50)
  for(let j=0;j<10;j++)doStep(g,0)
 }
 assert.ok(b.count<8);assert.equal(b.won,false)
})
test('El resultado distingue tiempos tempranos y tardíos y registra la escena original de cada paso',()=>{
 const g=makeDance('carnaval',0)
 go(g,-100);doStep(g,0)
 assert.equal(g.perfect,1)
 go(g,1250);doStep(g,g.notes[g.i].dir)
 assert.equal(g.early,1)
 go(g,3300);doStep(g,g.notes[g.i].dir)
 assert.equal(g.late,1)
 assert.deepEqual(g.sceneStats[0],{hits:3,misses:0,perfect:1})
 go(g,16500)
 assert.ok(g.sceneStats[0].misses>0)
 assert.ok(g.sceneStats[1].misses>0)
 assert.equal(g.sceneStats.reduce((n,s)=>n+s.misses,0),g.misses)
})
test('La fecha diaria cambia a medianoche de Chile, y produce la misma rutina en dos equipos',()=>{
 assert.equal(localDateKey(new Date('2027-01-01T02:59:59Z')),'2026-12-31')
 assert.equal(localDateKey(new Date('2027-01-01T03:00:00Z')),'2027-01-01')
 assert.equal(localDateKey(new Date('2027-07-01T03:59:59Z')),'2027-06-30')
 assert.equal(localDateKey(new Date('2027-07-01T04:00:00Z')),'2027-07-01')
 const key='2027-01-01'
 assert.equal(dailySeed(key),dailySeed(new Date('2027-01-01T20:00Z')))
 assert.deepEqual(makeCarnival(dailySeed(key)),makeCarnival(dailySeed(new Date('2027-01-02T02:20Z'))))
 const seeds=new Set(Array.from({length:365},(_,i)=>dailySeed(new Date(Date.UTC(2027,0,1+i,15)))))
 assert.ok(seeds.size>=45)
})
test('Diario conserva los mejores récords, aísla perfiles, rechaza datos inválidos y se limita a 60 días',()=>{
 assert.deepEqual(carnivalJournal(null),{})
 assert.deepEqual(carnivalJournal({['2027-02-30']:{points:9999},['2027-01-01']:{points:Infinity,stars:7,challenges:-8}}),{'2027-01-01':{points:0,stars:3,challenges:0}})
 const key='2027-01-01'
 let log=recordCarnival({},key,4000,2,3)
 log=recordCarnival(log,key,2900,3,2)
 assert.deepEqual(log[key],{points:4000,stars:3,challenges:3})
 assert.equal(medalDays(log),1)
 assert.notEqual(makeKey('ricardo','carnaval-diario'),makeKey('otro','carnaval-diario'))
 for(let i=1;i<=80;i++)log=recordCarnival(log,new Date(Date.UTC(2027,0,i,15)).toISOString().slice(0,10),100+i,i%4,i%5)
 assert.equal(Object.keys(log).length,60)
 assert.ok(!log[key])
 assert.equal(medalDays(log),45)
})
test('Carnaval tiene cuatro escenarios Blender en el atlas offline (y no incluye herramientas QA)',()=>{
 const path='arcade/media/franco-carnaval.webp'
 assert.ok(statSync(path).size>15000)
 assert.ok(readFileSync('sw.js','utf8').includes(path))
 assert.ok(!readFileSync('sw.js','utf8').includes('franco-carnaval-qa.html'))
 assert.match(readFileSync('scripts/assets/render-franco-carnaval.py','utf8'),/JARDIN TROPICAL/)
})

test('Zumba guarda avance real una vez y lo sincroniza con la cuenta sin contaminar el porcentaje de las trivias',()=>{
 const game=perfectCarnival(3),date=Date.parse('2027-01-01T05:00:00Z'),row=francoProgressRow(game,'zumba:qa-full-match',date,'2027-01-01')
 assert.ok(row)
 assert.equal(row.score,game.points)
 assert.equal(row.total,39)
 assert.equal(row.correct,39)
 assert.equal(row.streak,39)
 assert.equal(row.win,true)
 assert.equal(row.accuracy,false)
 assert.equal(row.francoStats.challenges,4)
 assert.equal(progressMode(row),'Zumba con Franco')
 const map=new Map(),store={get:(k,f)=>map.has(k)?structuredClone(map.get(k)):f,set:(k,v)=>map.set(k,structuredClone(v))}
 assert.equal(upsertProgress(row,store).firstCompletion,true)
 assert.equal(upsertProgress({...row,date:date+10},store).firstCompletion,false)
 assert.equal(readProgress(store).length,1)
 assert.equal(summarizeProgress(readProgress(store)).quizTotal,0)
 assert.match(progressListHTML(readProgress(store)),/Zumba con Franco.*Carnaval.*39\/39 pasos/)
 const server=mergeProfileRows([], [{...row,detail:'nota privada',extra:'no se debe sincronizar'}],date+100)
 assert.equal(server.length,1)
 assert.deepEqual(server[0].francoStats,row.francoStats)
 assert.equal(server[0].detail,undefined)
 assert.equal(server[0].extra,undefined)
 assert.equal(mergeProfileRows(server,[row],date+200).length,1)
 assert.equal(mergeCloudRows([row],server).length,1)
 assert.equal(mergeCloudRows([],server)[0].francoStats.mode,'carnaval')
})
test('Progreso no registra ensayo, abandono ni inactividad; el cansancio es intento incompleto y no victoria',()=>{
 const practice=makeDance('ensayo')
 for(const n of practice.notes){advanceDance(practice,2000);if(practice.i===5)refuel(practice,'water');if(practice.i===9)refuel(practice,'energy');doStep(practice,n.dir)}
 const day='2027-01-01',id='zumba:test-result',date=Date.now()
 assert.equal(francoProgressRow(practice,id,date,day),null)
 const idle=makeDance('carnaval');advanceDance(idle,35000)
 assert.equal(francoProgressRow(idle,id,date,day),null)
 const partial=makeDance('carnaval');go(partial,0);doStep(partial,0);assert.equal(francoProgressRow(partial,id,date,day),null)
 go(partial,35000)
 const row=francoProgressRow(partial,id,date,day)
 assert.ok(row)
 assert.equal(row.completed,false)
 assert.equal(row.final,true)
 assert.equal(row.win,null)
 assert.match(progressListHTML([row]),/Interrumpida.*Sed/)
 assert.equal(mergeProfileRows([],[row],date+30000).length,1)
})
test('Un registro de Zumba no admite victorias sin pasos, puntajes falsificados, fechas imposibles ni estadísticas incoherentes',()=>{
 const valid=francoProgressRow(perfectCarnival(1),'zumba:test-valid',Date.parse('2027-01-01T10:00:00Z'),'2027-01-01')
 for(const patch of [{hits:999},{perfect:40},{streak:40},{points:999999},{points:2},{day:'2027-02-31'},{misses:1},{challenges:5},{reason:'ensayo'},{mode:'fiesta',total:70,rules:2}])assert.equal(normalizeFrancoStats({...valid.francoStats,...patch}),null)
 assert.deepEqual(mergeProfileRows([],[{...valid,francoStats:{...valid.francoStats,points:999999}},{...valid,id:'otro'}],valid.date),[])
 const [clean]=mergeProfileRows([],[{...valid,score:1234567,win:false,accuracy:true}],valid.date)
 assert.equal(clean.score,valid.score);assert.equal(clean.win,true);assert.equal(clean.accuracy,false)
 assert.equal(francoProgressFields(null),null)
})

test('Taller interactivo sin reloj: enseña cuatro pruebas, corrige errores y no concede puntos ni marcas',()=>{
 const g=training()
 assert.equal(g.done,false)
 for(let l=0;l<demos.length;l++){
  for(const move of demos[l].moves){
   assert.equal(demoCurrent(g).lesson,demos[l])
   const bad=move.answer==='wait'?0:(move.answer+1)%4
   const old=g.step
   assert.equal(demoAction(g,bad),false)
   assert.equal(g.step,old)
   assert.ok(g.feedback.length>0)
   assert.equal(demoAction(g,move.answer),true)
  }
 }
 assert.equal(g.done,true)
 assert.equal(g.hits,12)
 assert.equal(g.attempts,24)
 assert.equal(demoCurrent(g),null)
 const done=structuredClone(g)
 assert.equal(demoAction(g,1),false);assert.deepEqual(g,done)
 assert.equal(g.points,undefined)
 assert.equal(g.water,undefined)
})

test('Carnaval perdona el primer error de cada racha sin alterar los puntos de los pasos',()=>{
 const g=makeDance('carnaval',1),classic=makeDance('fiesta',1)
 for(const p of [g,classic]){go(p,0);doStep(p,0);assert.equal(p.students,3);go(p,1500);doStep(p,(p.notes[p.i].dir+1)%4)}
 assert.equal(g.students,3);assert.equal(classic.students,2)
 go(g,3000);doStep(g,(g.notes[g.i].dir+1)%4)
 assert.equal(g.students,2)
 go(g,4000);assert.ok(doStep(g,g.notes[g.i].dir));assert.equal(g.students,3);assert.equal(g.missStreak,0)
 go(g,5000);doStep(g,(g.notes[g.i].dir+1)%4);assert.equal(g.students,3)
 assert.equal(g.points,300)
})
