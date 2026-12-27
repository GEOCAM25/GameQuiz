import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {EASY} from '../arcade/easy.mjs'
import {LYRICS} from '../arcade/lyrics.mjs'
import {CATEGORIES} from '../arcade/catalog.mjs'
import {begin,createMatch,addPlayer,snapshot,gameAction,tick,nextRound,makeRounds} from '../arcade/engine.mjs'
import {tracks,runner,step,pilot,verifyRun,raceSpawn,raceBots,botFinish} from '../arcade/race.mjs'
import {COURSES,simulateShot} from '../arcade/golf.mjs'

function match(mode,n=2){
 const r=createMatch({code:'FOXT2',seed:22,settings:{mode}})
 for(let i=0;i<n;i++)addPlayer(r,{id:'a'+i,name:'J'+i},0)
 begin(r,0)
 return r
}
test('Bachillerato espera el sorteo en cada ronda y reserva 60 s completos',()=>{
 const r=match('bachillerato'),letters=new Set()
 let time=0
 for(const q of r.rounds){
   time+=180000
   tick(r,time)
   assert.equal(r.phase,'bach-ready')
   assert.equal(snapshot(r,'a0',time).bach.letter,undefined)
   assert.equal(r.deadline,0)
   const a={type:'bach',roundId:q.id,kind:'draw'}
   assert.throws(()=>gameAction(r,r.players[1],a,time))
   gameAction(r,r.players[0],a,time)
   letters.add(r.bach.letter)
   assert.throws(()=>gameAction(r,r.players[0],a,time+20))
   assert.equal(r.deadline,time+60000)
   tick(r,time+59999);assert.equal(r.phase,'bach-writing')
   tick(r,time+60000);assert.equal(r.phase,'bach-review')
   tick(r,time+150001);assert.equal(r.phase,'bach-score')
   nextRound(r,time+150010)
 }
 assert.equal(letters.size,5)
})
test('Tinta y palabra piden alternativas distintas y ambas consignas aparecen',()=>{
 for(let seed=0;seed<100;seed++){
   const qs=makeRounds({mode:'stroop',seed,count:30})
   const map={'#218759':'Verde','#3864c0':'Azul','#c7364b':'Rojo','#8750a9':'Morado'}
   for(const [i,q] of qs.entries()){
     assert.notEqual(q.word,map[q.ink])
     assert.equal(q.options[q.answer],q.readWord?q.word:map[q.ink])
     if(i>=2)assert.ok(new Set(qs.slice(i-2,i+1).map(q=>q.readWord)).size===2)
   }
 }
})
test('368 preguntas suaves de 46 categorías con mezcla e ilustraciones temáticas',()=>{
 assert.equal(Object.values(EASY).flat().length,368)
 for(const [category] of CATEGORIES){
   const light=EASY[category]
   assert.equal(light.length,8)
   for(const q of light){assert.ok(q.o[q.c]&&q.explanation);assert.equal(new Set(q.o).size,4)}
   const bank=['learn','english'].includes(category)?[]:JSON.parse(readFileSync('data/'+category+'.json')).questions
   const qs=makeRounds({mode:'trivia',category,bank,count:8})
   assert.equal(qs.length,8)
   assert.equal(new Set(qs.map(q=>q.prompt)).size,8)
   const n=qs.filter(q=>light.some(o=>o.q===q.prompt)).length
   assert.ok(n>=5&&n<=6)
   assert.equal(qs.filter(q=>q.img&&existsSync(q.img)).length,8)
   assert.ok(new Set(qs.map(q=>q.img)).size>=3,category)
 }
})
test('Karaoke incluye sus seis MP3 y tiempos de línea crecientes',()=>{
 assert.equal(Object.keys(LYRICS).length,6)
 for(const [slug,lines] of Object.entries(LYRICS)){
   assert.ok(existsSync('music/'+slug+'.mp3'))
   assert.ok(lines.length>20&&lines.every((l,i)=>l.text&&(!i||l.t>lines[i-1].t)))
 }
})
test('Minigolf usa 8 pistas, rebote en pared y golpe al hoyo',()=>{
 const r=match('golf')
 assert.equal(r.rounds.length,8)
 const c=COURSES[0],ball={x:100,y:320,strokes:0}
 assert.ok(simulateShot(c,ball,Math.atan2(-220,600),.56).sunk)
 const rebound=simulateShot(c,ball,Math.PI,.4)
 assert.ok(rebound.x>100)
})
test('Los 5 circuitos admiten recorridos válidos y rechazan llegadas prematuras',()=>{
 const r=match('race')
 assert.equal(r.rounds.length,5)
 let time=0
 for(const [i,q] of r.rounds.entries()){
   assert.equal(r.startedAt,time+3000)
   tick(r,time+=3000)
   const controls=r.raceTourney.active.map(id=>{const p=raceSpawn(r.raceTourney.active,id);let keys='';while(!p.finish&&p.f<2250){const k=pilot(p,tracks[i],0);keys+=k;step(p,tracks[i],k)}assert.ok(p.finish);return [id,keys,p.finish]})
   const a={type:'race',roundId:q.id,keys:controls[0][1]}
   assert.throws(()=>verifyRun(r,r.players[0],a,time))
   time+=Math.ceil(Math.max(...controls.map(x=>x[2]))*1000/30)
   assert.equal(verifyRun(r,r.players[0],a,time).finish,controls[0][2])
   assert.throws(()=>gameAction(r,r.players[0],{...a,keys:'1111'},time))
   for(const [id,keys] of controls.slice(0,r.raceTourney.quota))gameAction(r,r.players.find(p=>p.id===id),{...a,keys},time)
   assert.equal(r.phase,'reveal')
   nextRound(r,time)
 }
 assert.equal(r.phase,'results');assert.equal(r.players[0].correct,5);assert.equal(r.players[1].correct,4)
})
test('Salto Turbo solo · robots comienzan juntos, llenan cupos y eliminan al jugador',()=>{
 const r=createMatch({code:'SOLO',seed:5,settings:{mode:'race'}})
 addPlayer(r,{id:'local',name:'Jugador'},0);begin(r,0)
 assert.equal(r.raceTourney.active.length,4)
 assert.equal(new Set(r.raceTourney.active.map(id=>raceSpawn(r.raceTourney.active,id,true).x)).size,4)
 for(const t of tracks)for(const id of raceBots)assert.ok(botFinish(t,id)>0,t.name+id)
 tick(r,3000);assert.equal(r.phase,'playing')
 tick(r,3000+Math.ceil(Math.max(...Object.values(r.raceTourney.botTimes))*1000/30)+200)
 assert.equal(r.phase,'reveal');assert.equal(snapshot(r,'local').race.status,'eliminated');assert.equal(r.players[0].score,0)
 tick(r,r.deadline);assert.equal(r.phase,'results')
})
