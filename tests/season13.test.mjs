import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {profileAPI,createSQLiteProfileDB} from '../hosting/profiles.mjs'
import {verifyBach} from '../arcade/party-games.mjs'
import {matchSnake,movePair,onlinePair,pairTick} from '../arcade/serpent.mjs'
import {measureFlick} from '../arcade/flick.mjs'

test('Feel · likes únicos, guardados privados, comentarios y permisos',async t=>{
 const sql=new DatabaseSync(':memory:'),db=createSQLiteProfileDB(sql)
 t.after(()=>sql.close())
 async function post(path,body,key,status=200){
  const headers={'Content-Type':'application/json'}
  if(key)headers.Authorization='Bearer '+key
  const res=await profileAPI(new Request('https://test.local/api/profile/'+path,{method:'POST',headers,body:JSON.stringify(body)}),db,()=>1800000000000)
  const out=await res.json();assert.equal(res.status,status,JSON.stringify(out));return out
 }
 const a=(await post('create',{name:'Amalia'},null,201)).credential,b=(await post('create',{name:'Jorge'},null,201)).credential
 const feed=(key,op,value,status)=>post('feed',{game:'tower',op,value},key,status)
 await feed(null,'like',true,401)
 await feed(a,'like',true)
 assert.equal((await feed(a,'like',true)).likes,1)
 assert.equal((await feed(a,'save',true)).saved,1)
 const {comments:[c]}=await feed(a,'comment','Mi récord')
 assert.equal(c.name,'Amalia');assert.equal(c.mine,1)
 assert.equal((await feed(b,'remove',c.stamp)).total,1)
 const pub=await feed(null,'read')
 assert.equal(pub.saved,0);assert.equal(pub.likes,1);assert.equal(pub.comments[0].mine,0)
 assert.equal((await feed(a,'remove',c.stamp)).total,0)
})
test('Bachillerato · acentos, inicial y revisión manual selectiva',()=>{
 for(const [i,w,l] of [[0,'José','J'],[1,'Viña del Mar','V'],[2,'Plátano','P'],[4,'Aguila','A']]){
  assert.equal(verifyBach(i,w,l),true,w)
  assert.equal(verifyBach(i,w,'X'),false)
  assert.equal(verifyBach(i,'Xxxxx','X'),false)
 }
 for(const i of [3,5])assert.equal(verifyBach(i,'Claro','C'),null)
})
test('Serpiente · tres vidas, comida y obstáculos compartidos',()=>{
 const m=matchSnake()
 assert.equal(m.board.fruits.length,6)
 for(let i=0;i<17;i++)movePair(m,()=>.2)
 assert.ok(m.board.snakes[0].walls.length>0)
 assert.deepEqual(m.board.snakes[0].walls,m.board.snakes[1].walls)
 const g=onlinePair('snake-online',[{id:'a'},{id:'b'}],0,3000,123000)
 pairTick(g,3000);assert.equal(g.match.steps,0)
 for(let i=2;i>=0;i--){
  while(!g.finished&&g.match.lives[0]>i&&g.next<120000)pairTick(g,g.next)
  assert.equal(g.match.lives[0],i)
 }
 assert.ok(g.finished)
})
test('Tirar hacia atrás aumenta la potencia y permite cancelar',()=>{
 const f=y=>measureFlick([{x:30,y:20},{x:30,y}],320)
 assert.equal(f(1).shot,false);assert.equal(f(20).shot,false)
 assert.ok(f(65).shot&&f(65).power<f(150).power)
})


import {createMatch,addPlayer,begin,tick,gameAction} from '../arcade/engine.mjs'
test('Cuenta atrás · el rival no juega antes de tiempo y se bloquean las entradas',()=>{
 for(const mode of ['domino','pool','bowling','ludo']){
  const room=createMatch({code:'SOLO',seed:42,settings:{mode,countIn:true}})
  addPlayer(room,{id:'a',name:'Alicia'},0)
  if(mode==='ludo')addPlayer(room,{id:'b',name:'Bruno'},0)
  begin(room,1000)
  assert.equal(room.introUntil,4000)
  const before=JSON.stringify(room[mode])
  tick(room,3999)
  assert.equal(JSON.stringify(room[mode]),before)
  assert.throws(()=>gameAction(room,room.players[0],{type:mode},3999),/cuenta regresiva/)
 }
})

