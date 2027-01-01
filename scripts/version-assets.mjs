// Keep the static Pages module graph on one release even when CDN/browser
// caches contain an older file. Run after adding modules or bumping package.json.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {join,extname} from 'node:path'
import {createHash} from 'node:crypto'
const version=JSON.parse(readFileSync('package.json','utf8')).version
const modules=readdirSync('arcade').filter(x=>x.endsWith('.mjs')).sort().map(x=>'./arcade/'+x)
const imports=Object.fromEntries(modules.map(x=>[x,x+'?v='+version]))
imports['./arcade/room-request.mjs?v=9.1.1']='./arcade/room-request.mjs?v='+version
let html=readFileSync('index.html','utf8')
html=html.replace(/(<footer><strong>GameQuiz · v)[^<]+(<\/strong>)/, '$1'+version+'$2')
html=html.replace(/^\s*<script type="importmap" id="gamequiz-import-map">.*?<\/script>\s*\n/m,'\n')
html=html.replace(/(<script type="module" src="arcade\/app\.mjs)(?:\?v=[^"]+)?"/, '$1?v='+version+'"')
html=html.replace(/(<link rel="stylesheet" href="arcade\/[^"?]+\.css)(?:\?v=[^"]+)?"/g,'$1?v='+version+'"')
html=html.replace(/(  <script type="module" src="arcade\/app\.mjs)/,'  <script type="importmap" id="gamequiz-import-map">'+JSON.stringify({imports})+'</script>\n$1')
writeFileSync('index.html',html)
let invitation=readFileSync('invitacion.html','utf8')
invitation=invitation.replace(/<script type="importmap" id="invitation-import-map">.*?<\/script>\s*/g,'')
invitation=invitation.replace(/(arcade\/(?:invite-recipient\.mjs|invitaciones\.css))(?:\?v=[^"]+)?"/g,'$1?v='+version+'"')
invitation=invitation.replace(/(<script type="module" src="arcade\/invite-recipient\.mjs)/,'<script type="importmap" id="invitation-import-map">'+JSON.stringify({imports})+'</script>\n$1')
writeFileSync('invitacion.html',invitation)
let secret=readFileSync('amigo-secreto.html','utf8')
secret=secret.replace(/<script type="importmap" id="secret-santa-import-map">.*?<\/script>\s*/g,'')
secret=secret.replace(/(arcade\/(?:secret-santa-recipient\.mjs|secret-santa\.css))(?:\?v=[^"]+)?"/g,'$1?v='+version+'"')
secret=secret.replace(/(<script type="module" src="arcade\/secret-santa-recipient\.mjs)/,'<script type="importmap" id="secret-santa-import-map">'+JSON.stringify({imports})+'</script>\n$1')
writeFileSync('amigo-secreto.html',secret)
let qrText=readFileSync('texto-qr.html','utf8')
qrText=qrText.replace(/<script type="importmap" id="qr-text-import-map">.*?<\/script>\s*/g,'')
qrText=qrText.replace(/(arcade\/(?:qr-text-page\.mjs|qr-text-page\.css))(?:\?v=[^"]+)?"/g,'$1?v='+version+'"')
qrText=qrText.replace(/(<script type="module" src="arcade\/qr-text-page\.mjs)/,'<script type="importmap" id="qr-text-import-map">'+JSON.stringify({imports})+'</script>\n$1')
writeFileSync('texto-qr.html',qrText)



let classic=readFileSync('classic.html','utf8');classic=classic.replace(/(arcade\/classic-share\.mjs)(?:\?v=[^"]+)?"/, '$1?v='+version+'"');writeFileSync('classic.html',classic)
// Match the bundled first-party static files. In particular all trivia
// reference photographs are now ready offline, even if never opened before.
// Cache only the first-party loops and dance effects for offline play.
// All other audio, karaoke music and remote streams stay out of the worker.
const allowedTypes=new Set(['.html','.json','.css','.js','.mjs','.webp','.svg','.png','.woff','.txt'])
function staticFiles(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const path=join(dir,entry.name).replaceAll('\\','/')
  return entry.isDirectory()?staticFiles(path):entry.isFile()&&allowedTypes.has(extname(path))?[path]:[]
 })
}
const assets=['index.html','classic.html','invitacion.html','amigo-secreto.html','texto-qr.html','manifest.json','audio/pulse.mp3','audio/franco-pulso.mp3','audio/franco-fiesta.mp3','audio/franco-publico.mp3',...['arcade','css','data','icons','js'].flatMap(staticFiles).sort()]
// HTML may receive provider-added scripts; its release is validated via its versioned entrypoint.
const hashes=Object.fromEntries(assets.filter(path=>!path.endsWith('.html')).map(path=>[path,createHash('sha256').update(readFileSync(path)).digest('hex')]))
let sw=readFileSync('sw.js','utf8')
sw=sw.replace(/const ASSETS=(\[[^\n]*\]);/,()=> 'const ASSETS='+JSON.stringify(assets)+';')
const hashLine='const ASSET_HASHES='+JSON.stringify(hashes)+';'
if(/const ASSET_HASHES=/.test(sw))sw=sw.replace(/const ASSET_HASHES=.*?;\n/,()=>hashLine+'\n')
else sw=sw.replace('const OPTIONAL_ASSETS=',hashLine+'\nconst OPTIONAL_ASSETS=')
sw=sw.replace(/const ASSET_VERSION='[^']+';/,"const ASSET_VERSION='"+version+"';")
writeFileSync('sw.js',sw)
