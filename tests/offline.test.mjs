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
 const handlers={},storage=new Map(),calls=[],broken=new Set(),failures=new Map(),stale=new Set(),negativeCache=new Set()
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
  if(broken.has(path)||negativeCache.has(path)&&!url.searchParams.has('_gq_retry'))return new Response('Missing',{status:404})
  if(stale.has(path))return new Response('old build bytes')
  if(path.endsWith('/index.html'))return new Response(readFileSync('index.html','utf8'))
  if(path.endsWith('/invitacion.html'))return new Response(readFileSync('invitacion.html','utf8'))
  if(path.endsWith('/amigo-secreto.html'))return new Response(readFileSync('amigo-secreto.html','utf8'))
  if(path.endsWith('/texto-qr.html'))return new Response(readFileSync('texto-qr.html','utf8'))
  const relative=decodeURIComponent(path.slice(new URL(scope).pathname.length));return new Response(readFileSync(relative))
 }})
 const event=name=>{let promise;handlers[name]({waitUntil(p){promise=p}});return promise}
 const dispatch=(path,options={})=>{let promise;handlers.fetch({request:new Request(new URL(path,scope),options),respondWith(p){promise=p}});return promise}
 return {event,dispatch,caches,storage,calls,broken,failures,stale,negativeCache,get waiting(){return waiting},get claimed(){return claimed},offline(){online=false}}
}
test('la descarga inicial contiene todas las imágenes, módulos y bancos de juegos locales, sin API ni medios de streaming',()=>{
 for(const dir of ['arcade','css','data','icons','js']){
  const files=readdirSync(dir,{recursive:true}).filter(f=>types.test(f)).map(f=>dir+'/'+f)
  for(const file of files)assert.ok(assets.includes(file),file)
 }
 assert.equal(new Set(assets).size,assets.length)
 assert.ok(assets.includes('index.html')&&assets.includes('manifest.json'))
 assert.deepEqual(assets.filter(p=>/^(?:api|audio|music)\//.test(p)),['audio/pulse.mp3','audio/franco-pulso.mp3','audio/franco-fiesta.mp3','audio/franco-publico.mp3'])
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
 for(const route of ['','?v=99.0.0','index.html?room=ARENA','index.html?challenge=demo','invitacion.html#i=demo','arcade/invite-recipient.mjs?v='+version,'arcade/app.mjs?v='+version,'arcade/pool.mjs?v='+version,'arcade/parts-core.mjs?v='+version,'arcade/parts-art.mjs?v='+version,'arcade/parts-editor.mjs?v='+version,'arcade/parts-icons.mjs?v='+version,'arcade/parts-progress.mjs?v='+version,'arcade/parts-view-modern.mjs?v='+version,'arcade/parts-remaster.css?v='+version,'arcade/gallery-rules.mjs?v='+version,'arcade/gallery-editor-core.mjs?v='+version,'arcade/gallery-render.mjs?v='+version,'arcade/gallery-editor.mjs?v='+version,'arcade/gallery-modern-view.mjs?v='+version,'arcade/gallery-progress.mjs?v='+version,'arcade/gallery-remaster.css?v='+version,'arcade/rush-arena.mjs?v='+version,'audio/pulse.mp3','audio/franco-fiesta.mp3','audio/franco-publico.mp3','arcade/franco-party.mjs','arcade/media/franco-gira.webp','arcade/media/golf.webp','arcade/reference/photos/moai.webp','data/trivia.json','data/cruci-chile.json']){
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

test('Salto Turbo v2: pista, mallas, CSS y progreso exactos tras instalación offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const before=h.calls.length
 for(const path of ['arcade/race-modern.mjs','arcade/race.mjs','arcade/course.mjs','arcade/sports.mjs','arcade/salto-obstacle-models.mjs','arcade/salto-progress.mjs','arcade/salto-remaster.css','arcade/media/race.webp','arcade/progress.mjs','arcade/engine.mjs','arcade/levels.mjs','arcade/leaderboard.mjs']){
  const response=await h.dispatch(path+'?v='+version);assert.equal(response.status,200,path);assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(path))
 }
 assert.equal(h.calls.length,before);assert.equal(h.dispatch('api/race',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)
})

test('Bowling v2 · new physics, models, controls and personal progress load after offline install',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const previous=h.calls.length
 for(const p of ['arcade/bowling-modern.mjs','arcade/bowling.mjs','arcade/bowling-models.mjs','arcade/bowling-view.mjs','arcade/bowling-progress.mjs','arcade/bowling-remaster.css','arcade/media/bowling.webp','arcade/audio.mjs','arcade/leaderboard.mjs','arcade/levels.mjs']){const r=await h.dispatch(p+'?v='+version);assert.equal(r.status,200,p);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(p))}
 assert.equal(h.calls.length,previous);assert.equal(h.dispatch('api/action',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)
})

test('Balanza v2 · escala, retos, Pulso y progreso se instalan offline con bytes exactos',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const before=h.calls.length;
 for(const p of ['arcade/balance-modern.mjs','arcade/balance-view.mjs','arcade/balance-remaster.css','arcade/balance-progress.mjs','arcade/pulse-balance.mjs','arcade/media/balance.webp','arcade/pulse-list.mjs','arcade/engine.mjs','arcade/practice.mjs','arcade/round.mjs']){const r=await h.dispatch(p+'?v='+version);assert.equal(r.status,200,p);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(p))}
 assert.equal(h.calls.length,before);assert.equal(h.dispatch('api/action',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined);
})

test('Party Mix v2 · playlist, progresos, Pulso y portada se leen offline desde los bytes de versión',async()=>{const h=harness();await h.event('install');await h.event('activate');h.offline();const n=h.calls.length;for(const p of ['arcade/party-modern.mjs','arcade/party-progress.mjs','arcade/party-remaster.css','arcade/pulse-party.mjs','arcade/media/party.webp','arcade/engine.mjs','arcade/round.mjs','arcade/pulse-list.mjs','arcade/balance-view.mjs','arcade/stroop-modern.mjs']){const res=await h.dispatch(p+'?v='+version);assert.equal(res.status,200,p);assert.deepEqual(Buffer.from(await res.arrayBuffer()),readFileSync(p))}assert.equal(h.calls.length,n);assert.equal(h.dispatch('api/action',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)});

test('Súper Trivia v2 · diagramas originales, retos, progreso y Pulso instalados con bytes exactos',async()=>{const h=harness();await h.event('install');await h.event('activate');h.offline();const before=h.calls.length;for(const p of ['arcade/trivia-modern.mjs','arcade/trivia-didactic.mjs','arcade/trivia-visual-bank.mjs','arcade/trivia-progress.mjs','arcade/trivia-images.mjs','arcade/trivia-remaster.css','arcade/pulse-trivia.mjs','arcade/media/trivia.webp','arcade/reference/trivia-visual/card-01.svg','arcade/reference/trivia-visual/card-38.svg','arcade/reference/trivia-visual/card-50.svg']){const r=await h.dispatch(p+'?v='+version);assert.equal(r.status,200,p);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(p))}assert.equal(h.calls.length,before);assert.equal(h.dispatch('api/action',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)});
test('Maestro del Frío · nueve retos, arte original y juego Pulso permanecen disponibles offline',async()=>{const h=harness();await h.event('install');await h.event('activate');h.offline();const before=h.calls.length;for(const p of ['arcade/frio-core.mjs','arcade/pulse-frio.mjs','arcade/frio.css','arcade/media/frio-ac.webp','arcade/media/frio-tecnico.webp','arcade/pulse-list.mjs','arcade/pulse-games.mjs']){const r=await h.dispatch(p+'?v='+version);assert.equal(r.status,200,p);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(p))}assert.equal(h.calls.length,before);assert.equal(h.dispatch('api/profile/feed',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)});
test('Dibujo sorpresa vivo · los doce montajes, guías, escena y exportación están disponibles offline',async()=>{const h=harness();await h.event('install');await h.event('activate');h.offline();const before=h.calls.length;for(const p of ['arcade/parts-layout.mjs','arcade/parts-guide.mjs','arcade/parts-smart.mjs','arcade/parts-scene.mjs','arcade/parts-life.css','arcade/parts-view-modern.mjs','arcade/parts-editor.mjs','arcade/parts-art.mjs']){const r=await h.dispatch(p+'?v='+version);assert.equal(r.status,200,p);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(p))}assert.equal(h.calls.length,before);assert.equal(h.dispatch('api/profile/sync',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)});
test('Maestro del Frío Turbo · los ocho minirretos y sus recursos quedan disponibles offline',async()=>{const h=harness();await h.event('install');await h.event('activate');h.offline();const before=h.calls.length;for(const p of ['arcade/frio-v2-core.mjs','arcade/frio-v2-art.mjs','arcade/pulse-frio-v2.mjs','arcade/frio-v2.css','arcade/media/frio-tecnico.webp','arcade/media/frio-ac.webp']){const r=await h.dispatch(p+'?v='+version);assert.equal(r.status,200,p);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(p))}assert.equal(h.calls.length,before)});

test('prior complete release reuses every byte-identical hash and downloads only changed or HTML assets',async()=>{
 const h=harness(),oldVersion='14.1.2-old',old=await h.caches.open('gamequiz-copa-release-'+oldVersion),hashes=JSON.parse(source.match(/const ASSET_HASHES=(\{[^\n]*\});/)[1]);
 const changed=new Set(['arcade/app.mjs','arcade/frio-v2-core.mjs','arcade/frio-v2-art.mjs']);
 for(const p of Object.keys(hashes)){if(p==='arcade/frio-v2-art.mjs')continue;await old.put(new Request('https://example.com/GameQuiz/'+p+'?v='+oldVersion),new Response(changed.has(p)?'wrong bytes':readFileSync(p)))}
 await h.event('install');assert.equal(h.waiting,true);assert.equal(h.storage.get(cacheName).size,assets.length);assert.equal(h.calls.length,8);
 assert.deepEqual(h.calls.map(x=>new URL(x).pathname.replace('/GameQuiz/','')).sort(),['amigo-secreto.html','arcade/app.mjs','arcade/frio-v2-art.mjs','arcade/frio-v2-core.mjs','classic.html','index.html','invitacion.html','texto-qr.html'].sort());
 await h.event('activate');h.offline();const r=await h.dispatch('arcade/pulse-frio-v2.mjs?v='+version);assert.equal(r.headers.get('Content-Type'),'text/javascript; charset=utf-8');assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync('arcade/pulse-frio-v2.mjs'));
 const img=await h.dispatch('arcade/media/frio-ac.webp?v='+version);assert.equal(img.headers.get('Content-Type'),'image/webp');assert.deepEqual(Buffer.from(await img.arrayBuffer()),readFileSync('arcade/media/frio-ac.webp'));
 assert.equal((await h.dispatch('arcade/app.mjs?v='+oldVersion)).status,200)
});
test('retry bypasses a temporary cached 404 but stores only the canonical version key',async()=>{
 const h=harness();h.negativeCache.add('/GameQuiz/arcade/frio-v2-core.mjs');await h.event('install');assert.equal(h.waiting,true);
 const requests=h.calls.filter(x=>x.includes('/frio-v2-core.mjs'));assert.equal(requests.length,2);assert.ok(new URL(requests[1]).searchParams.has('_gq_retry'));assert.ok([...h.storage.get(cacheName).keys()].every(k=>!k.includes('_gq_retry')));
 h.offline();const r=await h.dispatch('arcade/frio-v2-core.mjs?v='+version);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync('arcade/frio-v2-core.mjs'))
});
test('prior stale bytes are rejected if the correct version is not reachable',async()=>{
 const h=harness(),old=await h.caches.open('gamequiz-copa-release-14.0.0');await old.put(new Request('https://example.com/GameQuiz/arcade/frio-v2-core.mjs?v=14.0.0'),new Response('corrupt prior bytes'));h.broken.add('/GameQuiz/arcade/frio-v2-core.mjs');await assert.rejects(h.event('install'));assert.equal(h.waiting,false);assert.ok(h.storage.has('gamequiz-copa-release-14.0.0'));assert.equal(await (await old.match(new Request('https://example.com/GameQuiz/arcade/frio-v2-core.mjs?v=14.0.0'))).text(),'corrupt prior bytes')
});
test('after interrupted install already verified bytes are reused, missing resource retried without losing previous cache',async()=>{
 const h=harness();h.broken.add('/GameQuiz/arcade/frio-v2-core.mjs');await assert.rejects(h.event('install'));const partial=h.storage.get(cacheName).size;assert.ok(partial>10);h.broken.clear();const before=h.calls.length;await h.event('install');assert.equal(h.waiting,true);assert.equal(h.storage.get(cacheName).size,assets.length);assert.ok(h.calls.length-before<assets.length);
});
test('Órbita Flash: four skills, daily challenge, mascot and styles are available offline',async()=>{const h=harness();await h.event('install');await h.event('activate');h.offline();const before=h.calls.length;for(const p of ['arcade/orbita-core.mjs','arcade/pulse-orbita.mjs','arcade/orbita.css','arcade/media/orbita-mascot.webp','arcade/media/orbita-logo.webp','arcade/media/orbita-wave.webp','arcade/media/orbita-nova.webp','arcade/media/orbita-world-nebula.webp','arcade/media/orbita-world-aurora.webp','arcade/media/orbita-world-solar.webp','arcade/pulse-list.mjs','arcade/pulse-games.mjs','arcade/pwa-update.mjs']){const r=await h.dispatch(p+'?v='+version);assert.equal(r.status,200,p);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(p))}assert.equal(h.calls.length,before)});
test('Pulso 14.2 · catálogo, logos, pizza, penales y dibujos locales abren offline bajo /GameQuiz/',async()=>{
 const h=harness()
 await h.event('install')
 await h.event('activate')
 h.offline()
 const before=h.calls.length
 const paths=['pulse-bite.mjs','pulse-pair-core.mjs','pulse-penalty.mjs','pulse-penalty-art.mjs','pulse-pizza.mjs','pulse-pizza-art.mjs','pulso-directory.mjs','pulso-pair.css','pulso-discover.css','media/pulso-pizza.svg','media/pulso-penales.svg','pulse-live.mjs','pulse-toons.mjs','pulse-cartoons.mjs']
 for(const name of paths){
  const path='arcade/'+name
  const res=await h.dispatch(path+'?v='+version)
  assert.equal(res.status,200,name)
  assert.deepEqual(Buffer.from(await res.arrayBuffer()),readFileSync(path))
 }
 assert.equal(h.calls.length,before)
})

