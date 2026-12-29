import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tracks,circuit,drive,grid,position,clamp} from '../arcade/formula.mjs'
import {freshSnake,turnSnake,advanceSnake} from '../arcade/snake.mjs'
import {startGallery,galleryAction,galleryPublic,tickGallery,validArt} from '../arcade/art-game.mjs'

test('GP · tres vueltas, rivales, frenado y trazadas y choques en los cuatro circuitos',()=>{
 for(const spec of tracks){
   const track=circuit(spec)
   const run=pilot=>{
     const g=grid(track)
     assert.equal(position(g),6)
     for(let i=0;i<15000&&!g.finish;i++){
       const steer=pilot?clamp((track.at(g.d+g.v*.07).curve-.011*g.x-.225*g.yaw)*Math.max(.007*g.v*g.v,13.34),-1,1):0
       drive(track,g,{gas:true,steer,assist:true},1/90)
     }
     if(!pilot){assert.ok(g.wall&&g.collisions>0&&g.off);assert.equal(g.v,0);assert.equal(g.finish,false);return g}
     assert.equal(g.finish,true)
     assert.equal(g.laps.length,3)
     assert.ok(g.laps.every(t=>t>10))
     return g
   }
   const good=run(true),lazy=run(false)
   assert.ok(good.time<lazy.time)
   assert.equal(position(good),1)
   assert.ok(position(lazy)>1)
   const g=grid(track);g.v=40
   drive(track,g,{steer:0,brake:true},1/90)
   assert.ok(g.v<40)
 }
})

test('Serpiente · come, rechaza la marcha atrás, gira y choca',()=>{
 const s=freshSnake()
 turnSnake(s,3)
 for(let i=0;i<6;i++)advanceSnake(s,()=>0)
 assert.equal(s.points,10);assert.equal(s.body.length,5);assert.ok(!s.body.includes(s.food))
 turnSnake(s,0);turnSnake(s,3)
 advanceSnake(s);advanceSnake(s)
 turnSnake(s,2);advanceSnake(s)
 assert.equal(s.over,true)
 const w=freshSnake()
 for(let i=0;i<24;i++)advanceSnake(w)
 assert.ok(w.over)
})

test('Galería · 30 artistas, límite de trazos, privacidad, empate y retiro por tiempo',()=>{
 const room={code:'TEST',hostId:'0',players:Array.from({length:30},(_,i)=>({id:String(i),name:'Artista '+i,connected:true})),settings:{mode:'galeria'}}
 startGallery(room,100)
 const send=(p,kind,data)=>galleryAction(room,p,{kind,roundId:room.rounds[0].id,...data},115)
 assert.ok(!validArt(['<script>']))
 assert.ok(!validArt(['00'+'1111'.repeat(3301)]))
 assert.ok(!validArt(['801111']))
 assert.throws(()=>send(room.players[1],'pick',{model:1}))
 send(room.players[0],'pick',{model:1})
 for(const p of room.players){
   assert.equal(galleryPublic(room,p.id).art.length,0)
   send(p,'draw',{lines:['00'+'1111'.repeat(3280)]})
 }
 assert.equal(room.phase,'art-vote')
 for(const p of room.players){
   const g=galleryPublic(room,p.id)
   assert.equal(g.rank.length,0)
   assert.equal(g.art.length,30)
   assert.throws(()=>send(p,'vote',{notes:g.art.map(()=>5)}))
   send(p,'vote',{notes:g.art.map((_,i)=>i===g.own?0:4)})
 }
 assert.equal(room.phase,'results')
 assert.ok(room.gallery.rank.every(r=>r.count===29&&r.mean===4))
 startGallery(room,105);send(room.players[0],'pick',{model:0})
 tickGallery(room,200000)
 assert.equal(room.phase,'results');assert.equal(room.gallery.rank.length,0)
})
