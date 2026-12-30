import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {MODES,CATEGORIES} from '../arcade/catalog.mjs'
import {makeRounds,createMatch,addPlayer,begin,snapshot,answer,tick,nextRound,gameAction,seeded} from '../arcade/engine.mjs'
import {makeBingoCard} from '../arcade/party-games.mjs'
import {cupDay,cupSettings,finishCup,medal} from '../arcade/cup.mjs'
const bank=c=>JSON.parse(readFileSync('data/'+c+'.json')).questions
function start(mode,n=1){
 const r=createMatch({code:n===1?'SOLO':'ABCDE',seed:12,settings:{mode,count:6,time:15}})
 for(let i=0;i<n;i++)addPlayer(r,{id:'p'+i,name:'Águila '+i},0)
 begin(r,0);return r
}
test('46 categorías y 4849 preguntas externas válidas',()=>{
 let total=0
 for(const [key] of CATEGORIES){
  const questions=['learn','english'].includes(key)?[]:bank(key)
  total+=questions.length
  assert.equal(new Set(questions.map(q=>q.q)).size,questions.length,key)
  for(const q of questions){
    assert.ok(q.q.trim()&&q.o[q.c])
    assert.equal(new Set(q.o).size,4)
  }
  const rounds=makeRounds({mode:'trivia',category:key,bank:questions,count:30})
  assert.ok(rounds.length>=6)
  for(const q of rounds)assert.ok(q.options[q.answer])
 }
 assert.equal(total,4849)
})
test('38 modalidades y sus portadas',()=>{
 assert.equal(MODES.length,38)
 for(const {id} of MODES){
  assert.ok(existsSync('arcade/media/'+id.replace(/-online$/,'')+(id==='football'?'.svg':'.webp')))
  if(id==='cruci'){assert.equal(JSON.parse(readFileSync('data/cruci-chile.json')).levels.length,20);continue}
  if(MODES.find(m=>m.id===id).soloOnly)continue
  const room=start(id,['duel-online','pool','snake-online'].includes(id)?2:3)
  tick(room,3000)
  assert.notEqual(room.phase,'lobby')
  assert.equal(snapshot(room,'p0',3000).me,'p0')
 }
})
test('medianoche chilena, mismas seis rondas y renovación de la copa',()=>{
 const day=cupDay(Date.parse('2026-12-23T02:59:59Z'))
 assert.equal(day,'20261222')
 assert.equal(cupDay(Date.parse('2026-12-23T03:00:00Z')),'20261223')
 const spec=cupSettings(day)
 const generate=()=>makeRounds({...spec,seed:+day,bank:bank(spec.category)})
 const first=generate()
 assert.deepEqual(generate(),first)
 assert.equal(new Set(first.map(x=>x.kind)).size,6)
 const a=finishCup(null,day,5500,6),b=finishCup(a,day,100,1),c=finishCup(b,'20261223',2000,2)
 assert.deepEqual([b.best,b.attempts,c.best,c.bestEver,c.attempts],[5500,2,2000,5500,1])
 assert.deepEqual([0,2,4,6].map(medal),['','Bronce','Plata','Oro'])
})
test('seis aciertos sin esperas, puntaje, racha y resultado',()=>{
 const r=start('party');let now=r.startedAt
 for(let i=0;i<6;i++){
  tick(r,now)
  const q=r.rounds[i]
  now+=(q.studyMs||q.waitMs||0)
  assert.equal(snapshot(r,'p0',now).question.answer,undefined)
  answer(r,'p0',q.answer,q.id,now)
  assert.equal(r.phase,'reveal')
  assert.equal(r.players[0].streak,i+1)
  nextRound(r,now+=10)
 }
 assert.equal(r.phase,'results')
 assert.equal(r.history.length,6)
 assert.equal(r.players[0].score,6*950+450)
})
test('si vence el tiempo se corta la racha y se puede continuar',()=>{
 const r=start('trivia');const q=r.rounds[0]
 answer(r,'p0',q.answer,q.id,r.startedAt)
 nextRound(r,r.startedAt+55)
 tick(r,r.deadline)
 assert.equal(r.phase,'reveal')
 assert.equal(r.players[0].streak,0)
 assert.equal(snapshot(r,'p0').myAnswer,null)
})
test('no se puede contestar durante la memorización',()=>{
 const r=start('memory')
 assert.throws(()=>answer(r,'p0',1,r.rounds[0].id,r.startedAt))
 assert.equal(snapshot(r,'p0',r.startedAt+4000).question.study,null)
})
test('adelantarse en reflejos consume el intento',()=>{
 const r=start('reaction')
 const result=answer(r,'p0','go',r.rounds[0].id,r.startedAt)
 assert.ok(result.early);assert.equal(result.points,0)
})
test('la segunda respuesta no cambia el resultado ni se filtra la solución',()=>{
 const r=start('trivia',2), q=r.rounds[0]
 answer(r,'p0',q.answer,q.id,3001)
 answer(r,'p0',(q.answer+1)%4,q.id,3002)
 const second=snapshot(r,'p1',3010)
 assert.equal(second.question.answer,undefined);assert.equal(second.players[0].score,0)
 answer(r,'p1',q.answer,q.id,3020)
 assert.equal(r.phase,'reveal');assert.equal(r.players[0].score,950)
})
test('cartones con 15 números distintos, 5 por fila, y bingo completo',()=>{
 const rng=seeded(37)
 for(let i=0;i<300;i++){
  const c=makeBingoCard(rng)
  assert.equal(new Set(c.flat().filter(Boolean)).size,15)
  assert.ok(c.every(row=>row.filter(Boolean).length===5))
 }
 const r=start('bingo'),p=r.players[0]
 const act=(kind,number)=>gameAction(r,p,{type:'bingo',kind,number},(r.bingo.called.length+1)*2001)
 assert.throws(()=>act('bingo'))
 for(let i=0;i<90;i++)act('draw')
 for(const n of r.bingo.cards.p0.flat().filter(Boolean))act('mark',n)
 act('line');act('bingo')
 assert.equal(r.phase,'results');assert.equal(p.score,1300)
})
test('roles privados y cambio de fase del impostor',()=>{
 const r=start('impostor',4)
 const spy=r.impostor.impostors[0],other=r.players.find(p=>p.id!==spy)
 assert.equal(snapshot(r,spy).impostor.word,null)
 assert.ok(snapshot(r,other.id).impostor.word)
 tick(r,r.deadline);assert.equal(r.phase,'spy-clue')
})