test('Penales Copa · all new assets load offline on Pages, including versionless Blender WebP URLs',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const prior=h.calls.length
 const routes=['arcade/pulse-penalty-cup.mjs?v='+version,'arcade/penalty-cup-core.mjs?v='+version,'arcade/penalty-cup-progress.mjs?v='+version,'arcade/penalty-cup.css?v='+version,...['stadium','keeper','striker'].flatMap(k=>[0,1,2].map(n=>'arcade/media/penalty-cup-'+k+'-'+n+'.webp'))]
 for(const route of routes){const r=await h.dispatch(route);assert.equal(r.status,200,route);assert.equal(Buffer.compare(Buffer.from(await r.arrayBuffer()),readFileSync(route.split('?')[0])),0,route)}
 assert.equal(h.calls.length,prior,'no network requests')
})

test('Pizzería Festival · new modules, CSS and all Blender WebP bytes load offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const prior=h.calls.length
 const routes=['arcade/pulse-pizza-festival.mjs?v='+version,'arcade/pizza-festival-core.mjs?v='+version,'arcade/pizza-festival-progress.mjs?v='+version,'arcade/pizza-festival.css?v='+version,...['chef','kitchen'].flatMap(k=>[0,1,2].map(n=>'arcade/media/pizza-festival-'+k+'-'+n+'.webp')),'arcade/media/pizza-festival-pie-0.webp','arcade/media/pizza-festival-pie-1.webp']
 for(const route of routes){const r=await h.dispatch(route);assert.equal(r.status,200,route);assert.equal(Buffer.compare(Buffer.from(await r.arrayBuffer()),readFileSync(route.split('?')[0])),0,route)}
 assert.equal(h.calls.length,prior)
})

