import {RUSH_IDS,isRush,rushLimit} from './rush-meta.mjs'
import { MODES } from './catalog.mjs'
import { icon, storage } from './ui.mjs'
import { cupDay, medal } from './cup.mjs'
import {readProgress} from './progress.mjs'

const order = [...RUSH_IDS,'hockey','formula','snake','partes','galeria','blind','football','motor','domino','ludo','race','golf','pool','bowling','trivia','duel','duel-online','impostor','bingo','cruci','memory','party','reaction','bachillerato','numbers','karaoke','stroop','words','balance','sequence']
const names = {impostor:'El Impostor',golf:'Minigolf 3D',bingo:'Bingo',cruci:'Cruci Quiz',bachillerato:'Bachillerato',karaoke:'Karaoke'}
const filters = {
  all:['Todos',order],
  online:['En línea',order.filter(id=>id!=='duel'&&!MODES.find(m=>m.id===id)?.soloOnly)],
  sports:['Deportes',['hockey','formula','football','motor','race','golf','bowling','pool']],
  party:['Para la fiesta',[...RUSH_IDS,'hockey','galeria','partes','snake','blind','football','motor','domino','ludo','race','duel','duel-online','party','impostor','bingo','golf','pool','bowling','bachillerato','karaoke']],
  mind:['Ingenio',['odd','tower','partes','blind','domino','ludo','trivia','cruci','numbers','words','balance','sequence']],
  quick:['Agilidad',[...RUSH_IDS.filter(id=>id!=='vote'),'hockey','blind','snake','formula','football','motor','race','memory','reaction','stroop']],
  fav:['Favoritos',[]]
}
export function favorites() {
  const ids=storage.get('gq-favorites',[])
  return Array.isArray(ids)?order.filter(id=>ids.includes(id)):[]
}
export function favorite(id) {
  const list=favorites(), on=!list.includes(id)
  storage.set('gq-favorites',on?[...list,id]:list.filter(item=>item!==id))
  return on
}

export const coverPath=id=>'arcade/media/'+(id==='duel-online'?'duel':id)+'.webp'
const aliases={bomb:'bomba patata caliente pasar supervivencia',crown:'corona persecucion atrapar rey',floor:'piso plataforma lava baldosas caer',fruit:'cortar fruta ninja deslizar combos',tower:'torre apilar bloques',odd:'diferencia distinto emoji buscar intruso',vote:'amigos votar preguntas fiesta',cross:'ranita rana cruzar calle carretera rio',domino:'dominó chancho doble fichas mesa puntos',hockey:'hockey de mesa air tejo disco aire dos jugadores',blind:'teclado ciego escribir mecanografia qwerty palabras frases rapidez',formula:'formula 1 f1 carreras autos monoplazas',snake:'culebra snake nokia viborita',partes:'dibujar por partes pasos dibujo',galeria:'concurso dibujo dibujos dibujar votar arte',football:'futbol pelota soccer',motor:'carreras autos kart',race:'carreras obstaculos',pool:'billar',bowling:'bolos',cruci:'crucigrama',golf:'golf',stroop:'colores',bachillerato:'stop',words:'ingles',karaoke:'musica cantar',numbers:'matematica',balance:'matematica',trivia:'preguntas'}
const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
function title(id){return names[id]||(id==='duel'?'Duelo en mesa':MODES.find(m=>m.id===id).name)}
export function filteredGames(filter,term=''){
  const words=normalize(term).split(/\s+/)
  const ids=filter==='fav'?favorites():filters[filter][1]
  return ids.filter(id=>{
    const text=normalize(title(id)+' '+(aliases[id]||''))
    return words.every(word=>text.includes(word))
  })
}
export function bindSearch(root,filter,initial=''){
  const input=root.querySelector('#find-game')
  const reset=root.querySelector('#clear-search')
  input.value=initial
  const refresh=()=>{
    const matches=filteredGames(filter,input.value)
    const active=!!input.value.trim()
    root.querySelectorAll('.tile').forEach(tile=>{tile.hidden=!matches.includes(tile.querySelector('[data-game]').dataset.game)})
    reset.hidden=!input.value
    root.querySelector('#game-count').textContent=matches.length+(matches.length===1?' juego':' juegos')
    root.querySelector('#no-games').hidden=!!matches.length||!active||!root.querySelector('.tile')
    root.querySelector('.classic-strip').hidden=active||filter!=='all'
  }
  input.oninput=refresh
  reset.onclick=()=>{input.value='';refresh();input.focus()}
  refresh()
}

