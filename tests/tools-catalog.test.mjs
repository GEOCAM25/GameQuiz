import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {TOOL_CATALOG,toolsCatalogHTML,toolURL,findTools,isTool} from '../arcade/tools-view.mjs'
import {homeHTML} from '../arcade/home.mjs'
import {MODES} from '../arcade/catalog.mjs'

test('Inicio y juegos no muestran utilidades; cada herramienta tiene portada y tarjeta propia',()=>{
 const home=homeHTML(false,'all')
 assert.doesNotMatch(home,/Más que juegos|Abrir herramientas|tool-home-panel|data-tool=/)
 const all=homeHTML(true,'all')
 assert.doesNotMatch(all,/data-tool=|tool-home-panel/)
 const html=toolsCatalogHTML()
 assert.equal(TOOL_CATALOG.length,17)
 for(const tool of TOOL_CATALOG){
   assert.ok(isTool(tool.id));assert.ok(!MODES.some(m=>m.id===tool.id))
   assert.ok(html.includes('data-tool="'+tool.id+'"'))
   assert.ok(html.includes('data-tool-share="'+tool.id+'"'))
   assert.ok(existsSync('arcade/media/'+tool.cover))
   assert.ok(readFileSync('sw.js','utf8').includes('arcade/media/'+tool.cover))
   assert.ok(html.includes(tool.title))
 }
 assert.equal(isTool('bogus'),false)
})
test('Búsqueda sin tildes, por títulos, descripciones y palabras relacionadas',()=>{
 assert.deepEqual(findTools('codigo').map(t=>t.id),['qr','amigo-secreto'])
 assert.deepEqual(findTools('cumpleanos').map(t=>t.id),['contador','invitacion'])
 assert.deepEqual(findTools('tres dados').map(t=>t.id),['dados'])
 assert.equal(findTools('zzzzz').length,0)
 assert.equal(findTools('').length,17)
})
test('Cada enlace abre solo una herramienta válida y no incluye datos privados',()=>{
 for(const tool of TOOL_CATALOG){
  const url=toolURL('https://geocam25.github.io/GameQuiz/?room=ABCDE&token=PRIVATE#secret',tool.id);
  assert.equal(url,'https://geocam25.github.io/GameQuiz/?herramienta='+tool.id)
 }
 assert.throws(()=>toolURL('https://example.com','no-existe'))
})
