import { MODES } from './catalog.mjs'
import { icon, storage } from './ui.mjs'
import { cupDay, medal } from './cup.mjs'
import {progressStatsHTML} from './progress.mjs'

const order = ['football','motor','ludo','race','golf','pool','bowling','trivia','duel','duel-online','impostor','bingo','cruci','memory','party','reaction','bachillerato','numbers','karaoke','stroop','words','balance','sequence']
const names = {impostor:'El Impostor',golf:'Minigolf 3D',bingo:'Bingo',cruci:'Cruci Quiz',bachillerato:'Bachillerato',karaoke:'Karaoke'}
const filters = {
  all:['Todos',order],
  party:['Para la fiesta',['football','motor','ludo','race','duel','duel-online','party','impostor','bingo','golf','pool','bowling','bachillerato','karaoke']],
  mind:['Ingenio',['ludo','trivia','cruci','numbers','words','balance','sequence']],
  quick:['Agilidad',['football','motor','race','memory','reaction','stroop']],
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

function cards(list) {
  const liked=favorites()
  if(!list.length)return `<div class="panel empty-state"><h2>Aún no tienes favoritos</h2><p>Toca el corazón en cualquier juego para guardarlo aquí.</p><button class="btn btn-primary" data-filter="all">Explorar todos</button></div>`
  return `<div class="shelf">${list.map(id=>{
    const m=id==='duel'?{name:'Duelo en mesa',minutes:'1–3 min'}:MODES.find(x=>x.id===id)
    const name=names[id]||m.name
    const players=id==='ludo'?'1–4':['duel','duel-online'].includes(id)?'2':id==='pool'?'1–2':id==='cruci'?'1':id==='impostor'?'3–30':'1–30'
    return `<article class="tile">
      <button class="tile-body" data-game="${id}">
        <span class="cover"><img src="arcade/media/${id==='duel-online'?'duel':id==='football'?'football':id}.${id==='football'?'svg':'webp'}" alt="" width="560" height="372" loading="${order.indexOf(id)<4?'eager':'lazy'}">${['football','motor','ludo','duel-online','pool','bowling'].includes(id)?'<span class="duel-tag">NUEVO</span>':''}</span>
        <span class="tile-info">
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
export function homeHTML(all,filter) {
  if(all) return `<div class="welcome-row"><h1>Todos los juegos</h1><button class="chip" data-action="surprise">⚄ Al azar</button></div>
  <div class="tabs filters">${Object.entries(filters).map(([id,[label]])=>`<button class="chip ${filter===id?'active':''}" data-filter="${id}" aria-pressed="${filter===id}">${id==='fav'?icon('heart'):''}${label}</button>`).join('')}</div>
    ${cards(filter==='fav'?favorites():filters[filter][1])}${classic()}`
  const record=storage.get('gq-cup',null)
  const today=record?.day===cupDay()?record:null
  const top=favorites()
  return `<section class="cup-hero">
    <div class="twinkles" aria-hidden="true">${[1,2,3,4,5].map(()=>'<i></i>').join('')}</div>
    <div class="cup-copy">
      <span class="daily">${icon('zap')} Desafío diario</span>
      <h1>Copa <em>Relámpago</em></h1>
      <p>${today?'Tu récord de hoy · '+today.best.toLocaleString('es-CL')+' pts':'6 minijuegos para batir tu récord.'}</p>
      <div class="cup-actions">
        <button class="play-now" data-action="cup">${icon('play')} ${today?'Reintentar':'Jugar ahora'}</button>
        <button class="join-now" data-action="join">${icon('ticket')} Unirme con código</button>
      </div>
    </div>
  </section>
  <div class="shelf-title"><h2>${icon('chart')} Tu progreso</h2><button data-nav="progress">Ver detalle ${icon('arrow')}</button></div>
  ${progressStatsHTML(undefined,true)}
  <div class="shelf-title"><h2>${icon('gamepad')} Juegos destacados</h2><button data-nav="games">Ver todos ${icon('grid')}</button></div>
  ${cards(order.slice(0,4))}
  ${top.length?`<div class="shelf-title"><h2>${icon('heart')} Tus favoritos</h2></div>${cards(top.slice(0,4))}`:''}
  <div class="shelf-title"><h2>${icon('users')} Para jugar en grupo</h2><button data-nav="multi">Crear sala</button></div>
  ${cards(['football','pool','bowling','trivia','duel','duel-online','impostor','bachillerato','karaoke','party','bingo','stroop'])}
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
