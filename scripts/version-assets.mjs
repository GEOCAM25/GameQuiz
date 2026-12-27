// Keep the static Pages module graph on one release even when CDN/browser
// caches contain an older file. Run after adding modules or bumping package.json.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const version=JSON.parse(readFileSync('package.json','utf8')).version
const modules=readdirSync('arcade').filter(x=>x.endsWith('.mjs')).sort().map(x=>'./arcade/'+x)
const imports=Object.fromEntries(modules.map(x=>[x,x+'?v='+version]))
imports['./arcade/room-request.mjs?v=9.1.1']='./arcade/room-request.mjs?v='+version
let html=readFileSync('index.html','utf8')
html=html.replace(/^\s*<script type="importmap" id="gamequiz-import-map">.*?<\/script>\s*\n/m,'\n')
html=html.replace(/(<script type="module" src="arcade\/app\.mjs)(?:\?v=[^"]+)?"/, '$1?v='+version+'"')
html=html.replace(/(<link rel="stylesheet" href="arcade\/[^"?]+\.css)(?:\?v=[^"]+)?"/g,'$1?v='+version+'"')
html=html.replace(/(  <script type="module" src="arcade\/app\.mjs)/,'  <script type="importmap" id="gamequiz-import-map">'+JSON.stringify({imports})+'</script>\n$1')
writeFileSync('index.html',html)
let sw=readFileSync('sw.js','utf8')
sw=sw.replace(/const ASSETS=(\[[^\n]*\]);/,(_,raw)=>'const ASSETS='+JSON.stringify([...new Set([...JSON.parse(raw),...modules.map(x=>x.slice(2))])])+';')
sw=sw.replace(/const ASSET_VERSION='[^']+';/,"const ASSET_VERSION='"+version+"';")
writeFileSync('sw.js',sw)
