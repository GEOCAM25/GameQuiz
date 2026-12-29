import test from 'node:test'
import assert from 'node:assert/strict'
import {measureFlick} from '../arcade/flick.mjs'
import {drive,driver,circuits} from '../arcade/motor.mjs'
import {createMatch,begin,snapshot,addPlayer,tick} from '../arcade/engine.mjs'
import {drive as gp,circuit,tracks,grid} from '../arcade/formula.mjs'

test('El gesto manda · velocidad, efecto en ambos sentidos y toques cortos',()=>{
 const swipe=(duration,x=0)=>measureFlick([{x:0,y:130,t:0},{x,y:65,t:duration/2},{x:0,y:0,t:duration}],375)
 assert.ok(swipe(120).power>swipe(500).power)
 assert.equal(swipe(120).spin,0)
 assert.ok(swipe(8000).shot&&swipe(8000).power<swipe(500).power)
 assert.equal(measureFlick([{x:0,y:145,t:0},{x:50,y:0,t:95}],375).spin,0)
 assert.ok(swipe(140,22).spin<0&&swipe(140,-22).spin>0)
 assert.equal(measureFlick([{x:1,y:20,t:2},{x:1,y:15,t:32}],390).shot,false)
})
test('Salida por pista · cámara y 3 luces antes de iniciar el reloj',()=>{
 for(const [motorStart,c] of circuits.entries()){
  const r=createMatch({code:'SOLO',settings:{mode:'motor',motorStart}})
  addPlayer(r,{id:'me',name:'Prueba'},1000);begin(r,1000)
  const state=snapshot(r,'me',1100)
  assert.equal(state.question.prompt,c.name);assert.equal(state.startedAt,7000)
  tick(r,6999);assert.equal(r.phase,'countdown')
  tick(r,7000);assert.equal(r.phase,'playing');assert.equal(r.deadline-r.startedAt,75000)
 }
})
test('Costa Nitro · seguir recto choca, hay que girar para volver',()=>{
 for(const c of circuits){
  const p=driver()
  for(let i=0;i<500;i++)drive(p,c,1)
  assert.ok(p.wall&&p.miss);const d=p.z
  for(let i=0;i<30;i++)drive(p,c,1)
  assert.equal(p.z,d);assert.equal(p.speed,0)
  const side=p.wall
  for(let i=0;i<6;i++)drive(p,c,1-side)
  assert.ok(p.z>d&&Math.abs(p.x)<5.96)
 }
})
test('GP · tierra frena, anula el impulso y permite volver tras un choque',()=>{
 const c=circuit(tracks[0]),g=grid(c),road=grid(c)
 g.rivals=[];road.rivals=[];g.x=6.3;g.off=true;g.v=road.v=60
 for(let i=0;i<35;i++)for(const a of [g,road])gp(c,a,{gas:true,steer:0,boost:true},1/90)
 assert.ok(g.v<road.v*.7&&!g.boosting)
 g.x=8.24;g.yaw=.42;gp(c,g,{gas:true,steer:0},1/90);assert.equal(g.wall,1)
 for(let i=0;i<55;i++)gp(c,g,{gas:true,steer:-1},1/90)
 assert.ok(!g.wall&&g.x<8&&g.v>0)
})
