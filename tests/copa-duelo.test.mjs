import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cupStanding,tracks,circuit,drive,cupGrid,raceOrder,validStages,position,clamp} from '../arcade/formula.mjs'
import {snakeDuel,advanceDuel,turnSnake} from '../arcade/snake.mjs'
import {galleryAction,startGallery,galleryPublic,models} from '../arcade/art-game.mjs'

test('Copa completa · las cuatro clasificaciones guardadas recuperan el mismo podio',()=>{
 for(const level of ['rookie','normal','pro']){
   const stages=[]
   for(const [i,spec] of tracks.entries()){
     const track=circuit(spec),g=cupGrid(track,level,i)
     for(let step=0;step<18000&&!g.finish;step++){
       const road=track.at(g.d)
       drive(track,g,{assist:true,gas:true,steer:clamp((track.at(g.d+g.v*.07).curve-.011*g.x-.225*g.yaw)*Math.max(.007*g.v*g.v,13.34),-1,1),boost:Math.abs(road.curve)<.002},1/90)
     }
     assert.ok(g.finish);const order=raceOrder(g)
     assert.equal(order.indexOf(5)+1,position(g))
     stages.push(order);assert.ok(validStages(stages))
     const rows=cupStanding(stages)
     assert.deepEqual(rows,cupStanding(JSON.parse(JSON.stringify(stages))))
     assert.equal(rows.reduce((v,x)=>v+x.points,0),88*(i+1))
   }
   assert.equal(cupStanding(stages).length,6)
 }
})
test('Copa · empates por posición reciente y descarte de datos incorrectos',()=>{
 const r=cupStanding([[0,1,2,3,4,5],[1,0,2,3,4,5]])
 assert.equal(r[0].id,1);assert.equal(r[0].points,43)
 for(const v of [null,{},[[0,1,1,2,3,4]],[[1,2,3,4,5,6]],[[0,1,2,3,4]]])assert.equal(validStages(v),false)
})
test('Duelo · choques de frente, intercambio de cabezas y doble choque en el muro empatan',()=>{
 for(const [a,b] of [[100,102],[100,101],[23,24]]){
   const g=snakeDuel()
   g.snakes[0].body=[a,a-1];g.snakes[1].body=[b,b+1]
   advanceDuel(g)
   assert.ok(g.over);assert.equal(g.winner,null)
 }
})
test('Duelo · frutas simultáneas, quinta fruta, cruces y límites',()=>{
 const g=snakeDuel('wrap')
 for(let i=0;i<6;i++)advanceDuel(g,()=>0)
 assert.deepEqual(g.snakes.map(s=>s.eaten),[1,1])
 assert.equal(new Set(g.fruits).size,2)
 assert.ok(g.fruits.every(k=>g.snakes.every(s=>!s.body.includes(k))))
 g.snakes[0].eaten=4;g.fruits=[156,100];advanceDuel(g)
 assert.equal(g.winner,0)
 const h=snakeDuel()
 turnSnake(h.snakes[1],2)
 for(let i=0;i<7;i++)advanceDuel(h)
 assert.equal(h.winner,0)
 const v=snakeDuel('wrap')
 v.snakes[0].body=[119,118];advanceDuel(v)
 assert.equal(v.snakes[0].body[0],96)
})
test('Duelo · se puede entrar a una cola que se retira, pero no a una que crece',()=>{
 for(const grows of [false,true]){
   const g=snakeDuel()
   g.snakes[0].body=[100,99];g.snakes[1].body=[125,101];g.snakes[1].dir=2
   if(grows)g.fruits[0]=149
   advanceDuel(g)
   assert.equal(g.over,grows)
   if(grows)assert.equal(g.winner,1)
 }
})
test('Pinceles · modelos, tiempos limitados, dibujos ocultos y turnos sin reloj',()=>{
 assert.equal(models.length,18)
 for(const [code,seconds,duration] of [['NUBE',90,90],['NUBE',300,300],['NUBE',0,180],['SOLO',300,0]]){
   const r={code,hostId:'one',players:['one','two'].map(id=>({id,connected:true})),settings:{mode:'galeria'}}
   startGallery(r,100)
   const roundId=r.rounds[0].id
   galleryAction(r,r.players[0],{kind:'pick',model:17,seconds,roundId},110)
   assert.equal(r.deadline,duration?110+duration*1000:0)
   galleryAction(r,r.players[0],{kind:'draw',lines:['00ffff'],roundId},500)
   assert.deepEqual(galleryPublic(r,'two').art,[])
   assert.equal(galleryPublic(r,'two').model,17)
 }
})
