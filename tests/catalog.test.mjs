import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {MODES} from '../arcade/catalog.mjs'
import {coverPath,filteredGames,homeHTML,recentGames} from '../arcade/home.mjs'
import {resultTitle,scoreStats} from '../arcade/challenge.mjs'
import {roomRequest} from '../arcade/room-request.mjs'

test('cada tarjeta tiene imagen y el filtro en línea incluye solo modos de sala',()=>{
 const modes=MODES.map(m=>m.id)
 const cards=filteredGames('all')
 assert.deepEqual([...cards].sort(),[...modes,'duel'].sort())
 assert.deepEqual(filteredGames('online').sort(),MODES.filter(m=>!m.soloOnly).map(m=>m.id).sort())
 const html=homeHTML(true,'all')
 for(const id of cards){
  assert.ok(existsSync(coverPath(id)),id)
  assert.ok(html.includes('data-game="'+id+'"'))
  assert.ok(html.includes('src="'+coverPath(id)+'"'))
 }
})
test('buscador combina categoría, palabras, alias y tildes',()=>{
 assert.deepEqual(filteredGames('sports','  FUTBOL  '),['football'])
 assert.deepEqual(filteredGames('sports','carreras'),['formula','motor','race'])
 assert.deepEqual(filteredGames('all','trivia súper'),['trivia'])
 assert.deepEqual(filteredGames('online','duelo'),['galeria','duel-online'])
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

test('resultados sin etiqueta duplicada, conservan el récord y el detalle del cartón',()=>{
 const p={id:'a',score:1000,correct:1}
 const state={settings:{mode:'bingo'},me:'a',players:[p],total:1,bingo:{called:[5,7,8],marks:[5,7],winner:'a',lineWinner:'a'}}
 const title=resultTitle(state,p,[p],false)
 assert.doesNotMatch(title,/badge7/)
 assert.match(title,/Marcaste 2 números/)
 assert.match(resultTitle(state,p,[p],true),/Nuevo récord personal/)
 assert.deepEqual(scoreStats(state,p).map(x=>x[0]),[1000,3,2,'Sí'])
})
test('el resumen de Bachillerato muestra la mejor ronda revisada y los puntos',()=>{
 const p={id:'a',score:350,correct:1}
 const state={settings:{mode:'bachillerato'},me:'a',players:[p],total:2,history:[{mine:{points:350}},{mine:{points:0}}]}
 assert.match(resultTitle(state,p,[p],false),/350 puntos en 2 rondas/)
 assert.deepEqual(scoreStats(state,p).map(x=>x[0]),[350,2,350,1])
})
