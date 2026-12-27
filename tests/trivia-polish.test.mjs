import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {CATEGORIES,LEARN,ENGLISH} from '../arcade/catalog.mjs'
import {makeRounds,mergeTriviaRecent,triviaKey,createMatch,addPlayer,begin,tick,snapshot,answer,gameAction,nextRound} from '../arcade/engine.mjs'
import {EASY} from '../arcade/easy.mjs'
import {EXTRA} from '../arcade/trivia-extra.mjs'
import {triviaVisual,triviaPhotoAssets} from '../arcade/trivia-images.mjs'
const bank=k=>['learn','english'].includes(k)?[]:JSON.parse(readFileSync('data/'+k+'.json')).questions
test('no repite preguntas ni siquiera con nueva semilla, hasta agotar todas las disponibles',()=>{
 for(const [category] of CATEGORIES){
  const full=new Set([...(category==='learn'?LEARN:category==='english'?ENGLISH:bank(category)),...(EASY[category]||[]),...(EXTRA[category]||[])].map(q=>triviaKey(q.q)));
  let recent=[], first=makeRounds({mode:'trivia',category,bank:bank(category),count:30,seed:9128});
  const all=new Set(first.map(q=>q.triviaKey))
  assert.equal(all.size,first.length,category)
  for(let i=0;i<4;i++){
   const rounds=makeRounds({mode:'trivia',category,bank:bank(category),count:6,seed:i,recent});
   const fresh=rounds.filter(q=>!recent.includes(q.triviaKey))
   assert.equal(fresh.length,Math.min(6,[...full].filter(id=>!recent.includes(id)).length),category)
   assert.equal(new Set(rounds.map(q=>q.triviaKey)).size,rounds.length,category)
   recent=mergeTriviaRecent(recent,rounds.map(q=>q.triviaKey))
  }
 }
 const category='onepiece';let recent=[]
 for(let i=0;i<20;i++){const rounds=makeRounds({mode:'trivia',category,bank:bank(category),count:8,seed:i,recent});if(i<18)assert.ok(rounds.every(q=>!recent.includes(q.triviaKey)));recent=mergeTriviaRecent(recent,rounds.map(q=>q.triviaKey))}
 assert.equal(triviaKey('¿Qué es esto?'),triviaKey('Que es esto'))
})
function group(){
 const r=createMatch({code:'ABCDE',seed:42,settings:{mode:'trivia',category:'onepiece',count:6,time:15}});
 const h=addPlayer(r,{id:'h',name:'Ricardo'},0),g=addPlayer(r,{id:'g',name:'Invitado'},0)
 begin(r,0,bank('onepiece'));tick(r,3000);return {r,h,g}
}
test('pausa grupal conserva tiempo y respuestas, permite reanudar 3 s antes de jugar',()=>{
 const {r,h,g}=group(),q=r.rounds[0],deadline=r.deadline;
 answer(r,h.id,q.answer,q.id,5000);
 gameAction(r,g,{type:'pause'},6000);assert.equal(r.pause.until,96000)
 assert.equal(snapshot(r,h.id,20000).pause.name,'Invitado')
 assert.equal(snapshot(r,g.id,20000).question.answer,undefined)
 assert.throws(()=>answer(r,g.id,q.answer,q.id,20000),/pausa/)
 tick(r,30000);assert.equal(r.phase,'playing')
 gameAction(r,g,{type:'resume'},30000);assert.equal(r.pause.resumeAt,33000)
 tick(r,32999);assert.ok(r.pause)
 tick(r,33000);assert.equal(r.pause,null);assert.equal(r.deadline,deadline+27000)
 assert.throws(()=>gameAction(r,g,{type:'pause'},33001),/Ya usaste/)
 answer(r,g.id,q.answer,q.id,33001);assert.equal(r.phase,'reveal')
 assert.equal(r.answers.h.elapsed,2000);assert.equal(r.answers.g.elapsed,3001)
})
test('reanudación automática después de 90 s y 3 s, aunque el jugador pierda conexión',()=>{
 const {r,h,g}=group(),deadline=r.deadline
 gameAction(r,g,{type:'pause'},4000);g.connected=false
 tick(r,94000);assert.equal(r.pause.resumeAt,97000)
 tick(r,96999);assert.ok(r.pause)
 tick(r,97000);assert.equal(r.pause,null);assert.equal(r.deadline,deadline+93000)
 assert.equal(r.phase,'playing')
 tick(r,r.deadline);assert.equal(r.phase,'reveal')
 nextRound(r,r.deadline);assert.equal(r.pause,null);assert.deepEqual(r.pauseUsed,[])
})
test('misma sala conserva historial por categoría después del regreso al lobby',()=>{
 const {r}=group(),prior=r.rounds.map(q=>q.triviaKey)
 r.phase='lobby';r.seed=84;begin(r,20000,bank('onepiece'))
 assert.ok(r.rounds.every(q=>!prior.includes(q.triviaKey)))
})

test('imágenes locales y atribuidas, con varias vistas por categoría y selección sin revelar respuesta',()=>{
 assert.ok(triviaPhotoAssets.length>=75)
 for(const src of triviaPhotoAssets)assert.ok(existsSync(src),src)
 for(const [category] of CATEGORIES){
  const images=Array.from({length:15},(_,i)=>triviaVisual(category,{q:'Pregunta de prueba',o:['Zzz desconocido'],c:0},i))
  assert.ok(new Set(images.map(x=>x.src)).size>=5,category)
  for(const image of images){assert.ok(existsSync(image.src));assert.ok(image.alt&&image.credit&&image.source.startsWith('https://commons.wikimedia.org/wiki/File:')&&image.license)}
 }
})
