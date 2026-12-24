import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGameServer} from '../server.mjs'

test('servidor original Node · salas y carga de recursos del juego',async t=>{
 const game=createGameServer()
 await new Promise(done=>game.server.listen(0,'127.0.0.1',done))
 t.after(()=>game.close())
 const base='http://127.0.0.1:'+game.server.address().port+'/'
 const post=async(path,body,token)=> (await fetch(base+'api/'+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)})).json()
 const h=await post('create',{name:'Prueba'})
 const guest=await post('join',{name:'Invitado',code:h.state.code})
 assert.equal(guest.state.players.length,2)
 await post('action',{type:'ready',ready:true},guest.token)
 assert.equal((await post('action',{type:'start'},h.token)).state.phase,'countdown')
 for(const path of ['','arcade/media/copa.webp','data/trivia.json','arcade/media/Nunito700Bold.woff']){
  const res=await fetch(base+path);assert.equal(res.status,200)
  assert.ok((await res.arrayBuffer()).byteLength>500)
 }
})
