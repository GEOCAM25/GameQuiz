import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {deckFor,goals,duelBanks,newDuel,readyUp,freeze,resume,advanceDuel,choose,questionOf,signature,shortQuestions} from '../arcade/duel-engine.mjs'
import {curatedDuelBank} from '../arcade/duel-questions.mjs'
import {createMatch,addPlayer,begin,answer,nextRound,tick,snapshot} from '../arcade/engine.mjs'
import {practiceRoom,missed} from '../arcade/practice.mjs'

const bank=id=>JSON.parse(readFileSync('data/'+id+'.json')).questions
const game=(goal=3)=>newDuel(goal,deckFor('numbers',[],42))
function ready(s){
  readyUp(s,0,0)
  readyUp(s,1,100)
  advanceDuel(s,2500)
}
test('duelo · 26 categorías con preguntas cortas, opciones únicas y soluciones',()=>{
  assert.equal(Object.keys(duelBanks).length,26)
  assert.ok(curatedDuelBank().length>=200)
  for(const cat in duelBanks){
    const source=curatedDuelBank(cat)
    assert.ok(shortQuestions(source).length>=2,cat)
    const deck=deckFor('trivia',source,173)
    for(const q of deck){
      const original=source.find(o=>o.q===q.prompt)
      assert.equal(original.o[original.c],q.options[q.answer])
      assert.ok(q.prompt.length<=63&&q.options.every(o=>o.length<=17))
      assert.equal(q.category,cat)
    }
  }
})
test('duelo · surtido prioriza 8 preguntas normales de categorías variadas en cada 12',()=>{
  for(let seed=0;seed<128;seed++){
    const deck=deckFor('mix',[],seed)
    const first=deck.slice(0,12)
    assert.equal(first[0].kind,'trivia')
    assert.equal(first.filter(q=>q.kind==='trivia').length,8)
    assert.equal(first.filter(q=>q.kind==='numbers').length,2)
    assert.equal(first.filter(q=>q.kind==='sequence').length,1)
    assert.equal(first.filter(q=>q.kind==='stroop').length,1)
    assert.equal(new Set(first.filter(q=>q.kind==='trivia').map(q=>q.category)).size,8)
    assert.equal(new Set(first.map(signature)).size,12)
    const replay=deckFor('mix',[],seed,first)
    assert.ok(replay.slice(0,12).every(q=>!first.map(signature).includes(signature(q))))
  }
})
test('duelo · cálculo básico sin multiplicaciones grandes ni resultados negativos',()=>{
  for(let seed=0;seed<24;seed++){
    const d=deckFor('numbers',[],seed)
    for(const q of d){
      const [,x,op,y]=q.prompt.match(/^(\d+) ([+−×]) (\d+)$/)
      const a=+x,b=+y,result=op==='+'?a+b:op==='−'?a-b:a*b
      assert.ok(a<=10&&b<=10&&result>=0)
      if(op==='×')assert.ok(a<=5&&b<=5);else assert.ok(result<=20)
      assert.equal(+q.options[q.answer],result)
      assert.equal(new Set(q.options).size,4)
    }
    for(const q of deckFor('sequence',[],seed)){
      const values=q.prompt.match(/\d+/g).map(Number),step=values[1]-values[0]
      assert.ok([1,2,5].includes(step))
      assert.equal(+q.options[q.answer],values.at(-1)+step)
    }
  }
})
test('duelo · una persona sola no puede iniciar ni adelantarse',()=>{
  const s=game();readyUp(s,0,2);readyUp(s,0,4);advanceDuel(s,9000)
  assert.equal(s.phase,'ready')
  readyUp(s,1,10000);assert.equal(s.phase,'countdown')
  assert.ok(!choose(s,0,0,10100))
  assert.deepEqual(s.scores,[0,0])
})
test('duelo · un acierto simultáneo da solo un punto y el error beneficia al rival',()=>{
  const s=game();ready(s)
  const a=questionOf(s).answer
  assert.ok(choose(s,0,a,2750))
  assert.ok(!choose(s,1,a,2750))
  assert.deepEqual(s.scores,[1,0])
  advanceDuel(s,s.deadline)
  choose(s,0,(questionOf(s).answer+1)%4,s.started+300)
  assert.deepEqual(s.scores,[1,1]);assert.deepEqual(s.fastest,[250,null])
})
test('duelo · la pausa descuenta el tiempo fuera del juego',()=>{
  const s=game();ready(s)
  freeze(s,3000);advanceDuel(s,50000)
  assert.equal(s.phase,'pause')
  assert.ok(!choose(s,1,0,50500))
  resume(s,53000)
  choose(s,1,questionOf(s).answer,53200)
  assert.equal(s.fastest[1],700)
})
test('duelo · dos rondas sin respuestas detienen el avance',()=>{
  const s=game();ready(s)
  for(let i=0;i<2;i++){
    assert.equal(choose(s,1,questionOf(s).answer,s.deadline),false)
    advanceDuel(s,s.deadline)
  }
  assert.equal(s.phase,'ready');assert.deepEqual(s.scores,[0,0])
})
test('duelo · cada meta admite un marcador ajustado y un único ganador',()=>{
  for(const n of goals){
    const s=game(n);ready(s)
    for(let i=0;i<2*n-1;i++){
      choose(s,i%2,questionOf(s).answer,s.started+110)
      advanceDuel(s,s.deadline)
    }
    assert.equal(s.phase,'finish');assert.equal(s.winner,0)
    assert.deepEqual(s.scores,[n,n-1])
    assert.equal(s.recaps.length,2*n-1)
    assert.equal(choose(s,1,0,999999),false)
  }
})
test('repaso · solo fallos y tiempos agotados sin alterar la copa original',()=>{
  const original=createMatch({code:'SOLO',seed:12345,settings:{mode:'party',day:'20261223',count:6}})
  const p={id:'local',name:'Zorro'}
  addPlayer(original,p,0);begin(original,0)
  let now=2000
  for(let i=0;i<6;i++){
    const q=original.rounds[i];now+=(q.studyMs||q.waitMs||0)+100
    if(i%2)answer(original,'local',q.answer,q.id,now)
    else{now=original.deadline;tick(original,now)}
    nextRound(original,now+=10)
  }
  const backup=structuredClone(original)
  assert.equal(missed(original).length,3)
  const review=practiceRoom(original,p,47,now)
  assert.equal(review.settings.day,undefined)
  assert.equal(review.rounds.length,3)
  assert.ok(review.settings.practice)
  for(const q of review.rounds){
    const old=original.rounds.find(a=>a.kind===q.kind)
    assert.equal(old.options?.[old.answer]??old.answer,q.options?.[q.answer]??q.answer)
    now=review.startedAt+(q.studyMs||q.waitMs||0)+100
    answer(review,'local',q.answer,q.id,now)
    nextRound(review,now+50)
  }
  assert.equal(snapshot(review,'local').phase,'results')
  assert.equal(missed(review).length,0)
  assert.deepEqual(original,backup)
})
