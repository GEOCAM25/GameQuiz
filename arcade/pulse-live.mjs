// Keep provider controls visible. No proxied streams or third-party requests before power-on.
export const tv=[
 ['24 Horas','Chile · Noticias','UCTXNz3gjAypWp3EhlIATEJQ','https://www.24horas.cl/envivo'],
 ['DW Español','Internacional','UCT4Jg8h03dD0iN3Pb5L0PMA','https://www.youtube.com/channel/UCT4Jg8h03dD0iN3Pb5L0PMA/live'],
 ['France 24','En español','UCUdOoVWuWmgo1wByzcsyKDQ','https://www.youtube.com/channel/UCUdOoVWuWmgo1wByzcsyKDQ/live']
]
export const stations=[
 ['Radio Bío-Bío','99.7','radio-bio-bio','https://vivo.biobiochile.cl/player/'],
 ['Cooperativa','93.3','radio-cooperativa','https://www.cooperativa.cl/radioenvivo/'],
 ['ADN','91.7','adn-radio','https://www.adnradio.cl/'],
 ['Tele13 Radio','103.3','radio-t13','https://www.tele13radio.cl/']
]
export function broadcast(root,game){
 const fm=game==='radio',all=fm?stations:tv
 let n=0,on=false
 root.innerHTML=`<div class="broadcast ${fm?'stereo':'tele'}">
 ${fm?'':'<div class="p-canales"><a href="https://www.tvn.cl/en-vivo" target="_blank" rel="noopener noreferrer">TVN ↗</a><a href="https://www.tvn.cl/senal-ntv" target="_blank" rel="noopener noreferrer">NTV ↗</a><a href="https://www.t13.cl/en-vivo" target="_blank" rel="noopener noreferrer">T13 ↗</a></div>'}
 <div class="p-device"><div class="p-display"></div></div>
 <div class="remote">
 <div class="signal"><b></b><small></small></div>
 <div class="channel"><button aria-label="Señal anterior">−</button><button class="power"></button><button aria-label="Señal siguiente">+</button></div>
 <div class="dial">${all.map(([name],i)=>`<button aria-label="${name}">${fm?all[i][1]:'0'+(i+1)}</button>`).join('')}</div>
 <a class="external" target="_blank" rel="noopener noreferrer"></a>
 </div></div>`
 const q=s=>root.querySelector(s),display=q('.p-display'),stage=q('.broadcast')
 function tune(){
  const [name,info,key,site]=all[n]
  q('.signal b').textContent=name;q('.signal small').textContent=fm?info+' FM · Santiago':info
  q('.power').textContent=on?'Apagar':fm?'Escuchar':'Encender'
  q('.external').href=site;q('.external').textContent=on?'¿No carga? Abrir señal oficial':'Abrir sitio oficial'
  root.querySelectorAll('.dial button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
  stage.classList.toggle('is-on',on);display.replaceChildren()
  if(!on){
   const b=document.createElement('button')
   b.innerHTML=`<span>${fm?'FM · ESTÉREO':'CANAL 0'+(n+1)}</span><strong>${fm?info:name}</strong><small>${fm?'RadioOnline.cl':'YouTube'} · Toca para conectar</small>`
   b.onclick=()=>{on=true;tune()};display.append(b);return
  }
  const frame=document.createElement('iframe')
  frame.title=name;frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true
  frame.referrerPolicy='strict-origin-when-cross-origin'
  frame.src=fm?'https://www.radioonline.cl/embed/'+key:'https://www.youtube.com/embed/live_stream?channel='+key+'&playsinline=1'
  display.append(frame)
 }
 const switchTo=i=>{n=(i+all.length)%all.length;tune()}
 q('.channel button').onclick=()=>switchTo(n-1)
 q('.channel button:last-child').onclick=()=>switchTo(n+1)
 q('.power').onclick=()=>{on=!on;tune()}
 root.querySelectorAll('.dial button').forEach((b,i)=>b.onclick=()=>switchTo(i))
 tune()
 return ()=>display.replaceChildren()
}
