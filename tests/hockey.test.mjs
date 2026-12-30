import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve,stepRink,hockeyView} from '../arcade/hockey.mjs'
import {journey} from '../arcade/levels.mjs'
import {homeHTML} from '../arcade/home.mjs'
import {personalHTML} from '../arcade/leaderboard.mjs'
import {createMatch,addPlayer,begin,snapshot,gameAction} from '../arcade/engine.mjs'
import {createCloudProfile} from '../arcade/cloud-profile.mjs'
import {recordRoomProgress,readProgress} from '../arcade/progress.mjs'
import {profileAPI,createMemoryProfileDB} from '../hosting/profiles.mjs'

test('Hockey · goles, bandas y mazos en su mitad',()=>{
 assert.equal(typeof hockeyView,'function','legacy cache entrypoint still imports the named view');
 for(const d of [-1,1]){
  const g=serve(d)
  Object.assign(g.puck,{x:0,y:78*d,vy:150*d})
  assert.equal(stepRink(g),d>0?0:1)
  Object.assign(g.puck,{x:29,y:71*d,vy:150*d})
  assert.equal(stepRink(g),-1);assert.ok(g.puck.vy*d<0)
  Object.assign(g.puck,{x:0,y:41*d,vy:150*d})
  assert.equal(stepRink(g),-1);assert.ok(g.puck.vy*d<0)
  for(const m of g.paddles){m.ty=-m.side*150;m.tx=400}
  for(let i=0;i<200;i++)stepRink(g)
  for(const m of g.paddles){assert.equal(m.x,41);assert.equal(m.y*m.side,9)}
 }
})
test('Niveles · medallas retroactivas y estadísticas fuera de Inicio',()=>{
 assert.equal(journey({completed:0,wins:0}).level,1)
 const s=journey({completed:3,wins:3,games:2})
 assert.equal(s.level,2);assert.equal(s.remaining,150);assert.equal(s.medals.filter(m=>m.earned).length,2)
 assert.doesNotMatch(homeHTML(false,'all'),/Tu progreso|Nivel 1|Tu récord de hoy/)
 assert.match(homeHTML(false,'all'),/Hockey de mesa/)
})
test('Teclado Ciego · de invitado a Top mundial con cinco respuestas sin duplicados',async()=>{
 const db=createMemoryProfileDB(),values=new Map(),store={get:(k,d)=>values.get(k)??d,set:(k,v)=>values.set(k,structuredClone(v))}
 const request=async(path,data,auth)=>{
  const req=new Request('https://game.local/api/'+path,{method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})}})
  const res=await profileAPI(req,db);assert.ok(res.ok,await res.clone().text());return res.json()
 }
 const cloud=createCloudProfile({store,request,online:()=>true})
 const room=createMatch({code:'SOLO',seed:93,settings:{mode:'blind',blindVariant:'race'}})
 addPlayer(room,{id:'local',name:'Invitado'},1000);begin(room,1000)
 for(let i=0;i<5;i++){
  const now=room.startedAt+1000+i*2000,q=snapshot(room,'local',now).blind.question
  gameAction(room,room.players[0],{type:'blind',roundId:q.id,value:q.prompt},now)
  recordRoomProgress(snapshot(room,'local',now),store)
 }
 const rows=readProgress(store)
 assert.equal(rows.length,1);assert.ok(rows[0].completed&&rows[0].score>0)
 assert.match(personalHTML(null,rows,'blind',cloud),/Guarda tu perfil/)
 cloud.configure({name:'Sol Prueba',shareProgress:true})
 await cloud.sync();await cloud.refresh()
 assert.equal(cloud.status,'synced')
 const data=await request('profile/leaderboard?mode=blind',undefined,cloud.credential)
 assert.equal(data.mine.score,rows[0].score);assert.equal(data.mine.played,1)
 assert.match(personalHTML(data,rows,'blind',cloud),/Tu puesto · #1/)
})
