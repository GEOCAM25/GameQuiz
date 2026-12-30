import {test} from 'node:test'
import assert from 'node:assert/strict'
import {challengeURL,parseChallenge,challengeInitialChoice,challengeResult} from '../arcade/challenge.mjs'
import {createMatch,addPlayer,begin,snapshot,gameAction} from '../arcade/engine.mjs'
import {crossCourse,crossObstacles} from '../arcade/rush-cross.mjs'
const root='https://geocam25.github.io/GameQuiz/'
const saved={token:'temporary',code:'ABCDE'}
test('Un reto de un amigo tiene prioridad visible, sin borrar una sesión guardada',()=>{
 const challenge=parseChallenge(root+'?juego=fruit&marca=120&serie=42')
 assert.equal(challengeInitialChoice(saved,'',challenge),'choose')
 assert.equal(challengeInitialChoice(null,'',challenge),'challenge')
 assert.equal(challengeInitialChoice(saved,'WXYZ1',challenge),'normal')
 assert.equal(challengeInitialChoice(saved,'',parseChallenge(root+'?juego=fruit')),'normal')
 assert.deepEqual(saved,{token:'temporary',code:'ABCDE'})
})
test('Las marcas muestran victoria, empate, diferencia y rechazan valores inválidos',()=>{
 assert.deepEqual(challengeResult(120,100),{target:100,delta:20,kind:'beat',title:'¡Reto superado!'})
 assert.equal(challengeResult(120,120).kind,'tie')
 assert.equal(challengeResult(50,120).delta,-70)
 assert.equal(challengeResult(50,120).kind,'retry')
 assert.equal(challengeResult(5,null),null)
 assert.equal(challengeResult(5,-1),null)
})
test('Los cuatro desafíos reproducibles comparten serie; las partidas online comparten solo el juego',()=>{
 for(const mode of ['fruit','tower','odd','cross']){
  const match={code:'SOLO',seed:42,settings:{mode,count:8,time:25,difficulty:'normal',category:'chile'}}
  const u=challengeURL(root+'?room=ABCDE&token=PRIVATE#x',mode,match,120)
  const data=parseChallenge(u);assert.equal(data.config.target,120);assert.equal(data.config.challengeSeed,42)
  if(['odd','cross'].includes(mode))assert.equal(data.config.rushVersion,3)
  assert.ok(!u.includes('PRIVATE')&&!u.includes('ABCDE'))
  assert.equal(challengeURL(root,mode,{...match,code:'ABCDE'},120),root+'?juego='+mode)
 }
})
function round(mode,seed,version){
 const room=createMatch({code:'SOLO',seed,settings:{mode,rushVersion:version}});addPlayer(room,{id:'local',name:'Prueba'},50000);begin(room,50000);return room
}
test('Los retos anteriores mantienen sus reglas de tablero original y los nuevos usan las mejoras',()=>{
 const old=parseChallenge(root+'?juego=odd&serie=123&marca=100'),modern=parseChallenge(root+'?juego=odd&serie=123&marca=100&reglas=2')
 assert.equal(old.config.rushVersion,1);assert.equal(modern.config.rushVersion,2)
 const legacy=round('odd',123,old.config.rushVersion),now=round('odd',123,modern.config.rushVersion)
 let time=53001;let l=snapshot(legacy,'local',time);let m=snapshot(now,'local',time)
 assert.equal(l.rush.board.theme,'emoji');assert.notEqual(m.rush.board.theme,'emoji')
 for(let i=0;i<5;i++){
   const tiles=m.rush.board.tiles;const answer=tiles.findIndex(x=>tiles.filter(y=>y===x).length===1)
   gameAction(now,now.players[0],{type:'rush',roundId:m.rush.roundId,input:{kind:'pick',board:m.rush.board.board,index:answer}},time)
   time+=500;m=snapshot(now,'local',time)
 }
 assert.equal(now.rush.players[0].correct,5)
 const oldLink=challengeURL(root,'odd',{...legacy,settings:{...legacy.settings,rushVersion:1}},220)
 assert.equal(parseChallenge(oldLink).config.rushVersion,1)
})
test('Cruza el caos conserva la trayectoria original de obstáculos de enlaces previos',()=>{
 const old=crossCourse(42,1),next=crossCourse(42,2)
 for(const lane of old.filter(l=>l.type==='road'||l.type==='river')){
  assert.equal(lane.trafficWave,0)
  for(const t of [0,8000,16000]){
   const expected=((lane.offset+t/1000*lane.speed*lane.dir)%lane.spacing+lane.spacing)%lane.spacing
   const obstacles=crossObstacles(lane,t)
   assert.ok(obstacles.every(o=>Math.abs(((o.x-expected)%lane.spacing+lane.spacing)%lane.spacing)<1e-8||Math.abs(((o.x-expected)%lane.spacing+lane.spacing)%lane.spacing-lane.spacing)<1e-8))
  }
 }
 assert.ok(next.some(l=>l.trafficWave>0))
 assert.equal(round('cross',42,1).rush.lanes.find(l=>l.trafficWave!==undefined).trafficWave,0)
})
