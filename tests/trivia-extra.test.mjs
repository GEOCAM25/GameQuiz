import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CATEGORIES,LEARN,ENGLISH} from '../arcade/catalog.mjs'
import {EASY} from '../arcade/easy.mjs'
import {EXTRA} from '../arcade/trivia-extra.mjs'
import {triviaKey,makeRounds} from '../arcade/engine.mjs'
test('526 preguntas nuevas en 46 categorías, válidas y sin duplicados del banco anterior',()=>{
 assert.equal(Object.keys(EXTRA).length,CATEGORIES.length)
 assert.equal(Object.values(EXTRA).flat().length,526)
 for(const [category] of CATEGORIES){
  const original=category==='learn'?LEARN:category==='english'?ENGLISH:JSON.parse(readFileSync('data/'+category+'.json')).questions
  const seen=new Set([...original,...(EASY[category]||[])].map(q=>triviaKey(q.q)))
  assert.ok(EXTRA[category].length>=10)
  for(const q of EXTRA[category]){
   assert.ok(q.q.trim()&&q.explanation.trim()&&q.o.length===4&&new Set(q.o).size===4&&q.o[q.c])
   const id=triviaKey(q.q);assert.ok(!seen.has(id),category+': '+q.q);seen.add(id)
  }
  const rounds=makeRounds({mode:'trivia',category,bank:original,count:6,recent:original.concat(EASY[category]||[]).map(q=>triviaKey(q.q))})
  assert.ok(rounds.every(q=>EXTRA[category].some(x=>triviaKey(x.q)===q.triviaKey)),category)
 }
})
