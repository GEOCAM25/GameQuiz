import {createMatch,addPlayer,begin,gameAction,tick,snapshot} from './engine.mjs'
import {MODES} from './catalog.mjs'
import {rushView} from './rush-view.mjs'
import {coverPath,favorite,favorites} from './home.mjs'
import {esc,storage,toast} from './ui.mjs'
import {roomRequest} from './room-request.mjs'
import {dare} from './challenge.mjs'
import {Audio} from './audio.mjs'

const playable=['tower','fruit','crown','cross','floor','odd','bomb']
const catalog=[...playable,...MODES.map(m=>m.id).filter(id=>!playable.includes(id))]
export function openFeed(root,{profile,credential,reduced,exit,open,record,edit}){
 let index=Math.max(0,catalog.indexOf(storage.get('feel-current','tower'))),version=0,dispose=()=>{},touch,locked=false
 const ctrl=new AbortController(),opts={signal:ctrl.signal}
 root.innerHTML=`<section class="feel"><div class="feel-page"></div></section>`
 const shell=root.firstChild,page=shell.firstChild
 function change(delta=0){
  dispose()
  const rev=++version
  index=(index+delta+catalog.length)%catalog.length
  const game=catalog[index],meta=MODES.find(m=>m.id===game)
  storage.set('feel-current',game)
  const img=coverPath(game)
  page.style.setProperty('--art','url("'+img+'")')
  page.innerHTML=`<div class="feel-top"><button class="normal">‹ Normal</button><b>Formato Feel</b><button class="feel-up" aria-label="Anterior">↑</button></div>
   <div class="feel-area"><div class="feel-card"><img src="${img}" alt=""><h2>${esc(meta.name)}</h2><p>${esc(meta.desc)}</p><button class="feel-go">${['vote','snake-online'].includes(game)?'Crear sala':'▶ Jugar'}</button></div></div>
   <div class="feel-social"><button class="like" aria-label="Me gusta"><span>♥</span><small>–</small></button><button class="talk" aria-label="Comentarios"><span>◌</span><small>–</small></button><button class="keep" aria-label="Guardar en favoritos"><span>★</span><small>Guardar</small></button><button class="share" aria-label="Compartir"><span>↗</span><small>Compartir</small></button></div>
   <button class="feel-next"><span>Desliza ↑ · Siguiente</span><b>${esc(MODES.find(m=>m.id===catalog[(index+1)%catalog.length]).name)}</b><i>⌃</i></button>
   <dialog class="talk-sheet"><header><b>Comentarios</b><button aria-label="Cerrar">×</button></header><section></section><form><label>Comentario público con tu nombre<input autocomplete="off" required maxlength="180" placeholder="Escribe algo…"></label><button>Enviar</button></form></dialog>`
  if(!reduced&&delta)page.animate([{opacity:.5,transform:'translateY('+delta*20+'%)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
  const q=s=>page.querySelector(s),area=q('.feel-area'),sheet=q('dialog'),keep=q('.keep')
  let social={},pending=false,wait=0,paused=0,view,interval,ended=false,s
  const now=()=>(paused||Date.now())-wait
  const paintKeep=()=>{const saved=favorites().includes(game);keep.setAttribute('aria-pressed',saved);q('.keep small').textContent=saved?'Guardado':'Guardar'}
  paintKeep()
  function render(){
   q('.like small').textContent=social.likes;q('.like').setAttribute('aria-pressed',!!social.liked)
   q('.talk small').textContent=social.total
   if(social.saved&&!favorites().includes(game)){favorite(game);paintKeep()}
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
  keep.onclick=()=>{const saved=favorite(game);paintKeep();if(credential())sync('save',saved);toast(saved?'Guardado en Juegos · Favoritos':'Quitado de Favoritos')}
  q('.share').onclick=()=>dare(game)
  q('.talk').onclick=()=>{paused=Date.now();sheet.showModal();if(!pending)sync()}
  q('dialog header button').onclick=()=>sheet.close()
  sheet.onclose=()=>{if(paused)wait+=Date.now()-paused;paused=0}
  sheet.onclick=e=>{if(e.target.dataset.remove)sync('remove',e.target.dataset.remove)}
  q('form').onsubmit=async e=>{e.preventDefault();const inp=q('input');if(await sync('comment',inp.value))inp.value=''}
  q('.normal').onclick=exit;q('.feel-up').onclick=()=>change(-1);q('.feel-next').onclick=()=>change(1)
  q('.feel-go').onclick=()=>playable.includes(game)?start():open(game)
  function start(){
   if(view)return
   Audio.unlock();Audio.setScene(game)
   const room=createMatch({code:'SOLO',seed:Math.floor(Math.random()*2147483647),settings:{mode:game}})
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
    if(a.type==='replay'){change();page.querySelector('.feel-go').click();return}
    if(ended||rev!==version||paused)return
    gameAction(room,room.players[0],a,now());refresh()
   }
   view=rushView(area,s,{send,onExit:()=>change(),now,reduced})
   interval=setInterval(refresh,45)
  }
  dispose=()=>{clearInterval(interval);view?.destroy();Audio.stop()}
  if(delta&&playable.includes(game))start()
 }
 shell.addEventListener('pointerdown',e=>{
  if(!e.target.closest('dialog,#rush-game,.rush-result')&&e.isPrimary)touch={id:e.pointerId,y:e.clientY,x:e.clientX}
 },opts)
 shell.addEventListener('pointerup',e=>{
  if(touch?.id!==e.pointerId)return
  const y=touch.y-e.clientY,x=touch.x-e.clientX;touch=null
  if(Math.abs(y)>48&&Math.abs(y)>Math.abs(x)*1.3){e.preventDefault();change(Math.sign(y))}
 },opts)
 shell.addEventListener('pointercancel',()=>touch=null,opts)
 shell.addEventListener('wheel',e=>{if(locked||Math.abs(e.deltaY)<35||e.target.closest('dialog,.rush-result'))return;locked=true;change(Math.sign(e.deltaY));setTimeout(()=>locked=false,700)},{...opts,passive:true})
 change()
 return {destroy(){version++;ctrl.abort();dispose()}}
}
