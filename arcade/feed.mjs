import {channelFor} from './pulse-channels.mjs'
import {createMatch,addPlayer,begin,gameAction,tick,snapshot} from './engine.mjs'
import {MODES} from './catalog.mjs'
import {rushView} from './rush-view.mjs'
import {coverPath,favorite,favorites} from './home.mjs'
import {esc,storage,toast} from './ui.mjs'
import {roomRequest} from './room-request.mjs'
import {dare} from './challenge.mjs'
import {Audio} from './audio.mjs'

import {originals,quick,stream,pulseId,resolvePulse,pulseTools,pulseCreator} from './pulse-list.mjs'
import {playPulse} from './pulse-games.mjs'
const glyph={
 home:'M3 10 12 2l9 8v11h-6v-7H9v7H3Z',
 search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
 menu:'M3 6h18M3 12h13M3 18h9',
 heart:'M12 21C8 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-6 10-10 13Z',
 chat:'M21 11.5a9 9 0 0 1-12.6 8.2L3 21l1.4-5.1A9 9 0 1 1 21 11.5Z',
 save:'M5 3h14v18l-7-5-7 5Z',share:'M22 2 2 10l8 3 4 9 8-20ZM10 13 22 2',
 tv:'M4 6h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM8 2l4 4 4-4',
 tools:'M5 3h14v18H5zM8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h2m4 0h2',
 radio:'M3 8h18v13H3zM3 8l16-6M7 12h4m6 2a2 2 0 1 1 0 .01M7 16h2',
 games:'M8 4h8c4 0 5 6 6 13q0 5-4 2l-3-3H9l-3 3q-4 3-4-2C3 10 4 4 8 4Zm0 4v5m-2.5-2.5h5m5-1h.1m2 2h.1',
 next:'M5 8l7 7 7-7',back:'M5 16l7-7 7 7',close:'M5 5l14 14M5 19 19 5',
 sound:'M2 9h5l5-5v16l-5-5H2zm14-1q4 4 0 8m3-11q7 7 0 14',
 silent:'M2 9h5l5-5v16l-5-5H2zm14 0 6 6m0-6-6 6',
 wave:'M2 10v4m5-9v14M12 2v20m5-15v10m5-8v6'
}
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph[k]}"/></svg>`
const catalog=[...stream]
const title=id=>originals[id]?.[0]||MODES.find(m=>m.id===id)?.name||id
const caption=id=>originals[id]?.[1]||MODES.find(m=>m.id===id)?.desc||''
const button=(key,label,icon,more='')=>`<button class="${key}" aria-label="${label}" title="${label}">${ico(icon)}${more}</button>`
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function openFeed(root,{profile,credential,reduced,exit,open,record,edit}){
 const requested=pulseId(location.hash)||storage.get('pulso-current','meadow'),first=resolvePulse(requested)||'meadow';if(pulseId(location.hash)&&!resolvePulse(requested))toast('Este juego completo está en GameQuiz; Pulso solo tiene partidas rápidas.')
 let index=Math.max(0,catalog.indexOf(first)),version=0,dispose=()=>{},touch,locked=false
 const ctrl=new AbortController(),opts={signal:ctrl.signal}
 root.innerHTML=`<section class="pulso" aria-label="Pulso"><div class="p-wrap">
 <div class="p-top">${button('p-menu','Menú','menu')}<button class="p-logo" aria-label="Inicio de Pulso">${ico('wave')}Pulso</button>${button('p-find','Buscar en Pulso','search')}</div>
 <div class="p-page"></div>
 <div class="p-nav">${button('p-home','Volver a GameQuiz','home')}${button('p-pad','Juegos y consola','games')}${button('p-tv','Televisión','tv')}${button('p-fm','Radio','radio')}${button('p-utility-nav','Herramientas rápidas','tools')}${button('p-book','Guardados','save')}</div>
 <aside>${button('p-up','Anterior','back')}${button('p-down','Siguiente','next')}</aside></div></section>`
 const shell=root.firstChild,page=shell.querySelector('.p-page'),el=x=>shell.querySelector(x)
 const go=id=>{const n=catalog.indexOf(resolvePulse(id));if(n>=0)change(n-index)}
 el('.p-home').onclick=exit;el('.p-logo').onclick=()=>go('meadow')
 el('.p-up').onclick=()=>change(-1);el('.p-down').onclick=()=>change(1)
 el('.p-tv').onclick=()=>go('tv');el('.p-fm').onclick=()=>go('radio')
 const local=()=>storage.get('pulso-saved',[]),saved=id=>Object.hasOwn(originals,id)?local().includes(id)||favorites().includes(id):favorites().includes(id)
 function toggle(id){
  if(!Object.hasOwn(originals,id))return favorite(id)
  const ids=new Set(local()),ok=!saved(id)
  if(ok)ids.add(id);else{ids.delete(id);if(favorites().includes(id))favorite(id)}
  storage.set('pulso-saved',[...ids]);return ok
 }
 function change(delta=0){
  dispose();touch=null
  const rev=++version
  index=(index+delta+catalog.length)%catalog.length
  const game=catalog[index],custom=Object.hasOwn(originals,game),creator=channelFor(game)
  storage.set('pulso-current',game)
  history.replaceState(null,'',location.pathname+location.search+'#pulso/'+game)
  for(const b of shell.querySelectorAll('.p-nav button'))b.removeAttribute('aria-current')
  el(game==='tv'?'.p-tv':game==='radio'?'.p-fm':pulseTools.includes(game)?'.p-utility-nav':'.p-pad').setAttribute('aria-current','true')
  page.dataset.post=game
  page.innerHTML=`<div class="p-stage"></div>
  <div class="p-tools">${button('like','Me gusta','heart','<small>–</small>') }${button('talk','Comentarios','chat','<small>–</small>') }${button('share','Compartir','share')}${button('keep','Guardar','save')}${button('p-sound','Sonido',Audio.effects?'sound':'silent')}</div>
  <div class="p-by"><div class="p-creator-logo" style="--p-author-a:${creator.colors[0]};--p-author-b:${creator.colors[1]}" aria-label="Logo editorial de ${esc(creator.name)}"><img alt="" src="${creator.image}"></div><div><b>${esc(title(game))}</b><small class="p-creator-name" title="Perfil editorial ficticio de Pulso">@${esc(creator.handle)}</small><p>${esc(caption(game))}</p></div>${button('p-skip','Siguiente publicación','next')}</div>
  <dialog class="p-sheet talk-sheet"><header><b>Comentarios</b>${button('p-x','Cerrar','close')}</header><section></section><form><input aria-label="Comentario público con tu nombre" autocomplete="off" required maxlength="180" placeholder="Comenta con tu nombre…"><button>Enviar</button></form></dialog>
  <dialog class="p-sheet directory"><header><b></b>${button('p-x','Cerrar','close')}</header><input type="search" placeholder="Buscar juegos, radio, TV, herramientas…" aria-label="Buscar"><section></section></dialog>`
  if(!reduced&&delta)page.animate([{opacity:.5,transform:'translateY('+Math.sign(delta)*22+'%)'},{opacity:1,transform:'none'}],{duration:235,easing:'ease-out'})
  const q=s=>page.querySelector(s),area=q('.p-stage'),sheet=q('.talk-sheet'),keep=q('.keep'),dir=q('.directory')
  let social={},pending=false,wait=0,paused=0,view,interval,ended=false,s,match=null
  const now=()=>(paused||Date.now())-wait
  function freeze(){
   if(document.hidden||page.querySelector('dialog[open]')||document.querySelector('body>dialog[open]')){
    paused||=Date.now()
   }else if(paused){wait+=Date.now()-paused;paused=0}
  }
  function list(kind){
   const input=dir.querySelector('input'),section=dir.querySelector('section')
   dir.querySelector('b').textContent=kind
   input.value=''
   function show(){
    const out=catalog.filter(id=>(kind!=='Guardados'||saved(id))&&(kind!=='Herramientas'||pulseTools.includes(id))&&(kind!=='Juegos y consola'||(!pulseTools.includes(id)&&!['tv','radio'].includes(id)))&&clean(title(id)+' '+caption(id)+' @'+pulseCreator(id).handle+' '+pulseCreator(id).name+' '+(id==='tv'?'tv canales':id==='retro'?'emulador retro consola':'')).includes(clean(input.value.trim())))
    section.innerHTML=(kind==='Menú'?'<button data-normal>Volver al formato normal</button><button data-profile>Mi perfil</button>':'')+
     (out.map(id=>`<button data-post="${id}">${originals[id]?'<span class="p-directory-logo" style="--p-author-a:'+pulseCreator(id).colors[0]+';--p-author-b:'+pulseCreator(id).colors[1]+'"><img src="'+channelFor(id).image+'" alt=""></span>':`<img loading="lazy" src="${coverPath(id)}" alt="">`}<span>${esc(title(id))}<small>${originals[id]?.[2]||(quick.includes(id)?'Partida rápida':'GameQuiz')}</small></span></button>`).join('')||'<p>'+(kind==='Guardados'&&!input.value?'Usa el marcador para guardar tus favoritos.':'Sin resultados.')+'</p>')
   }
   input.oninput=show;show();dir.showModal();freeze();if(kind==='Buscar')input.focus()
  }
  for(const [sel,label] of [['.p-menu','Menú'],['.p-find','Buscar'],['.p-pad','Juegos y consola'],['.p-utility-nav','Herramientas'],['.p-book','Guardados']])el(sel).onclick=()=>list(label)
  q('.p-skip').onclick=()=>change(1)
  dir.onclick=e=>{
   const b=e.target.closest('button');if(!b)return
   dir.close()
   if(b.dataset.post)go(b.dataset.post)
   if(b.hasAttribute('data-normal'))exit()
   if(b.hasAttribute('data-profile'))edit()
  }
  for(const d of [dir,sheet]){d.onclose=freeze;d.querySelector('.p-x').onclick=()=>d.close()}
  document.addEventListener('visibilitychange',freeze)
  q('.p-sound').hidden=['tv','radio'].includes(game)
  q('.p-sound').onclick=()=>{const v=!Audio.effects;Audio.setEffects(v);Audio.setMusic(v);q('.p-sound').innerHTML=ico(v?'sound':'silent');toast(v?'Sonido del juego activado':'Juego silenciado')}
  const paintKeep=()=>{keep.setAttribute('aria-pressed',saved(game));keep.title=saved(game)?'Quitar de guardados':'Guardar'}
  paintKeep()

  function render(){
   q('.like small').textContent=social.likes;q('.like').setAttribute('aria-pressed',!!social.liked)
   q('.talk small').textContent=social.total
   if(social.saved&&!saved(game)){toggle(game);paintKeep()}
   q('dialog section').innerHTML=social.comments?.length?social.comments.map(m=>`<article><b>${esc(m.name)}</b>${m.mine?`<button data-remove="${esc(m.stamp)}">Eliminar</button>`:''}<p>${esc(m.body)}</p></article>`).join(''):'<p>Sé el primero en comentar.</p>'
  }
  async function sync(op='read',value){
   if(op!=='read'&&!credential()){sheet.close();edit();return false}
   if(pending&&op!=='read')return false
   if(op!=='read')pending=true
   const request=++requestId
   try{
    const data=await roomRequest('profile/feed',{op,game,value},credential())
    if(version!==rev||request!==requestId)return false
    social=data;render();return true
   }catch(e){if(version===rev){if(op==='read')q('dialog section').textContent='No se pudieron cargar los comentarios.';else toast(e.message)}return false}
   finally{pending=false}
  }
  let requestId=0
  sync()
  q('.like').onclick=()=>sync('like',!social.liked)
  keep.onclick=()=>{const saved=toggle(game);paintKeep();if(credential())sync('save',saved);toast(saved?'Guardado en Pulso · Guardados':'Quitado de Favoritos')}
  q('.share').onclick=async()=>{if(['fruit','tower','odd','cross'].includes(game)&&ended&&match)return dare(game,match,s.rush.ranking.find(p=>p.id===s.me)?.score??0)
   const url=location.origin+location.pathname+'#pulso/'+game
   try{if(navigator.share)await navigator.share({title:title(game),url});else{await navigator.clipboard.writeText(url);toast('Enlace copiado')}}catch(e){if(e.name!=='AbortError')prompt('Copia este enlace',url)}
  }
  q('.talk').onclick=()=>{sheet.showModal();freeze();if(!pending)sync()}
  q('dialog header button').onclick=()=>sheet.close()

  sheet.onclick=e=>{if(e.target.dataset.remove)sync('remove',e.target.dataset.remove)}
  sheet.querySelector('form').onsubmit=async e=>{e.preventDefault();const inp=sheet.querySelector('input');if(await sync('comment',inp.value))inp.value=''}
  function start(){
   if(view)return
   Audio.unlock();Audio.setScene(game)
   const room=createMatch({code:'SOLO',seed:Math.floor(Math.random()*2147483647),settings:{mode:game}});match=room
   addPlayer(room,{id:'local',...profile()},now());begin(room,now())
   s=snapshot(room,'local',now())
   function refresh(){
    if(rev!==version||ended||paused)return
    tick(room,now())
    if(s.rush.seq===room.rush.seq&&room.phase!=='results')return
    s=snapshot(room,'local',now());view.update(s)
    if(room.phase==='results'){ended=true;clearInterval(interval);record(s)}
   }
   function send(a){
    if(a.type==='replay'){change();return}
    if(ended||rev!==version||paused)return
    gameAction(room,room.players[0],a,now());refresh()
   }
   view=rushView(area,s,{send,onExit:()=>change(1),now,reduced,...(['fruit','tower','odd','cross'].includes(game)?{onShare:points=>dare(game,room,points)}:{})})
   interval=setInterval(refresh,45)
  }
  dispose=()=>{document.removeEventListener('visibilitychange',freeze);clearInterval(interval);view?.destroy();Audio.stop()}
  if(custom)view=playPulse(area,game,{now,reduced,paused:()=>!!paused,go})
  else if(quick.includes(game))start()
  else{area.innerHTML='<div class="p-story"><p>Este contenido no está disponible en modo rápido.</p><button class="pulse-btn">Siguiente juego</button></div>';area.querySelector('button').onclick=()=>change(1)}
 }
 shell.addEventListener('pointerdown',e=>{
  if(!e.target.closest('dialog,.rush-result,.remote,[data-gesture],.stick13,.arush-render,.cross-stage,.cross-controls,.rs-board,.p-scroll,.p-overlay button,.pulse-art,.p-snake-board')&&e.isPrimary)touch={id:e.pointerId,y:e.clientY,x:e.clientX}
 },opts)
 shell.addEventListener('pointerup',e=>{
  if(touch?.id!==e.pointerId)return
  const y=touch.y-e.clientY,x=touch.x-e.clientX;touch=null
  if(Math.abs(y)>46&&Math.abs(y)>Math.abs(x)*1.2){e.preventDefault();change(Math.sign(y))}
 },opts)
 shell.addEventListener('pointercancel',()=>touch=null,opts)
 shell.addEventListener('wheel',e=>{if(locked||Math.abs(e.deltaY)<35||e.target.closest('dialog,.rush-result,.p-scroll,.cross-controls,.cross-stage,.stick13'))return;locked=true;change(Math.sign(e.deltaY));setTimeout(()=>locked=false,640)},{...opts,passive:true})
 document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.matches?.('input,select,textarea,[contenteditable]'))return
  if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();change(e.key==='PageDown'?1:-1)}
 },opts)
 window.addEventListener('hashchange',()=>{if(pulseId(location.hash))go(pulseId(location.hash))},opts)
 change()
 return {destroy(){version++;ctrl.abort();dispose()}}
}
