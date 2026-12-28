import test from 'node:test'
import assert from 'node:assert/strict'
import {rankMoves,tickLudo,goal} from '../arcade/ludo.mjs'
import {poolGuide,bowlingReplay,standingPins} from '../arcade/shot-tools.mjs'
import {rackPool,simulatePool} from '../arcade/pool.mjs'
import {simulateBowl,ALL_PINS,settleBowlLane,newBowlingLane} from '../arcade/bowling.mjs'

test('Ludo · sugerencia y CPU coinciden al capturar, respetan estrellas y priorizan la meta',()=>{
 const g={turn:0,seats:[{id:'a',name:'Ana',color:0,pieces:[0,5,-1,goal],captures:0},{id:'b',color:2,pieces:[29,34]}],die:3,seq:7}
 const copy=structuredClone(g)
 const [capture,safe]=rankMoves(g)
 assert.deepEqual(g,copy)
 assert.equal(capture.piece,0);assert.equal(capture.label,'Captura')
 assert.equal(safe.label,'A salvo');assert.equal(safe.caught,0)
 tickLudo({ludo:g,deadline:100,code:'SOLO'},110)
 assert.deepEqual(g.seats[1].pieces,[-1,34]);assert.equal(g.turn,0)
 copy.seats[0].pieces[1]=goal-3
 assert.equal(rankMoves(copy)[0].label,'Meta')
 copy.die=6
 assert.ok(rankMoves(copy).some(m=>m.label==='Salir'))
})
test('Pool · la guía considera el grupo, la potencia y el contacto con la primera bola',()=>{
 const g={balls:rackPool(),turn:0,groups:[null,null],variant:'normal'}
 const hit=poolGuide(g,0,.95)
 assert.equal(hit.target.id,simulatePool(g.balls,0,.95,false).first)
 assert.equal(hit.legal,true);assert.ok(hit.outgoing.length<2)
 assert.equal(poolGuide(g,0,.1).kind,'stop')
 assert.equal(poolGuide(g,Math.PI/2,.95).kind,'rail')
 assert.equal(poolGuide(g,-Math.PI/4,.95).kind,'pocket')
 g.groups[0]='stripes'
 assert.equal(poolGuide(g,0,.95).legal,false)
 g.balls.forEach(b=>{if(b.id!==0&&b.id!==8)b.down=true})
 assert.equal(poolGuide(g,0,.95).legal,true)
})
test('Bowling · la revisión reproduce el impacto sin modificar la siguiente tirada',()=>{
 const live=newBowlingLane(0,3)
 assert.equal(bowlingReplay(live),null)
 for(const x of [0,42]){
   const sim=simulateBowl(live.standing,{x,angle:x?.1:0,power:.68,spin:0})
   live.shot={...sim,at:120,readyAt:120+sim.duration}
   const replay=bowlingReplay(live)
   assert.equal(standingPins(replay.lane,replay.at),live.standing)
   assert.ok(replay.at>120)
   assert.equal(replay.at+replay.duration/2,live.shot.readyAt)
   settleBowlLane(live,live.shot,live.shot.readyAt)
   const copy=structuredClone(live)
   assert.equal(standingPins(replay.lane,Infinity),sim.standing)
   assert.deepEqual(live,copy)
 }
 assert.equal(standingPins({standing:ALL_PINS},0),ALL_PINS)
})