test('Jardín de margaritas · every original render and module is ready offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const calls=h.calls.length
 const files=['arcade/meadow-magic-core.mjs?v='+version,'arcade/meadow-magic-progress.mjs?v='+version,'arcade/pulse-meadow-magic.mjs?v='+version,'arcade/meadow-magic.css?v='+version,...['garden-0','garden-1','garden-2','bee-0','bee-1','bee-2','bee-fly','bird','butterfly','flower-0','flower-1','flower-2','flower-3'].map(x=>'arcade/media/meadow-magic-'+x+'.webp')]
 for(const path of files){const r=await h.dispatch(path);assert.equal(r.status,200,path);assert.equal(Buffer.compare(Buffer.from(await r.arrayBuffer()),readFileSync(path.split('?')[0])),0,path)}
 assert.equal(h.calls.length,calls)
})

test('Aurora Austral · canvas, educational challenges and three original landscapes work offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const prior=h.calls.length
 for(const route of ['arcade/aurora-core.mjs?v='+version,'arcade/pulse-aurora.mjs?v='+version,'arcade/aurora-austral.css?v='+version,...[0,1,2].map(i=>'arcade/media/aurora-austral-scene-'+i+'.webp')]){
  const r=await h.dispatch(route);assert.equal(r.status,200,route);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(route.split('?')[0]))
 }
 assert.equal(h.calls.length,prior);assert.equal(h.dispatch('api/profile/sync',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)
})

