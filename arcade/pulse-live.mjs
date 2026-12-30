import {episodes,cartoons} from './pulse-toons.mjs'
import {localCartoons,cartoonFrame} from './pulse-cartoons.mjs'
// Use official provider players only; never proxy, download or restream their media.
// Source references: YouTube embedded player parameters and official CNTV Infantil videos.
export const tv=[
 {name:'24 Horas',info:'Chile · Noticias en vivo',key:'UCTXNz3gjAypWp3EhlIATEJQ',site:'https://www.24horas.cl/envivo',kind:'live'},
 {name:'DW Español',info:'Internacional · Noticias en vivo',key:'UCT4Jg8h03dD0iN3Pb5L0PMA',site:'https://www.youtube.com/channel/UCT4Jg8h03dD0iN3Pb5L0PMA/live',kind:'live'},
 {name:'France 24',info:'En español · Noticias en vivo',key:'UCUdOoVWuWmgo1wByzcsyKDQ',site:'https://www.youtube.com/channel/UCUdOoVWuWmgo1wByzcsyKDQ/live',kind:'live'},
 {name:'Dibujos CNTV',info:'Cuentos animados · CNTV Infantil',key:'gOpGOgMCRZk',playlist:['lyIlf9Aq614'],site:'https://www.youtube.com/watch?v=gOpGOgMCRZk',kind:'video'},
 {name:'Ciencia animada',info:'Camaleón y Planeta Darwin · CNTV Infantil',key:'yi8u5_yyjbY',playlist:['XN8OlfVG7Tg'],site:'https://www.youtube.com/watch?v=yi8u5_yyjbY',kind:'video'},
 {name:'Pulso Animado',info:'Dibujos originales · disponibles sin conexión',key:'pulse-cartoon',kind:'local'}
]
export const stations=[
 ['Radio Bío-Bío','99.7','radio-bio-bio','https://vivo.biobiochile.cl/player/'],
 ['Cooperativa','93.3','radio-cooperativa','https://www.cooperativa.cl/radioenvivo/'],
 ['ADN','91.7','adn-radio','https://www.adnradio.cl/'],
 ['Tele13 Radio','103.3','radio-t13','https://www.tele13radio.cl/']
]
export function tvSource(channel,origin){
 if(channel.kind==='local')throw Error('Canal local sin datos de proveedor.');
 const path=channel.kind==='live'?'live_stream':channel.key;
 const params=new URLSearchParams({autoplay:'1',mute:'1',playsinline:'1',enablejsapi:'1',rel:'0',origin});
 if(channel.kind==='live')params.set('channel',channel.key);
 else if(channel.playlist?.length)params.set('playlist',channel.playlist.join(','));
 return 'https://www.youtube.com/embed/'+path+'?'+params.toString()
}
let apiPromise=null;
function youtubeAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(apiPromise)return apiPromise;
 apiPromise=new Promise((resolve,reject)=>{
  const prev=window.onYouTubeIframeAPIReady;
  let timer;
  window.onYouTubeIframeAPIReady=()=>{try{prev?.()}catch{}clearTimeout(timer);resolve(window.YT)};
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;
  script.onerror=()=>{clearTimeout(timer);apiPromise=null;reject(Error('YouTube no está disponible'))};
  timer=setTimeout(()=>{apiPromise=null;reject(Error('YouTube tardó demasiado'))},10000);document.head.append(script);
 });
 return apiPromise;
}
export function broadcast(root,game,{reduced=false}={}){
 const fm=game==='radio',all=fm?stations:tv;
 let n=fm?0:tv.length-1,on=false,player=null,epoch=0,muted=true,disposed=false,playTimer=0,localStop=null,short=0;
 root.innerHTML=`<div class="broadcast ${fm?'stereo':'tele'}">
 ${fm?'':'<div class="p-canales"><a href="https://www.tvn.cl/en-vivo" target="_blank" rel="noopener noreferrer">TVN ↗</a><a href="https://www.tvn.cl/senal-ntv" target="_blank" rel="noopener noreferrer">NTV ↗</a><a href="https://www.t13.cl/en-vivo" target="_blank" rel="noopener noreferrer">T13 ↗</a></div>'}
 <div class="p-device"><div class="p-display"></div></div>
 <div class="remote">
 <div class="signal"><b></b><small></small></div>
 <div class="channel"><button aria-label="Señal anterior">−</button><button class="power"></button><button aria-label="Señal siguiente">+</button></div>
 <div class="dial ${fm?'':'tv-dial'}">${all.map((item,i)=>`<button aria-label="${fm?item[0]:item.name}" title="${fm?item[0]:item.name}">${fm?item[1]:String(i+1).padStart(2,'0')}${!fm?'<small>'+['24 H','DW','F24','CNTV','Ciencia','Pulso'][i]+'</small>':''}</button>`).join('')}</div>
 ${fm?'':'<div class="tv-audio-actions"><button class="tv-sound" type="button" disabled>🔇 Sonido TV</button><button class="tv-retry" type="button" hidden>▶ Reproducir</button></div><p class="tv-status" role="status" aria-live="polite"></p>'}
 <a class="external" target="_blank" rel="noopener noreferrer"></a>
 </div></div>`;
 const q=s=>root.querySelector(s),display=q('.p-display'),stage=q('.broadcast');
 function notice(text){if(!fm&&q('.tv-status'))q('.tv-status').textContent=text}
 function soundLabel(){const b=q('.tv-sound');if(!b)return;b.disabled=!on||(!player&&all[n].kind!=='local');b.textContent=on&&all[n].kind==='local'?'Siguiente corto ›':muted?'🔇 Activar sonido':'🔊 Silenciar TV';b.setAttribute('aria-pressed',String(!muted))}
 function destroyPlayer(){clearTimeout(playTimer);if(localStop){localStop();localStop=null}if(player){try{player.destroy()}catch{}player=null}display.replaceChildren()}
 function playShort(){
  localStop?.()
  const first=short<episodes.length
  localStop=first?cartoons(display,{reduced,episode:short}):localCartoons(display,{reduced,episode:short-episodes.length})
  const title=first?episodes[short]:cartoonFrame((short-episodes.length)*18).name
  notice((short+1)+'/6 · '+title+' · Sin audio')
  clearTimeout(playTimer)
  playTimer=setTimeout(nextShort,18000)
 }
 function nextShort(){if(!disposed&&on&&all[n].kind==='local'){short=(short+1)%6;playShort()}}
 function watchPlayback(rev,manual=false){
  clearTimeout(playTimer)
  playTimer=setTimeout(()=>{
   if(disposed||rev!==epoch||!on)return
   if(player?.getPlayerState?.()===1){
    q('.tv-retry').hidden=true
    notice(muted?'Reproduciendo · sonido desactivado':'Reproduciendo')
    return
   }
   q('.tv-retry').hidden=manual||!player
   notice(manual||!player?'Abre la señal oficial o cambia al canal 06 para ver dibujos.':'Si la señal no inicia, pulsa Reproducir o abre el canal oficial.')
  },manual?6500:4500)
 }
 function tune(){
  const v=all[n],name=fm?v[0]:v.name,info=fm?v[1]:v.info,key=fm?v[2]:v.key,site=fm?v[3]:v.site,rev=++epoch;
  destroyPlayer();muted=true;q('.signal b').textContent=name;q('.signal small').textContent=fm?info+' FM · Santiago':info;
  q('.power').textContent=on?'Apagar':fm?'Escuchar':'Encender';
  q('.external').hidden=!site;if(site)q('.external').href=site;q('.external').textContent=on?'Abrir señal oficial':'Abrir sitio oficial';
  root.querySelectorAll('.dial button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
  stage.classList.toggle('is-on',on);stage.classList.toggle('local-station',!fm&&v.kind==='local');if(!fm)q('.tv-retry').hidden=true;soundLabel();notice(on?'Conectando…':'');
  if(!on){
   const b=document.createElement('button');
   b.innerHTML=`<span>${fm?'FM · ESTÉREO':'CANAL '+String(n+1).padStart(2,'0')}</span><strong>${fm?info:name}</strong><small>${fm?'RadioOnline.cl':v.kind==='local'?'6 cortos originales':'TV de fuentes oficiales'} · Toca para encender</small>`;
   b.onclick=()=>{on=true;tune()};display.append(b);return;
  }
  if(!fm&&v.kind==='local'){playShort();return}
  const frame=document.createElement('iframe');
  frame.title=name;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.src=fm?'https://www.radioonline.cl/embed/'+key:tvSource(v,location.origin);display.append(frame);
  if(fm)return;
  // Start muted so iOS and mobile browsers can honor autoplay. The real
  // player remains visible and can always be operated directly if blocked.
  youtubeAPI().then(YT=>{
   if(disposed||rev!==epoch||!on||!display.contains(frame))return;
   watchPlayback(rev);player=new YT.Player(frame,{events:{
    onReady:e=>{if(disposed||rev!==epoch)return;player=e.target;try{player.mute();player.playVideo();soundLabel()}catch{}notice('Sintonizando · activa el sonido si lo deseas.');watchPlayback(rev)},
    onStateChange:e=>{if(rev!==epoch||disposed)return;if(e.data===1){clearTimeout(playTimer);q('.tv-retry').hidden=true;notice(muted?'Reproduciendo · sonido desactivado':'Reproduciendo')}else if(e.data===0)notice(v.kind==='video'?'Programa terminado · cambia de canal o vuelve a reproducir.':'Señal terminada')},
    onAutoplayBlocked:()=>{if(rev===epoch&&!disposed){clearTimeout(playTimer);q('.tv-retry').hidden=false;notice('El navegador requiere un toque para reproducir.')}},
    onError:()=>{if(rev===epoch&&!disposed){clearTimeout(playTimer);q('.tv-retry').hidden=true;notice('La señal no permite reproducirse aquí. Abre el canal oficial.')}}
   }});
  }).catch(()=>{if(rev===epoch&&!disposed)notice('Si no inicia automáticamente, pulsa ▶ en el reproductor.')});
 }
 const switchTo=i=>{n=(i+all.length)%all.length;if(!fm)on=true;tune()};
 q('.channel button').onclick=()=>switchTo(n-1);q('.channel button:last-child').onclick=()=>switchTo(n+1);
 q('.power').onclick=()=>{on=!on;tune()};root.querySelectorAll('.dial button').forEach((b,i)=>b.onclick=()=>switchTo(i));
 if(!fm)q('.tv-retry').onclick=()=>{if(player){try{q('.tv-retry').hidden=true;notice('Reintentando reproducción…');watchPlayback(epoch,true);player.playVideo()}catch{notice('Abre el canal oficial o usa el reproductor.')}}};
 if(!fm)q('.tv-sound').onclick=()=>{if(all[n].kind==='local')return nextShort();if(!player)return;try{muted=!muted;if(muted)player.mute();else{player.unMute();player.playVideo()}soundLabel();notice(muted?'Sonido desactivado':'Sonido activado')}catch{notice('Usa los controles de sonido del reproductor.')}};
 tune();
 return ()=>{disposed=true;on=false;epoch++;destroyPlayer()}
}
