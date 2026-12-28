import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,addPlayer,begin,tick,snapshot,gameAction,validSettings,playerLeft} from '../arcade/engine.mjs'
import {blindPoints,BLIND_ROWS,BLIND_RACE_MS,BLIND_ROUND_MS} from '../arcade/blind.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs'
const init=(variant='rounds',names=['A','B'])=>{
  const r=createMatch({code:names.length===1?'SOLO':'TESTX',seed:99,settings:{mode:'blind',blindVariant:variant}})
  names.forEach(name=>addPlayer(r,{id:name,name},1000))
  begin(r,1000);return r
}
const act=(r,id,now,value,roundId)=>{const p=r.players.find(p=>p.id===id),q=snapshot(r,id,now).blind.question;return gameAction(r,p,{type:'blind',roundId:roundId??q?.id,value:value??q?.prompt},now)}
test('Teclado Ciego: teclado español QWERTY, cinco retos únicos y selección de modo',()=>{
 assert.equal(BLIND_ROWS.join(''),'qwertyuiopasdfghjklñzxcvbnm')
 assert.equal(validSettings({mode:'blind',blindVariant:'race'}).blindVariant,'race')
 assert.equal(validSettings({mode:'blind',blindVariant:'bad'}).blindVariant,undefined)
 const r=init();assert.equal(r.rounds.length,5);assert.equal(new Set(r.rounds.map(q=>q.prompt)).size,5)
 assert.equal(r.rounds.filter(q=>q.prompt.includes(' ')).length,2)
 const s=snapshot(r,'A');assert.equal(s.total,5);assert.equal(s.blind.question.prompt,r.rounds[0].prompt)
 assert.equal(JSON.stringify(s).includes(r.rounds[4].prompt),false)
 assert.throws(()=>act(r,'A',3000),/Espera/)
 assert.ok(blindPoints(300)<blindPoints(0));assert.equal(blindPoints(60000),500)
})
test('por rondas: error permite reintentar, no duplica, espera a todos, gana el puntaje',()=>{
 const r=init();let now=r.startedAt+600
 for(let i=0;i<5;i++){
   const q=snapshot(r,'A',now).blind.question;
   if(i===0){act(r,'A',now,'zz');assert.equal(r.players[0].score,0);assert.equal(snapshot(r,'A').blind.mistakes,1);now+=400}
   act(r,'A',now);
   assert.equal(r.index,i);assert.equal(snapshot(r,'A').blind.wait,true);
   assert.throws(()=>act(r,'A',now+300,q.prompt,q.id),/Espera/);
   act(r,'B',now+2200);
   if(i<4){assert.equal(r.index,i+1);now=r.blind.roundAt+700;}
 }
 assert.equal(r.phase,'results');const s=snapshot(r,'A');assert.equal(s.blind.board[0].id,'A');assert.equal(s.blind.rows.length,5);assert.equal(s.players[0].correct,5);
 assert.equal(roomProgress(s).win,true);assert.equal(roomProgress(s).total,5)
})
test('contrarreloj: cada jugador avanza por su cuenta y primero en acabar gana aunque puntaje difiera',()=>{
 const r=init('race');let t=r.startedAt+400;
 const id0=snapshot(r,'A').blind.question.id;
 act(r,'A',t);assert.equal(snapshot(r,'B').blind.question.id,id0);
 assert.throws(()=>act(r,'A',t+400,r.rounds[0].prompt,id0),/pasó/)
 // A finishes while B is still playing; ranks persist until B finishes.
 for(let i=1;i<5;i++)act(r,'A',t+=500)
 assert.equal(r.phase,'blind');assert.equal(snapshot(r,'A').blind.done,true)
 assert.equal(snapshot(r,'A').blind.board[0].finish,1)
 for(let i=0;i<5;i++)act(r,'B',t+=500)
 const s=snapshot(r,'B');assert.equal(s.phase,'results');assert.equal(s.blind.board[0].id,'A');assert.equal(s.blind.board[1].rank,2)
 assert.equal(roomProgress(s).win,false);assert.equal(roomProgress(s).completed,true)
})
test('límite de ronda evita esperas infinitas, participantes que salen y tiempo global',()=>{
 const a=init();act(a,'A',a.startedAt+500);tick(a,a.deadline+1);
 assert.equal(a.index,1);assert.equal(a.blind.lanes.B.rows[0].correct,false)
 a.players=a.players.filter(p=>p.id!=='B');playerLeft(a,a.blind.roundAt+1)
 act(a,'A',a.blind.roundAt+1500);assert.equal(a.index,2)
 const b=init('race');act(b,'A',b.startedAt+1000);tick(b,b.startedAt+BLIND_RACE_MS);
 assert.equal(b.phase,'results');assert.equal(snapshot(b,'B').blind.timedOut,true)
 assert.equal(snapshot(b,'A').blind.board[0].id,'A')
})
test('solo, progreso local y reto compartido conserva la modalidad y la serie',()=>{
 const r=init('race',['A']);for(let i=0;i<5;i++)act(r,'A',r.startedAt+1000*(i+1))
 const s=snapshot(r,'A');assert.equal(s.phase,'results');assert.equal(roomProgress(s).win,true)
 const p=parseChallenge(challengeURL('https://geocam25.github.io/GameQuiz/?room=SECRET','blind',r,r.players[0].score))
 assert.equal(p.id,'blind');assert.equal(p.config.blindVariant,'race');assert.equal(p.config.challengeSeed,r.seed);assert.equal(p.config.target,r.players[0].score)
})
