import test from 'node:test'
import assert from 'node:assert/strict'
import {stepValue,precisionField,cueStrike} from '../arcade/precision.mjs'
import {footballRenderTarget} from '../arcade/football-motion.mjs'
import {createMatch,addPlayer,begin,tick} from '../arcade/engine.mjs'
test('fine controls clamp, wrap aim, preserve decimals and accessible touch labels',()=>{
 assert.equal(stepValue(180,-180,180,1,1,true),-180)
 assert.equal(stepValue(-180,-180,180,1,-1,true),180)
 assert.equal(stepValue(.1,-8.5,8.5,.1,1),.2)
 assert.equal(stepValue(100,4,100,1,1),100)
 assert.equal(stepValue(4,4,100,1,-1),4)
 const html=precisionField({name:'Dirección',id:'direction',output:'angle',min:-180,max:180,value:0,wrap:true})
 assert.match(html,/for="direction"/);assert.match(html,/Aumentar Dirección/);assert.match(html,/Reducir Dirección/);assert.match(html,/data-wrap="1"/)
})
test('cue strike derives true shot direction/time and never alters frames',()=>{
 const frames=[[[250,250]],[[270,270]],[[300,300]]],before=JSON.stringify(frames)
 const s=cueStrike(frames,1135,1000)
 assert.equal(s.x,250);assert.equal(s.z,250);assert.ok(Math.abs(s.angle-Math.PI/4)<1e-9);assert.ok(s.travel>14)
 assert.equal(cueStrike(frames,1280,1000),null);assert.equal(cueStrike(frames,999,1000),null);assert.equal(JSON.stringify(frames),before)
})
test('football visual prediction responds but stays bounded and freezes on goals',()=>{
 const seat={x:12,z:23,vx:5,vz:2,stamina:1},before={...seat}
 assert.deepEqual(footballRenderTarget(seat,{phase:'goal',own:true,input:{dx:1,dz:1},age:8}),{x:12,z:23})
 const target=footballRenderTarget(seat,{own:true,input:{dx:1,dz:0,sprint:true},age:8})
 assert.ok(target.x<=15.3&&target.x>12);assert.equal(target.z,23)
 const rival=footballRenderTarget({x:0,z:0,vx:5,vz:2},{age:8})
 assert.equal(rival.x,1);assert.equal(rival.z,.4);assert.deepEqual(seat,before)
})
test('football kickoff gives first possession and conceding team next possession',()=>{
 const room=createMatch({code:'SOLO',seed:1,settings:{mode:'football',footballSize:1,footballTime:90}})
 addPlayer(room,{id:'p',name:'Prueba'},0);begin(room,0);tick(room,3100)
 const g=room.football;assert.equal(g.ball.owner,'p');assert.equal(g.event.team,0)
 g.ball.owner=null;g.ball.x=0;g.ball.z=-23.9;g.ball.vz=-20;g.ball.freeUntil=g.simAt+1000
 tick(room,g.simAt+100);assert.equal(g.score[0],1);assert.equal(g.phase,'goal')
 tick(room,g.until+250);assert.equal(g.phase,'playing');assert.equal(g.seats.find(s=>s.id===g.ball.owner)?.team,1)
})
