import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,addPlayer,begin,gameAction,tick,snapshot,playerLeft,makeRounds,seeded} from '../arcade/engine.mjs'
import {moves,goal} from '../arcade/ludo.mjs'
import {driver,drive,circuits,autoDrive,vehicles} from '../arcade/motor.mjs'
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
test('Costa Nitro valida entradas, turbo, barreras y los tiempos de los cinco trazados',()=>{
 const p=driver()
 drive(p,circuits[0],4);assert.ok(p.boost>0&&p.charge<1)
 p.z=55.9;p.x=4;drive(p,circuits[0],1);assert.ok(p.hit)
 for(const [index,c] of circuits.entries()){
   const r=room('motor',1);r.index=index;tick(r,r.startedAt)
   const player=r.players[0],roundId=r.rounds[index].id
   let car=driver(),keys=''
   while(!car.finish&&car.f<2250){
     const k=autoDrive(car,c,0);keys+=k;drive(car,c,k)
   }
   assert.ok(car.finish&&car.pads)
   assert.throws(()=>verifyRun(r,player,{roundId,keys},r.startedAt),/sincronización/)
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
test('Ludo automático · una jugada, elección con seis, captura y turno sin salida',t=>{
 const single=room(),choice=room(),capture=room(),start=room('ludo',2,'classic'),blocked=room(),win=room()
 let n=4
 t.mock.method(Math,'random',()=> (n-.5)/6)
 const roll=r=>gameAction(r,r.players[r.ludo.turn],{type:'ludo',kind:'roll',seq:r.ludo.seq,roundId:r.rounds[0].id},300)
 roll(single)
 assert.deepEqual(single.ludo.seats[0].pieces,[4,-1])
 assert.equal(single.ludo.die,0)
 assert.equal(single.ludo.turn,1)
 capture.ludo.seats[1].pieces[0]=30
 roll(capture)
 assert.equal(capture.ludo.seats[1].pieces[0],-1)
 assert.equal(capture.ludo.turn,0)
 blocked.ludo.seats[0].pieces[0]=goal-2
 roll(blocked)
 assert.equal(blocked.ludo.turn,1)
 assert.equal(blocked.ludo.seats[0].pieces[0],goal-2)
 win.ludo.seats[0].pieces[0]=goal-4
 roll(win)
 assert.equal(win.phase,'results')
 n=6
 roll(choice)
 assert.deepEqual(moves(choice.ludo),[0,1])
 act(choice,1)
 assert.deepEqual(choice.ludo.seats[0].pieces,[0,0])
 roll(start)
 assert.deepEqual(start.ludo.seats[0].pieces,[0,-1,-1,-1])
 assert.equal(start.ludo.turn,0)
})
test('Costa Nitro · 25 combinaciones de circuito y vehículo, saltos y repetición del servidor',()=>{
 assert.deepEqual(circuits.map(c=>c.spans.filter(s=>s.dir).length),[12,15,19,9,6])
 assert.equal(vehicles.length,5)
 for(const [index,c] of circuits.entries()){
   assert.ok(c.spans.some(s=>!s.dir&&s.end-s.at>=100))
   const ramp=c.items.find(a=>a.type==='ramp')
   for(const {id} of vehicles){
     const p=driver(0,id)
     p.z=ramp.z-.1;p.x=ramp.x
     drive(p,c,1)
     assert.equal(p.jumps,1)
     while(p.air)drive(p,c,1)
     assert.equal(p.miss,0)
     const r=room('motor',1),player=r.players[0],car=driver(0,id)
     player.vehicle=id;r.index=index;tick(r,r.startedAt)
     let keys=''
     while(!car.finish&&car.f<2250){
       const k=autoDrive(car,c,0);keys+=k;drive(car,c,k)
     }
     assert.ok(car.finish)
     const now=r.startedAt+Math.ceil(car.finish*1000/30)
     const replay=verifyRun(r,player,{roundId:r.rounds[index].id,keys},now)
     assert.equal(replay.finish,car.finish)
   }
 }
})

test('Cristales · cada carril entrega un poder y se debe activar explícitamente',()=>{
 for(const [lane,kind] of [[-1,'shield'],[0,'comet'],[1,'pulse']]){
   const p=driver(),c=circuits[0]
   drive(p,c,7)
   assert.equal(p.used,0)
   for(let f=0;f<35;f++)drive(p,c,f<12?lane+1:1)
   assert.equal(p.held,kind)
   drive(p,c,7)
   assert.equal(p.effect,kind)
   assert.equal(p.held,null)
   for(let i=0;i<14;i++)drive(p,c,7)
   assert.equal(p.used,1)
   if(kind==='comet')assert.ok(p.speed>2.6)
   if(kind==='pulse')assert.equal(p.saves,1)
 }
})
test('Planeo y escudo evitan barreras, expiran y no consumen el siguiente cristal',()=>{
 for(const kind of ['shield','glide']){
   const c=circuits[0],p=driver()
   p.held=kind;p.z=54;p.x=4
   drive(p,c,7)
   for(let i=0;i<9;i++)drive(p,c,1)
   assert.equal(p.miss,0)
   if(kind==='glide')assert.ok(p.y>2)
   else assert.equal(p.saves,1)
   while(p.f<134)drive(p,c,1)
   assert.equal(p.effect,null)
   assert.ok(p.held)
 }
})
test('Pulso en sala · aplica un segundo al cerrar la carrera, respeta el escudo y oculta las entradas',()=>{
 for(const protectedCar of [false,true]){
   const r=room('motor',2);tick(r,r.startedAt)
   const roundId=r.rounds[0].id
   const runs=r.players.map((player,i)=>{
     let keys=''
     const p=driver(),lane=i?1:protectedCar?-1:0
     while(!p.finish&&p.f<2250){
       const f=p.f
       const key=f>51?autoDrive(p,circuits[0],0)%3:!i&&f===0?4:f<12?1+lane:f===36&&(i||protectedCar)?7:1
       keys+=key
       drive(p,circuits[0],key)
     }
     assert.ok(p.finish)
     return {type:'race',roundId,keys}
   })
   const now=r.startedAt+Math.ceil(Math.max(...runs.map(a=>a.keys.length))*1000/30)
   gameAction(r,r.players[0],runs[0],now)
   const score=r.players[0].score
   assert.ok(!JSON.stringify(snapshot(r,'p0',now)).includes('controls'))
   gameAction(r,r.players[1],runs[1],now)
   assert.equal(r.phase,'reveal')
   assert.equal(r.players[0].score,score-(protectedCar?0:50))
   assert.equal(r.history[0].answers.p0.penalty||0,protectedCar?0:1)
   assert.ok(!JSON.stringify(r.history).includes('controls'))
 }
})
test('Salto Turbo sigue rechazando los controles de poderes de Costa Nitro',()=>{
 const r=room('race',1);tick(r,3100)
 assert.throws(()=>verifyRun(r,r.players[0],{roundId:r.rounds[0].id,keys:'7'},3200),/sincronización/)
})
