import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {webcrypto} from 'node:crypto'

const source=readFileSync('sw.js','utf8')
const assets=JSON.parse(source.match(/const ASSETS=(\[[^\n]*\]);/)[1])
const version=JSON.parse(readFileSync('package.json','utf8')).version
const cacheName='gamequiz-copa-release-'+version
const types=/\.(?:html|json|css|js|mjs|webp|svg|png|woff|txt)$/

function harness(scope='https://example.com/GameQuiz/'){
 const handlers={},storage=new Map(),calls=[],broken=new Set(),failures=new Map(),stale=new Set()
 let online=true,waiting=false,claimed=false
 const caches={
  async keys(){return [...storage.keys()]},
  async open(name){
   if(!storage.has(name))storage.set(name,new Map())
   const entries=storage.get(name)
   return {
    async match(r){return entries.get(typeof r==='string'?r:r.url)?.clone()},
    async put(r,response){entries.set(typeof r==='string'?r:r.url,response.clone())}
   }
  },
  async delete(name){return storage.delete(name)}
 }
 const self={registration:{scope},addEventListener(name,fn){handlers[name]=fn},async skipWaiting(){waiting=true},clients:{async claim(){claimed=true}}}
 runInNewContext(source,{self,caches,URL,Request,Response,crypto:webcrypto,fetch:async request=>{
  const url=new URL(request.url);calls.push(url.href)
  if(!online)throw Error('offline')
  const path=url.pathname
  if(failures.has(path)&&failures.get(path)>0){failures.set(path,failures.get(path)-1);throw Error('transient')}
  if(broken.has(path))return new Response('Missing',{status:404})
  if(stale.has(path))return new Response('old build bytes')
  if(path.endsWith('/index.html'))return new Response(readFileSync('index.html','utf8'))
  if(path.endsWith('/invitacion.html'))return new Response(readFileSync('invitacion.html','utf8'))
  if(path.endsWith('/amigo-secreto.html'))return new Response(readFileSync('amigo-secreto.html','utf8'))
  if(path.endsWith('/texto-qr.html'))return new Response(readFileSync('texto-qr.html','utf8'))
  const relative=decodeURIComponent(path.slice(new URL(scope).pathname.length));return new Response(readFileSync(relative))
 }})
 const event=name=>{let promise;handlers[name]({waitUntil(p){promise=p}});return promise}
 const dispatch=(path,options={})=>{let promise;handlers.fetch({request:new Request(new URL(path,scope),options),respondWith(p){promise=p}});return promise}
 return {event,dispatch,caches,storage,calls,broken,failures,stale,get waiting(){return waiting},get claimed(){return claimed},offline(){online=false}}
}
test('la descarga inicial contiene todas las imágenes, módulos y bancos de juegos locales, sin API ni medios de streaming',()=>{
 for(const dir of ['arcade','css','data','icons','js']){
  const files=readdirSync(dir,{recursive:true}).filter(f=>types.test(f)).map(f=>dir+'/'+f)
  for(const file of files)assert.ok(assets.includes(file),file)
 }
 assert.equal(new Set(assets).size,assets.length)
 assert.ok(assets.includes('index.html')&&assets.includes('manifest.json'))
 assert.deepEqual(assets.filter(p=>/^(?:api|audio|music)\//.test(p)),['audio/pulse.mp3'])
})
test('tras abrir una vez en Pages, el inicio con cualquier enlace y los juegos locales cargan sin red',async()=>{
 const h=harness()
 await h.event('install')
 assert.equal(h.waiting,true)
 assert.equal(h.storage.get(cacheName).size,assets.length)
 assert.equal(h.calls.length,assets.length)
 await h.event('activate')
 assert.equal(h.claimed,true)
 h.offline()
 const priorCalls=h.calls.length
 for(const route of ['','?v=99.0.0','index.html?room=ARENA','index.html?challenge=demo','invitacion.html#i=demo','arcade/invite-recipient.mjs?v='+version,'arcade/app.mjs?v='+version,'arcade/pool.mjs?v='+version,'arcade/parts-core.mjs?v='+version,'arcade/parts-art.mjs?v='+version,'arcade/parts-editor.mjs?v='+version,'arcade/parts-icons.mjs?v='+version,'arcade/parts-progress.mjs?v='+version,'arcade/parts-view-modern.mjs?v='+version,'arcade/parts-remaster.css?v='+version,'arcade/gallery-rules.mjs?v='+version,'arcade/gallery-editor-core.mjs?v='+version,'arcade/gallery-render.mjs?v='+version,'arcade/gallery-editor.mjs?v='+version,'arcade/gallery-modern-view.mjs?v='+version,'arcade/gallery-progress.mjs?v='+version,'arcade/gallery-remaster.css?v='+version,'arcade/rush-arena.mjs?v='+version,'audio/pulse.mp3','arcade/media/golf.webp','arcade/reference/photos/moai.webp','data/trivia.json','data/cruci-chile.json']){
  const result=await h.dispatch(route)
  assert.equal(result.status,200,route)
  if(route===''||route.startsWith('?')||route.startsWith('index.html'))assert.match(await result.text(),/gamequiz-import-map/)
 }
 assert.equal(h.calls.length,priorCalls,'todos estos recursos ya estaban instalados')
})
test('los endpoints, solicitudes con credencial, archivos fuera de GameQuiz y medios remotos no se interceptan',async()=>{
 const h=harness()
 for(const route of ['api/profile/state','api/profile/leaderboard?mode=golf','api/create','audio/example.mp3','music/example.mp3','/otro/index.html','https://example.org/GameQuiz/index.html'])assert.equal(h.dispatch(route),undefined,route)
 assert.equal(h.dispatch('data/trivia.json',{headers:{Authorization:'Bearer test'}}),undefined)
 assert.equal(h.dispatch('audio/pulse.mp3',{headers:{Range:'bytes=0-100'}}),undefined)
 assert.equal(h.dispatch('api/profile/sync',{method:'POST'}),undefined)
})
test('un fallo al instalar mantiene la versión previa y los fallos breves se reintentan',async()=>{
 const h=harness()
 await h.caches.open('gamequiz-copa-v97-anterior')
 h.broken.add('/GameQuiz/arcade/pool.mjs')
 await assert.rejects(h.event('install'))
 assert.equal(h.waiting,false)
 assert.ok(h.storage.has('gamequiz-copa-v97-anterior'))
 h.broken.clear()
 h.failures.set('/GameQuiz/index.html',2)
 await h.event('install')
 assert.equal(h.waiting,true)
})
test('un activo de otra versión nunca se reemplaza por el módulo actual',async()=>{
 const h=harness()
 const oldName='gamequiz-copa-old',oldVer='8.0.0',old=await h.caches.open(oldName)
 const oldKey='https://example.com/GameQuiz/arcade/app.mjs?v='+oldVer
 await old.put(new Request(oldKey),new Response('old-source'))
 await h.event('install');await h.event('activate');h.offline()
 assert.equal(await (await h.dispatch('arcade/app.mjs?v='+oldVer)).text(),'old-source')
 assert.equal((await h.dispatch('arcade/app.mjs?v=7.0.0')).status,503)
 assert.equal((await h.dispatch('arcade/app.mjs?v='+version)).status,200)
})
test('dominio directo también usa la raíz correcta y permite navegar sin conexión',async()=>{
 const h=harness('https://example.com/')
 await h.event('install');h.offline()
 assert.equal((await h.dispatch('/?v='+version)).status,200)
 assert.equal((await h.dispatch('data/chile.json')).status,200)
})

test('un fallo en descargar música de fondo no bloquea los juegos locales',async()=>{
 const h=harness();h.broken.add('/GameQuiz/audio/pulse.mp3');
 await h.event('install');assert.equal(h.waiting,true);h.offline();
 assert.equal((await h.dispatch('arcade/rush-arena-view.mjs?v='+version)).status,200);
 assert.equal((await h.dispatch('audio/pulse.mp3')).status,503);
});

test('un módulo antiguo servido con la URL de la versión nueva no activa el caché',async()=>{
 const h=harness();h.stale.add('/GameQuiz/arcade/rush-meta.mjs');
 await assert.rejects(h.event('install'),/Contenido de otra versión/);
 assert.equal(h.waiting,false);
 h.stale.clear();await h.event('install');assert.equal(h.waiting,true);h.offline();
 assert.match(await (await h.dispatch('arcade/rush-meta.mjs?v='+version)).text(),/rushLobbyInfo/);
});
