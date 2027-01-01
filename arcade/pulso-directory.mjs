import {stream,quick,originals,pulseCreator,pulseTools} from './pulse-list.mjs'
import {channelFor} from './pulse-channels.mjs'
import {MODES} from './catalog.mjs'
import {esc} from './ui.mjs'

const games=Object.fromEntries(MODES.map(m=>[m.id,m]))
export const postTitle=id=>originals[id]?.[0]||games[id]?.name||id
export const postCaption=id=>id==='cross'?'Elige el ritmo y cruza con tres rivales. Esquiva los autos y salta sobre las plataformas del río.':originals[id]?.[1]||games[id]?.desc||''
export const newPosts=['zumba','penales','pizza']
const art={
 'maestro-frio':'frio-tecnico','party-quick':'fiesta-world-fair','impostor-quick':'lupa-world-office','balance-quick':'scale-world-market','duel-online':'duel',
 tv:'sala',road:'motor',neon:'neon-run-world-city',aurora:'world-islands',numbers:'math-mind-world-space',sequence:'patterns-world-garden',trivia:'trivia-arena-world-studio',
 memory:'pairs-flash-world-ocean',snake:'snake',reaction:'orbita-world-aurora',stroop:'chroma-world-lab',words:'words-flash-world-library',
 hoops:'hoop-court-sunset',gems:'garden-gem-world-garden',fireflies:'forest-light-world-stars',cake:'luna-fresa',reef:'reef-captain',
 'eco-sort':'eco-flash-world-park','sliding-puzzle':'slide-flash-lolo-cheer',
 'date-counter':'tool-date-diff.svg',calculator:'tool-calculator.svg',converter:'tool-converter.svg'
}
export function postCover(id){
 if(id==='zumba')return 'arcade/media/franco-baile.webp'
 if(newPosts.includes(id))return channelFor(id).image
 const key=art[id]||(quick.includes(id)?id:'')
 return key?'arcade/media/'+(key.includes('.')?key:key+'.webp'):''
}
const group=id=>{
 if(pulseTools.includes(id))return 'Herramientas'
 if(['tv','radio'].includes(id))return 'TV y radio'
 const type=originals[id]?.[2]
 if(['Ingenio','Didáctico','Memoria'].includes(type))return 'Aprende'
 if(['Simulación','Cocina','Historias','Taller','Jardín','Azar'].includes(type))return 'Creativos'
 return 'Arcade'
}
const aliases={zumba:'profe zumba franco alvarado clase bailar ritmo gimnasia agua platano energia profesor carnaval diario semaforo coreografia espejo',tv:'canales señal televisión dibujos animados',radio:'emisoras fm música',retro:'emulador consola chip 8',penales:'fútbol arqueros gol pelota',pizza:'comida cocinar pizzería horno',cake:'torta pastel comer',cross:'cruzar calle autos',hoops:'baloncesto básquetbol', 'maestro-frio':'aire acondicionado mantención'}
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const index=Object.fromEntries(stream.map(id=>{
 const author=pulseCreator(id)
 return [id,clean([postTitle(id),postCaption(id),'@'+author.handle,author.name,originals[id]?.[2],group(id),aliases[id]].join(' '))]
}))
export function recentPosts(ids,current){
 return [...new Set([current,...(Array.isArray(ids)?ids:[])].filter(id=>stream.includes(id)))].slice(0,10)
}
export function directoryPosts({kind,category='Todo',query='',recent=[],saved=()=>false}){
 const tokens=clean(query).split(/\s+/)
 const candidates=category==='Recientes'?recentPosts(recent):stream
 return candidates.filter(id=>{
  if(kind==='Guardados'&&!saved(id))return false
  if(kind==='Herramientas'&&!pulseTools.includes(id))return false
  if(kind==='Juegos y consola'&&['TV y radio','Herramientas'].includes(group(id)))return false
  if(category==='Nuevos'&&!newPosts.includes(id))return false
  if(!['Todo','Recientes','Nuevos'].includes(category)&&group(id)!==category)return false
  return tokens.every(t=>index[id].includes(t))
 })
}
export function surprisePost(ids,active,random=Math.random){
 const choices=ids.filter(id=>stream.includes(id)&&id!==active&&!['TV y radio','Herramientas'].includes(group(id)))
 return choices[Math.floor(random()*choices.length)]||''
}
function tile(id,current){
 const creator=channelFor(id),cover=postCover(id),type=originals[id]?.[2]||'Arcade'
 return `<button type="button" data-post="${id}" ${current===id?'aria-current="true"':''} style="--tile-a:${creator.colors[0]};--tile-b:${creator.colors[1]}">
  <span class="discover-art">${cover?`<img loading="lazy" src="${cover}" alt="">`:`<i aria-hidden="true">${esc(creator.icon)}</i>`}
   ${newPosts.includes(id)?'<span class="discover-new">Nuevo</span>':''}
   <img class="discover-author" loading="lazy" alt="" src="${creator.image}">
  </span>
  <b>${esc(postTitle(id))}</b><small>${esc(type)}${current===id?' · Aquí':''}</small>
 </button>`
}
export function showDirectory(dir,{kind,active,go,recent,saved,exit,edit}){
 const input=dir.querySelector('input'),section=dir.querySelector('section'),tabs=dir.querySelector('.discover-filters')
 const shuffle=dir.querySelector('.discover-surprise'),actions=dir.querySelector('.discover-menu')
 dir.querySelector('header b').textContent=kind==='Juegos y consola'?'Juegos':kind==='Buscar'?'Explorar':kind
 const categories=['Todo','Nuevos','Recientes','Arcade','Aprende','Creativos']
 if(kind!=='Juegos y consola')categories.push('TV y radio','Herramientas')
 tabs.hidden=['Guardados','Herramientas'].includes(kind)
 tabs.innerHTML=tabs.hidden?'':categories.map(x=>`<button data-category="${x}">${x}</button>`).join('')
 let category='Todo',out=[]
 actions.hidden=kind!=='Menú'
 actions.innerHTML=actions.hidden?'':'<button data-normal>Volver a GameQuiz</button><button data-profile>Mi perfil</button>'+(document.body.dataset.gqUpdate==='ready'?'<button data-app-update>Actualizar GameQuiz</button>':'')
 input.value='';input.placeholder=kind==='Herramientas'?'Buscar herramientas':'Buscar por nombre, tema o @perfil'
 function render(){
  out=directoryPosts({kind,category,query:input.value,recent,saved})
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.category===category))
  shuffle.hidden=!surprisePost(out,active,()=>0)||kind==='Guardados'
  section.innerHTML=out.map(id=>tile(id,active)).join('')||'<p>'+(kind==='Guardados'&&!input.value?'Usa el marcador para guardar tus favoritos.':'No encontramos coincidencias. Prueba otra búsqueda.')+'</p>'
  section.scrollTop=0
 }
 input.oninput=render
 dir.onclick=e=>{
  const target=e.target.closest('button')
  if(!target)return
  const {category:filter,post}=target.dataset
  if(filter){
   category=filter
   target.scrollIntoView({block:'nearest',inline:'nearest'})
   render();return
  }
  dir.close()
  if(post)go(post)
  if(target===shuffle)go(surprisePost(out,active))
  if(target.hasAttribute('data-normal'))exit()
  if(target.hasAttribute('data-profile'))edit()
  if(target.hasAttribute('data-app-update')&&document.body.dataset.gqUpdate==='ready'&&confirm('¿Actualizar ahora? Se cerrará la partida o herramienta abierta.'))location.reload()
 }
 render()
 dir.showModal()
 tabs.scrollLeft=0
 if(kind==='Buscar')input.focus({preventScroll:true})
}
