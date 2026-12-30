import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
test('el grafo de módulos y CSS de GitHub Pages corresponde a una sola versión',()=>{
 const v=JSON.parse(readFileSync('package.json','utf8')).version
 const html=readFileSync('index.html','utf8'),sw=readFileSync('sw.js','utf8')
 const map=JSON.parse(html.match(/<script type="importmap" id="gamequiz-import-map">(.*?)<\/script>/s)[1]).imports
 for(const name of readdirSync('arcade').filter(x=>x.endsWith('.mjs')))assert.equal(map['./arcade/'+name],'./arcade/'+name+'?v='+v)
 assert.equal(map['./arcade/room-request.mjs?v=9.1.1'],'./arcade/room-request.mjs?v='+v)
 for(const match of html.matchAll(/rel="stylesheet" href="arcade\/[^"]+"/g))assert.ok(match[0].endsWith('?v='+v+'"'))
 assert.ok(html.indexOf('type="importmap"')<html.indexOf('type="module"'))
 assert.ok(sw.includes("const ASSET_VERSION='"+v+"'"))
 assert.ok(html.includes('<footer><strong>GameQuiz · v'+v+'</strong>'),'El pie debe mostrar la misma versión que los módulos')
 for(const f of ['server.mjs','hosting/rooms.mjs'])assert.ok(readFileSync(f,'utf8').includes("version:'"+v+"'"),f+' API version')
})
