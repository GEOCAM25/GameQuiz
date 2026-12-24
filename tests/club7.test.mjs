import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,addPlayer,begin,gameAction,tick,snapshot,playerLeft,makeRounds,seeded} from '../arcade/engine.mjs'
import {moves,goal} from '../arcade/ludo.mjs'
import {driver,drive,circuits,autoDrive} from '../arcade/motor.mjs'
import {verifyRun} from '../arcade/race.mjs'
import {challengeURL,parseChallenge,scoreStats} from '../arcade/challenge.mjs'
function room(mode='ludo',n=2,variant='quick'){
 const r=createMatch({code:'ABCDE',settings:{mode,variant}})
 for(let i=0;i<n;i++)addPlayer(r,{id:'p'+i,name:'Persona '+i},100)
 begin(r,100)
 return r
}
const act=(r,piece,seq=r.ludo.seq)=>gameAction(r,r.players[r.ludo.turn],{type:'ludo',kind:'move',piece,seq,roundId:r.rounds[0].id},200)
test('Ludo restringe cupos, turnos y acciones repetidas',()=>{
 const r=room('ludo',4)
 assert.throws(()=>addPlayer(r,{name:'Extra',id:'bad'}),/4 jugadores/)
 assert.throws(()=>gameAction(r,r.players[1],{type:'ludo',kind:'roll',seq:1,roundId:r.rounds[0].id},1000),/turno/)
 const g=r.ludo
 g.die=3
 assert.deepEqual(moves(g),[0])
 assert.throws(()=>act(r,1),/ficha/)
 act(r,0)
 assert.equal(g.turn,1)
 assert.throws(()=>act(r,0,1),/turno/)
})
test('Ludo · una captura permite repetir y la estrella protege',()=>{
 for(const d of [7,8]){
   const r=room(),g=r.ludo
   g.seats[0].pieces[0]=d-3;g.seats[1].pieces[0]=d+26;g.die=3
   act(r,0)
   assert.equal(g.turn,d===7?0:1)
   assert.equal(g.seats[1].pieces[0],d===7?-1:d+26)
 }
})
test('Ludo clásico exige un seis para salir y una tirada exacta para cada llegada',()=>{
 const r=room('ludo',2,'classic'),g=r.ludo
 g.die=5;assert.deepEqual(moves(g),[])
 g.die=6;act(r,2);assert.equal(g.turn,0);assert.equal(g.seats[0].pieces[2],0)
 g.seats[0].pieces=[goal,goal,goal,goal-1];g.die=3;assert.deepEqual(moves(g),[])
 g.die=1;act(r,3)
 assert.equal(r.phase,'results')
 assert.equal(r.players[0].correct,1)
 assert.equal(scoreStats(snapshot(r,'p0'),r.players[0])[2][0],4)
})
test('Ludo continúa tras abandonos y cierra cuando queda una sola persona',()=>{
 const r=room('ludo',3)
 r.players.shift();playerLeft(r,500);assert.equal(r.ludo.turn,1)
 r.players.shift();playerLeft(r,700);assert.equal(r.phase,'results');assert.equal(r.ludo.winner,'p2')
})
test('Ludo · simulación completa con cuatro participantes, ambos formatos',t=>{
 t.mock.method(Math,'random',seeded(88))
 for(const variant of ['quick','classic']){
   const r=room('ludo',4,variant)
   for(let i=0;i<4000&&r.phase==='ludo';i++)tick(r,r.deadline+1)
   assert.equal(r.phase,'results')
   assert.equal(r.players.filter(p=>p.correct).length,1)
   assert.ok(r.players.find(p=>p.correct).score===Math.max(...r.players.map(p=>p.score)))
 }
})
test('Costa Nitro valida entradas, turbo, barreras y los tiempos de los tres trazados',()=>{
 const p=driver()
 drive(p,circuits[0],4);assert.ok(p.boost>0&&p.charge<1)
 p.z=105.9;p.x=4;drive(p,circuits[0],1);assert.ok(p.hit)
 for(const [index,c] of circuits.entries()){
   const r=room('motor',1);r.index=index;tick(r,3100)
   const player=r.players[0],roundId=r.rounds[index].id
   let car=driver(),keys=''
   while(!car.finish&&car.f<2250){
     const k=autoDrive(car,c,0);keys+=k;drive(car,c,k)
   }
   assert.ok(car.finish&&car.pads)
   assert.throws(()=>verifyRun(r,player,{roundId,keys},3100),/sincronización/)
   const now=r.startedAt+Math.ceil(car.finish*1000/30)
   assert.throws(()=>verifyRun(r,player,{roundId,keys:'X'},now),/sincronización/)
   assert.equal(verifyRun(r,player,{roundId,keys},now).finish,car.finish)
   gameAction(r,player,{type:'race',roundId,keys},now)
   assert.equal(r.phase,'reveal');assert.ok(r.answers.p0.points>0)
 }
})
test('Los enlaces de desafío reproducen una serie individual y omiten la sala',()=>{
 const r=room('party',1);r.code='SOLO'
 const url=challengeURL('https://example.org/?room=ABCDE#home','party',r,1234)
 assert.equal(url.includes('ABCDE'),false)
 const {config}=parseChallenge(url)
 assert.equal(config.target,1234)
 assert.deepEqual(makeRounds({...config,seed:config.challengeSeed}),r.rounds)
 assert.equal(parseChallenge('https://example.org/?juego=otro'),null)
 assert.equal(parseChallenge('https://example.org/?juego=ludo&marca=90').config.target,undefined)
})