function cards(list,recent=[]) {
  const liked=favorites()
  if(!list.length)return `<div class="panel empty-state"><h2>Aún no tienes favoritos</h2><p>Toca el corazón en cualquier juego para guardarlo aquí.</p><button class="btn btn-primary" data-filter="all">Explorar todos</button></div>`
  return `<div class="shelf">${list.map(id=>{
    const m=id==='duel'?{name:'Duelo en mesa',minutes:'1–3 min'}:MODES.find(x=>x.id===id)
    const name=names[id]||m.name
    const players=id==='snake-online'?'2':id==='vote'?'2–12':isRush(id)?'1–'+rushLimit(id):['ludo','domino'].includes(id)?'1–4':['duel','duel-online'].includes(id)?'2':['pool','snake','hockey'].includes(id)?'1–2':m.soloOnly?'1':id==='galeria'?'2–30':id==='impostor'?'3–30':'1–30'
    return `<article class="tile">
      <button class="tile-body" data-game="${id}">
        <span class="cover"><img src="${coverPath(id)}" alt="" width="560" height="372" loading="${order.indexOf(id)<4?'eager':'lazy'}">${id==='duel'?'<span class="duel-tag">LOCAL</span>':id==='duel-online'?'<span class="duel-tag">ONLINE</span>':''}</span>
        <span class="tile-info">
          ${recent.includes(id)?'<span class="last-played">Volver a jugar</span>':''}
          <strong>${name}</strong>
          <span class="tile-meta">${icon('users')} ${players} <i></i> ${icon('clock')} ${m.minutes}</span>
          <span class="play-disc">${icon('play')}</span>
        </span>
      </button>
      <button class="save send7" data-dare="${id}" aria-label="Compartir ${name}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 11L16 6M9 13L16 18"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></svg></button>
      <button class="save" data-fav="${id}" aria-label="Favorito, ${name}" aria-pressed="${liked.includes(id)}">${icon('heart')}</button>
    </article>`
  }).join('')}</div>`
}
export function recentGames(rows){
  const games=new Set()
  for(const row of rows){
    if(!row.cup&&order.includes(row.mode))games.add(row.mode)
    if(games.size===4)break
  }
  return [...games]
}
export function homeHTML(all,filter) {
  if(all) return `<div class="welcome-row"><h1>Todos los juegos</h1><button class="chip" data-action="surprise">⚄ Al azar</button></div>
  <div class="catalog-search">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
    <input id="find-game" type="search" placeholder="Buscar un juego" aria-label="Buscar un juego" autocomplete="off">
    <button id="clear-search" aria-label="Borrar búsqueda" hidden>×</button><small id="game-count" role="status"></small>
  </div>
  <button type="button" class="pulso-shortcut" data-action="pulso"><strong>Pulso</strong><span>Juegos, TV y radio</span><span aria-hidden="true">›</span></button>
  <div class="tabs filters">${Object.entries(filters).map(([id,[label]])=>`<button class="chip ${filter===id?'active':''}" data-filter="${id}" aria-pressed="${filter===id}">${id==='fav'?icon('heart'):''}${label}</button>`).join('')}</div>
    <div class="panel empty-state" id="no-games" hidden><h2>Sin coincidencias</h2><p>Prueba con otro nombre o cambia el filtro.</p><button class="btn btn-primary" data-filter="all" data-reset="true">Ver todos los juegos</button></div>
    ${cards(filteredGames(filter))}${classic()}`
  const record=storage.get('gq-cup',null)
  const today=record?.day===cupDay()?record:null
  const top=favorites(),recent=recentGames(readProgress())
  const featured=[...new Set([...recent,...order.filter(id=>!isRush(id))])].slice(0,4)
  return `<section class="cup-hero">
    <div class="twinkles" aria-hidden="true">${[1,2,3,4,5].map(()=>'<i></i>').join('')}</div>
    <div class="cup-copy">
      <span class="daily">${icon('zap')} Desafío diario</span>
      <h1>Copa <em>Relámpago</em></h1>
      <p>6 minijuegos para batir tu récord.</p>
      <div class="cup-actions">
        <button class="play-now" data-action="cup">${icon('play')} ${today?'Reintentar':'Jugar ahora'}</button>
        <button class="join-now" data-action="join">${icon('ticket')} Unirme con código</button>
      </div>
    </div>
  </section>
  <div class="shelf-title"><h2>${icon('zap')} Minijuegos exprés</h2><button data-filter="quick">Ver todos</button></div>
  ${cards(RUSH_IDS)}
  <div class="shelf-title"><h2>${icon('gamepad')} ${recent.length?'Para ti':'Juegos destacados'}</h2><button data-nav="games">Ver todos ${icon('grid')}</button></div>
  ${cards(featured,recent)}
  ${top.length?`<div class="shelf-title"><h2>${icon('heart')} Tus favoritos</h2></div>${cards(top.slice(0,4))}`:''}
  <div class="shelf-title"><h2>${icon('users')} Para jugar en grupo</h2><button data-nav="multi">Crear sala</button></div>
  ${cards(['galeria','blind','football','domino','pool','bowling','trivia','duel','duel-online','impostor','bachillerato','karaoke','party','bingo','stroop'])}
  ${classic()}`
}
function classic() {
  return `<div class="classic-strip"><div><b>Juegos clásicos</b><p>Dibuja y Adivina, Incógnito y Mundo Quiz 3D.</p></div><a href="classic.html">Abrir clásicos</a></div>`
}
export function cupStats() {
  const r=storage.get('gq-cup',null)
  if(!r)return ''
  const active=r.day===cupDay()
  return `<div class="cup-card"><img src="arcade/media/trophy.webp" alt=""><div><h2>Copa Relámpago</h2><p>Mejor marca histórica · ${r.bestEver} pts</p>
    <p>${active?'Hoy · '+r.attempts+' intento'+(r.attempts===1?'':'s')+' · '+r.best+' pts · '+(medal(r.correct)||'Sin medalla'):'El reto de hoy está disponible'}</p></div>
    <button class="btn btn-primary" data-action="cup">Jugar</button></div>`
}
