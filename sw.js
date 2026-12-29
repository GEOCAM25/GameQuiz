// Offline first-party games only: API requests, credentials and external/audio
// streams never enter this cache. A release is activated only after its full
// static graph is installed so a reload cannot mix HTML and module versions.
const ASSET_VERSION='11.5.0';
const CACHE='gamequiz-copa-release-'+ASSET_VERSION;
const ASSETS=["index.html","classic.html","invitacion.html","manifest.json","arcade/app.mjs","arcade/arena.css","arcade/art-game.mjs","arcade/art-history.mjs","arcade/art-view.mjs","arcade/audio.mjs","arcade/avatar-animation.mjs","arcade/avatar-model.mjs","arcade/blind-view.mjs","arcade/blind.css","arcade/blind.mjs","arcade/bowling-view.mjs","arcade/bowling.mjs","arcade/catalog.mjs","arcade/challenge.mjs","arcade/character-stage.mjs","arcade/characters.mjs","arcade/chat.mjs","arcade/classic-share.mjs","arcade/classic.css","arcade/cloud-profile.mjs","arcade/club.css","arcade/club7.css","arcade/club8.css","arcade/coast.mjs","arcade/course.mjs","arcade/crossword-club.mjs","arcade/cup.mjs","arcade/duel-engine.mjs","arcade/duel-online-view.mjs","arcade/duel-online.mjs","arcade/duel-questions.mjs","arcade/duel.css","arcade/duel.mjs","arcade/easy.mjs","arcade/engine.mjs","arcade/festival.css","arcade/football-motion.mjs","arcade/football-view.mjs","arcade/football.mjs","arcade/formula-view.mjs","arcade/formula.mjs","arcade/game-views.mjs","arcade/garage.mjs","arcade/golf-camera.mjs","arcade/golf.mjs","arcade/gp-scene.mjs","arcade/green.mjs","arcade/hockey.mjs","arcade/home.mjs","arcade/impostor.mjs","arcade/invitaciones.css","arcade/invite-card.mjs","arcade/invite-editor.mjs","arcade/invite-recipient.mjs","arcade/karaoke-core.mjs","arcade/karaoke.mjs","arcade/leaderboard.mjs","arcade/levels.mjs","arcade/ludo-view.mjs","arcade/ludo.mjs","arcade/lyrics.mjs","arcade/media/Nunito400Regular.woff","arcade/media/Nunito700Bold.woff","arcade/media/OFL.txt","arcade/media/avatars/c0.webp","arcade/media/avatars/c1.webp","arcade/media/avatars/c10.webp","arcade/media/avatars/c11.webp","arcade/media/avatars/c12.webp","arcade/media/avatars/c13.webp","arcade/media/avatars/c14.webp","arcade/media/avatars/c15.webp","arcade/media/avatars/c16.webp","arcade/media/avatars/c17.webp","arcade/media/avatars/c18.webp","arcade/media/avatars/c19.webp","arcade/media/avatars/c2.webp","arcade/media/avatars/c20.webp","arcade/media/avatars/c21.webp","arcade/media/avatars/c22.webp","arcade/media/avatars/c23.webp","arcade/media/avatars/c24.webp","arcade/media/avatars/c25.webp","arcade/media/avatars/c26.webp","arcade/media/avatars/c27.webp","arcade/media/avatars/c28.webp","arcade/media/avatars/c29.webp","arcade/media/avatars/c3.webp","arcade/media/avatars/c30.webp","arcade/media/avatars/c31.webp","arcade/media/avatars/c32.webp","arcade/media/avatars/c33.webp","arcade/media/avatars/c34.webp","arcade/media/avatars/c35.webp","arcade/media/avatars/c36.webp","arcade/media/avatars/c37.webp","arcade/media/avatars/c38.webp","arcade/media/avatars/c39.webp","arcade/media/avatars/c4.webp","arcade/media/avatars/c5.webp","arcade/media/avatars/c6.webp","arcade/media/avatars/c7.webp","arcade/media/avatars/c8.webp","arcade/media/avatars/c9.webp","arcade/media/bachillerato.webp","arcade/media/balance.webp","arcade/media/bingo.webp","arcade/media/blind.webp","arcade/media/bowling.webp","arcade/media/copa.webp","arcade/media/cruci.webp","arcade/media/duel.webp","arcade/media/football.svg","arcade/media/football.webp","arcade/media/formula.webp","arcade/media/fox.webp","arcade/media/galeria.webp","arcade/media/golf.webp","arcade/media/hockey.webp","arcade/media/impostor.webp","arcade/media/karaoke.webp","arcade/media/ludo.webp","arcade/media/memory.webp","arcade/media/modelos-viaje.webp","arcade/media/modelos.webp","arcade/media/motor.webp","arcade/media/numbers.webp","arcade/media/partes.webp","arcade/media/party.webp","arcade/media/pool.webp","arcade/media/race.webp","arcade/media/reaction.webp","arcade/media/sequence.webp","arcade/media/snake.webp","arcade/media/stroop.webp","arcade/media/trivia.webp","arcade/media/trophy.webp","arcade/media/words.webp","arcade/media/world-arena.webp","arcade/media/world-cosmos.webp","arcade/media/world-islands.webp","arcade/media/world-library.webp","arcade/motor.mjs","arcade/party-games.mjs","arcade/party-views.mjs","arcade/pass-impostor.mjs","arcade/play.css","arcade/pool-view.mjs","arcade/pool.mjs","arcade/practice.mjs","arcade/precision.mjs","arcade/progress.mjs","arcade/qr-tool.mjs","arcade/qr-vendor.mjs","arcade/race.mjs","arcade/reference/animales.svg","arcade/reference/anime.svg","arcade/reference/banderas.svg","arcade/reference/batman.svg","arcade/reference/chile.svg","arcade/reference/cine.svg","arcade/reference/comerciales.svg","arcade/reference/cuerpo.svg","arcade/reference/curiosos.svg","arcade/reference/dc.svg","arcade/reference/deportes.svg","arcade/reference/disney.svg","arcade/reference/dragonball.svg","arcade/reference/english.svg","arcade/reference/espacio.svg","arcade/reference/famosos.svg","arcade/reference/farandula.svg","arcade/reference/futbol.svg","arcade/reference/gastronomia.svg","arcade/reference/geek.svg","arcade/reference/greys.svg","arcade/reference/harrypotter.svg","arcade/reference/hbo.svg","arcade/reference/histchile.svg","arcade/reference/historia.svg","arcade/reference/learn.svg","arcade/reference/letras.svg","arcade/reference/lotr.svg","arcade/reference/marvel.svg","arcade/reference/memes.svg","arcade/reference/netflix.svg","arcade/reference/onepiece.svg","arcade/reference/photos/anatomy.webp","arcade/reference/photos/astronaut.webp","arcade/reference/photos/basket.webp","arcade/reference/photos/billboard.webp","arcade/reference/photos/book.webp","arcade/reference/photos/bridge.webp","arcade/reference/photos/building.webp","arcade/reference/photos/car.webp","arcade/reference/photos/castle.webp","arcade/reference/photos/cave.webp","arcade/reference/photos/cells.webp","arcade/reference/photos/chess.webp","arcade/reference/photos/cinematography.webp","arcade/reference/photos/circuit.webp","arcade/reference/photos/city.webp","arcade/reference/photos/city2.webp","arcade/reference/photos/comic.webp","arcade/reference/photos/compass.webp","arcade/reference/photos/console.webp","arcade/reference/photos/credits.txt","arcade/reference/photos/desert.webp","arcade/reference/photos/dinosaur.webp","arcade/reference/photos/filmset.webp","arcade/reference/photos/flags.webp","arcade/reference/photos/flowers.webp","arcade/reference/photos/fog.webp","arcade/reference/photos/food.webp","arcade/reference/photos/forest.webp","arcade/reference/photos/fossil.webp","arcade/reference/photos/galaxy.webp","arcade/reference/photos/garage.webp","arcade/reference/photos/geology.webp","arcade/reference/photos/globe.webp","arcade/reference/photos/headphones.webp","arcade/reference/photos/highway.webp","arcade/reference/photos/hospital.webp","arcade/reference/photos/instrument.webp","arcade/reference/photos/internet.webp","arcade/reference/photos/island.webp","arcade/reference/photos/japan.webp","arcade/reference/photos/japancastle.webp","arcade/reference/photos/katana.webp","arcade/reference/photos/kitchen.webp","arcade/reference/photos/library.webp","arcade/reference/photos/lighthouse.webp","arcade/reference/photos/market.webp","arcade/reference/photos/market2.webp","arcade/reference/photos/mask.webp","arcade/reference/photos/microphone.webp","arcade/reference/photos/moai.webp","arcade/reference/photos/moon.webp","arcade/reference/photos/mountain.webp","arcade/reference/photos/nebula.webp","arcade/reference/photos/neon.webp","arcade/reference/photos/nightcity.webp","arcade/reference/photos/origami.webp","arcade/reference/photos/parrot.webp","arcade/reference/photos/patagonia.webp","arcade/reference/photos/pencil.webp","arcade/reference/photos/piano.webp","arcade/reference/photos/popcorn2.webp","arcade/reference/photos/projection.webp","arcade/reference/photos/rainforest2.webp","arcade/reference/photos/reef.webp","arcade/reference/photos/robot.webp","arcade/reference/photos/rocket.webp","arcade/reference/photos/roller.webp","arcade/reference/photos/sailing.webp","arcade/reference/photos/science.webp","arcade/reference/photos/shop.webp","arcade/reference/photos/spice.webp","arcade/reference/photos/stadium.webp","arcade/reference/photos/storm.webp","arcade/reference/photos/suburb2.webp","arcade/reference/photos/telescope.webp","arcade/reference/photos/theater.webp","arcade/reference/photos/track.webp","arcade/reference/photos/trackfield.webp","arcade/reference/photos/tv.webp","arcade/reference/photos/valpo.webp","arcade/reference/photos/volcano.webp","arcade/reference/photos/wild.webp","arcade/reference/photos/worldmap.webp","arcade/reference/pixar.svg","arcade/reference/pop.svg","arcade/reference/prehistoria.svg","arcade/reference/rapidos.svg","arcade/reference/shrek.svg","arcade/reference/simpsons.svg","arcade/reference/spiderman.svg","arcade/reference/starwars.svg","arcade/reference/stranger.svg","arcade/reference/tecnologia.svg","arcade/reference/telenovelas.svg","arcade/reference/terror.svg","arcade/reference/trivia.svg","arcade/reference/tronos.svg","arcade/room-request.mjs","arcade/round.mjs","arcade/scene.mjs","arcade/share.mjs","arcade/shot-tools.mjs","arcade/snake-duel.mjs","arcade/snake-view.mjs","arcade/snake.mjs","arcade/sports.mjs","arcade/studio.css","arcade/studio.mjs","arcade/style.css","arcade/table.mjs","arcade/tools-view.mjs","arcade/tools.css","arcade/track-controls.mjs","arcade/trivia-extra.mjs","arcade/trivia-images.mjs","arcade/ui.mjs","arcade/world.mjs","css/style.css","data/animales.json","data/anime.json","data/banderas.json","data/batman.json","data/chile.json","data/cine.json","data/comerciales.json","data/cruci-chile.json","data/cruci.json","data/cuerpo.json","data/curiosos.json","data/dc.json","data/deportes.json","data/disney.json","data/dragonball.json","data/draw.json","data/espacio.json","data/famosos.json","data/farandula.json","data/futbol.json","data/gastronomia.json","data/geek.json","data/greys.json","data/harrypotter.json","data/hbo.json","data/histchile.json","data/historia.json","data/impostor.json","data/karaoke.json","data/letras.json","data/lotr.json","data/marvel.json","data/memes.json","data/mojate.json","data/netflix.json","data/onepiece.json","data/palabras.json","data/pixar.json","data/pop.json","data/prehistoria.json","data/rapidos.json","data/shrek.json","data/simpsons.json","data/spiderman.json","data/starwars.json","data/stranger.json","data/tecnologia.json","data/telenovelas.json","data/terror.json","data/trivia.json","data/tronos.json","data/tv.json","icons/icon-192.png","icons/icon-512.png","js/app.js","js/audio.js","js/config.js","js/crossword.js","js/draw.js","js/fun.js","js/impostor.js","js/karaoke.js","js/karsync.js","js/mojate.js","js/mundo.js","js/theme.js","js/tv.js","js/vendor/three.min.js"];
const root=new URL(self.registration.scope);
const paths=new Map(ASSETS.map(path=>[new URL(path,root).pathname,path]));
paths.set(root.pathname,'index.html');
const cacheKey=(path,version=ASSET_VERSION)=>{
 const url=new URL(path,root);url.searchParams.set('v',version);return new Request(url);
};
const offlineResponse=()=>new Response('Recurso no disponible sin conexión.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
async function download(path,c){
 const request=cacheKey(path);
 let err;
 for(let attempt=0;attempt<3;attempt++){
  try{
   const r=await fetch(new Request(request,{cache:'reload',credentials:'same-origin',redirect:'error'}));
   if(!r.ok||r.type==='opaque')throw Error('Recurso ausente: '+path);
   if(path==='index.html'&&!(await r.clone().text()).includes('arcade/app.mjs?v='+ASSET_VERSION))throw Error('La página todavía no corresponde a la nueva versión.');
   if(path==='invitacion.html'&&!(await r.clone().text()).includes('arcade/invite-recipient.mjs?v='+ASSET_VERSION))throw Error('La invitación no corresponde a esta versión.');
   await c.put(request,r);return;
  }catch(e){err=e}
 }
 throw err;
}
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 // Bounded parallelism on mobile. Retry short failures but don't activate a
 // partially installed title. A previous complete version remains playable.
 for(let i=0;i<ASSETS.length;i+=12)await Promise.all(ASSETS.slice(i,i+12).map(path=>download(path,c)));
 await self.skipWaiting();
})());});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 const keys=(await caches.keys()).filter(k=>k.startsWith('gamequiz-')&&k!==CACHE);
 // One prior release remains available for exact-version fetches from a tab
 // which was already open during the update; never substitute a different version.
 await Promise.all(keys.slice(0,-1).map(k=>caches.delete(k)));
 await self.clients.claim();
})());});
async function cachedExact(path,version){
 const key=cacheKey(path,version);
 const current=await caches.open(CACHE);
 if(version===ASSET_VERSION)return current.match(key);
 const keys=(await caches.keys()).filter(k=>k.startsWith('gamequiz-')&&k!==CACHE);
 for(const name of keys.reverse()){
  const hit=await (await caches.open(name)).match(key);
  if(hit)return hit;
 }
 return undefined;
}
self.addEventListener('fetch',e=>{
 const request=e.request,u=new URL(request.url);
 if(request.method!=='GET'||u.origin!==root.origin||request.headers.has('Authorization'))return;
 const path=paths.get(u.pathname);
 if(!path)return; // API, music, audio, outside-scope, external and unknown paths.
 const shell=path==='index.html'||path==='classic.html'||path==='invitacion.html';
 // Navigation search parameters carry room/challenge/version links; the
 // address stays unchanged while using the installed app shell. The worker's
 // update cycle, not an individual HTML fetch, changes the release.
 const version=shell?ASSET_VERSION:u.searchParams.get('v')||ASSET_VERSION;
 e.respondWith((async()=>{
  const hit=await cachedExact(path,version);if(hit)return hit;
  // Storage may have been evicted. Repair this static release only with the
  // canonical versioned URL; don't cache arbitrary query-bearing responses.
  if(version===ASSET_VERSION){
   try{const c=await caches.open(CACHE);await download(path,c);return (await c.match(cacheKey(path)))||offlineResponse()}catch{return offlineResponse()}
  }
  // An open tab may request a newer or earlier release during rollout. It
  // can use the network, but must never populate the current release cache.
  try{return await fetch(request)}catch{return offlineResponse()}
 })());
});
