import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGameServer} from '../server.mjs'
import {DUEL_TIE_MS} from '../arcade/duel-online.mjs'
import {deckFor} from '../arcade/duel-engine.mjs'
import {createMatch,addPlayer,begin,tick,gameAction,snapshot} from '../arcade/engine.mjs'

function local(goal=3){
 const room=createMatch({code:'ABCDE',seed:42,settings:{mode:'duel-online',duelGoal:goal}})
 for(const id of ['A','B'])addPlayer(room,{id,name:id},0)
 begin(room,0);return room
}
function answer(room,side,value,at){
 return gameAction(room,room.players[side],{type:'duelAnswer',roundId:room.rounds[room.index].id,value},at)
}
test('duelo remoto: dos jugadores, pregunta oculta durante cuenta regresiva, respuesta privada',()=>{
 const room=local()
 assert.throws(()=>addPlayer(room,{id:'C',name:'C'},0),/solo dos/)
 assert.equal(snapshot(room,'A',0).duel.question,null)
 tick(room,room.startedAt);const q=room.rounds[0]
 assert.equal(snapshot(room,'A',room.startedAt).duel.question.answer,undefined)
 answer(room,0,q.answer,room.startedAt+20)
 assert.equal(snapshot(room,'A',room.startedAt+20).duel.submitted,true)
 assert.equal(snapshot(room,'B',room.startedAt+20).duel.submitted,false)
 assert.equal(snapshot(room,'B',room.startedAt+20).duel.selection,undefined)
 assert.deepEqual(room.players.map(p=>p.score),[0,0])
 answer(room,1,(q.answer+1)%4,room.startedAt+20+DUEL_TIE_MS-1)
 assert.equal(room.phase,'duel-reveal');assert.equal(room.duel.outcome.reason,'tie')
 assert.deepEqual(room.players.map(p=>p.score),[0,0])
 assert.equal(snapshot(room,'B',room.startedAt+200).duel.question.answer,q.answer)
})
test('duelo remoto: primer acierto, error entrega punto y la meta finaliza',()=>{
 const room=local();let at=room.startedAt
 for(let i=0;i<3;i++){
  tick(room,at);const q=room.rounds[room.index]
  if(i%2===0)answer(room,0,q.answer,at+300)
  else answer(room,1,(q.answer+1)%4,at+300)
  tick(room,at+300+DUEL_TIE_MS)
  assert.equal(room.players[0].score,i+1)
  assert.equal(room.players[1].score,0)
  assert.throws(()=>answer(room,1,q.answer,at+1000),/ronda/)
  tick(room,room.deadline);at=room.startedAt
 }
 assert.equal(room.phase,'results');assert.equal(room.duel.winner,'A')
})
test('transporte Node local: conectar al dueño e invitado y entrar a duelo',async t=>{
 const game=createGameServer()
 await new Promise(done=>game.server.listen(0,'127.0.0.1',done));t.after(()=>game.close())
 const base='http://127.0.0.1:'+game.server.address().port+'/api/'
 const post=async(path,data,token)=>{const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});assert.ok(r.ok);return r.json()}
 const a=await post('create',{name:'A',settings:{mode:'duel-online'}})
 const b=await post('join',{name:'B',code:a.state.code})
 await post('action',{type:'ready',ready:true},b.token)
 const s=await post('action',{type:'start'},a.token)
 assert.equal(s.state.phase,'duel-countdown')
})
