import test from 'node:test'
import assert from 'node:assert/strict'
import {machine,cartridge} from '../arcade/pulse-retro.mjs'
import {tv,stations,tvSource} from '../arcade/pulse-live.mjs'
import {quick,stream,pulseId,originals} from '../arcade/pulse-list.mjs'
import {DatabaseSync} from 'node:sqlite'
import {profileAPI,createSQLiteProfileDB} from '../hosting/profiles.mjs'

test('Pulso · cada publicación tiene una ruta propia y abre desde un enlace',()=>{
 assert.equal(new Set(stream).size,stream.length)
 assert.deepEqual([...stream].sort(),[...quick,...Object.keys(originals)].sort())
 for(const id of stream)assert.equal(pulseId('#pulso/'+id),id)
 assert.equal(pulseId('#pulso/../archivo'),'')
 assert.equal(pulseId('#feel'),'')
})
test('Pulso · cada emisora incluye respaldo HTTPS y un identificador de proveedor',()=>{
 for(const row of tv.filter(x=>x.kind!=='local')){assert.match(row.site,/^https:\/\//);assert.match(row.key,row.kind==='live'?/^UC[a-zA-Z0-9_-]{22}$/:/^[a-zA-Z0-9_-]{11}$/);const u=new URL(tvSource(row,'https://game.local'));assert.equal(u.searchParams.get('autoplay'),'1');assert.equal(u.searchParams.get('playsinline'),'1');assert.equal(u.searchParams.get('mute'),'1')}
 for(const row of stations)assert.match(row[3],/^https:\/\//)
 for(const row of stations)assert.match(row[2],/^[a-z0-9-]+$/)
})
test('Bit 64 · el programa de estrellas se puede completar y los meteoros quitan vidas',()=>{
 for(const danger of [true,false]){
  const m=machine(cartridge(danger))
  for(let i=0;i<4000&&!m.halted;i++){
   m.keys[4]=+(m.v[0]>m.v[2]);m.keys[6]=+(m.v[0]<m.v[2]);m.frame()
  }
  assert.ok(m.halted)
  assert.equal(danger?m.v[9]:m.v[8],danger?0:15)
 }
})
test('Bit 64 · rechaza tamaños inválidos, limita el trabajo y espera teclas',()=>{
 assert.throws(()=>machine(new Uint8Array(4000)),/CHIP-8/)
 const m=machine([0xf1,10,0x71,5,0,253])
 m.frame();assert.ok(!m.halted)
 m.keys[2]=1;m.frame();assert.equal(m.v[1],7);assert.ok(m.halted)
 const loop=machine([18,0]);loop.frame();assert.equal(loop.halted,false)
})
test('Pulso · el servidor admite las publicaciones propias y descarta las inexistentes',async t=>{
 const sql=new DatabaseSync(':memory:'),db=createSQLiteProfileDB(sql)
 t.after(()=>sql.close())
 for(const game of [...stream,'no-such-post','toString']){
  const request=new Request('https://game.local/api/profile/feed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({game})})
  const result=await profileAPI(request,db,()=>1800000000000)
  assert.equal(result.status,stream.includes(game)?200:400,game)
 }
})