test('El último tren · complete cases, original scenes and evidence available offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const prior=h.calls.length
 for(const route of ['arcade/train-case-core.mjs?v='+version,'arcade/pulse-train-case.mjs?v='+version,'arcade/train-case.css?v='+version,...['scene-0','scene-1','scene-2','clock','bag','ticket','note','inspector'].map(i=>'arcade/media/train-case-'+i+'.webp')]){
  const r=await h.dispatch(route);assert.equal(r.status,200,route);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(route.split('?')[0]))
 }
 assert.equal(h.calls.length,prior);assert.equal(h.dispatch('api/profile/sync',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)
})

test('Central de rescate · complete board, original dioramas and vehicles available offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const prior=h.calls.length
 for(const route of ['arcade/central-routes-core.mjs?v='+version,'arcade/pulse-central-routes.mjs?v='+version,'arcade/central-routes.css?v='+version,...['scene-0','scene-1','scene-2','guide','cart-blue','cart-coral','cart-green'].map(i=>'arcade/media/central-routes-'+i+'.webp')]){
  const r=await h.dispatch(route);assert.equal(r.status,200,route);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(route.split('?')[0]))
 }
 assert.equal(h.calls.length,prior);assert.equal(h.dispatch('api/profile/sync',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)
})

test('Oráculo · probability experiments, original tokens and lab scenes available offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const prior=h.calls.length
 for(const route of ['arcade/oracle-chance-core.mjs?v='+version,'arcade/pulse-oracle-chance.mjs?v='+version,'arcade/oracle-chance.css?v='+version,...['scene-0','scene-1','scene-2','owl','machine','die','sun','moon','star','planet'].map(i=>'arcade/media/oracle-chance-'+i+'.webp')]){
  const r=await h.dispatch(route);assert.equal(r.status,200,route);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(route.split('?')[0]))
 }
 assert.equal(h.calls.length,prior);assert.equal(h.dispatch('api/profile/sync',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)
})

test('Serpiente mini · Huerto turbo core, original fruits, characters and maps work offline',async()=>{
 const h=harness();await h.event('install');await h.event('activate');h.offline();const prior=h.calls.length
 for(const route of ['arcade/snake-orchard-core.mjs?v='+version,'arcade/pulse-snake-orchard.mjs?v='+version,'arcade/snake-orchard.css?v='+version,...['scene-0','scene-1','scene-2','snake-mint','snake-coral','snake-nova','apple','banana','berry','melon','gold','stone','log','crystal'].map(i=>'arcade/media/snake-orchard-'+i+'.webp')]){
  const r=await h.dispatch(route);assert.equal(r.status,200,route);assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(route.split('?')[0]))
 }
 assert.equal(h.calls.length,prior);assert.equal(h.dispatch('api/profile/sync',{method:'POST',headers:{Authorization:'Bearer test'}}),undefined)
})
