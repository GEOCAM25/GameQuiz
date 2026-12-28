import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {MODES} from '../arcade/catalog.mjs'
import {coverPath,filteredGames,homeHTML,recentGames} from '../arcade/home.mjs'
import {roomRequest} from '../arcade/room-request.mjs'

test('cada tarjeta tiene imagen y el filtro en línea incluye solo modos de sala',()=>{
 const modes=MODES.map(m=>m.id)
 const cards=filteredGames('all')
 assert.deepEqual([...cards].sort(),[...modes,'duel'].sort())
 assert.deepEqual(filteredGames('online').sort(),modes.filter(id=>id!=='cruci').sort())
 const html=homeHTML(true,'all')
 for(const id of cards){
  assert.ok(existsSync(coverPath(id)),id)
  assert.ok(html.includes('data-game="'+id+'"'))
  assert.ok(html.includes('src="'+coverPath(id)+'"'))
 }
})
test('buscador combina categoría, palabras, alias y tildes',()=>{
 assert.deepEqual(filteredGames('sports','  FUTBOL  '),['football'])
 assert.deepEqual(filteredGames('sports','carreras'),['motor','race'])
 assert.deepEqual(filteredGames('all','trivia súper'),['trivia'])
 assert.deepEqual(filteredGames('online','duelo'),['duel-online'])
 assert.deepEqual(filteredGames('sports','billar'),['pool'])
 assert.deepEqual(filteredGames('mind','Fútbol'),[])
})
test('juegos recientes conserva el orden, omite la copa, los duplicados y los modos retirados',()=>{
 const rows=[{mode:'party',cup:true},...['golf','golf','otro','motor','pool','duel','party'].map(mode=>({mode}))]
 assert.deepEqual(recentGames(rows),['golf','motor','pool','duel'])
})
test('una conexión fallida se distingue de un apodo reservado',async()=>{
 await assert.rejects(roomRequest('create',{},null,{fetcher:async()=>{throw new Error('Offline')}}),e=>e.transport===true)
 await assert.rejects(roomRequest('join',{},null,{fetcher:async()=>Response.json({error:'Apodo reservado'},{status:409})}),e=>e.status===409&&!e.transport)
})
