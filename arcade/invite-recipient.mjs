import {decodeInvitation,inviteDate,inviteDetails,invitePhrase,drawInvitation,templateFor,pngBlob,downloadInvite,copyInvite,downloadCalendar} from './invite-card.mjs';
import {esc} from './ui.mjs';
const root=document.querySelector('#invitation-root');
const creator='index.html?herramienta=invitacion';
function loadInvitation(){
try{const data=decodeInvitation(location.hash);document.title='¡Tienes una invitación! · GameQuiz';renderReveal(data);revealConfetti(40);}
catch(err){root.innerHTML=`<section class="recipient-panel"><span class="recipient-icon">💌</span><h1>Invitación incompleta</h1><p>${esc(err.message)} Pide a quien te invitó que vuelva a compartir el enlace completo.</p><a href="${creator}" class="recipient-cta">Crear mi invitación</a></section>`;}

}
window.addEventListener('hashchange',loadInvitation);
loadInvitation();

function revealConfetti(amount=80){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const layer=document.createElement('div');layer.className='inv-confetti';layer.setAttribute('aria-hidden','true');
 const colors=['#f7ce48','#fd63a0','#8862ff','#33cdbe','#ff784e','#81c9ff'];
 for(let i=0;i<amount;i++){const p=document.createElement('i');p.style.cssText=`--x:${(Math.random()*100).toFixed(1)}%;--dx:${(Math.random()*90-45).toFixed(1)}vw;--turn:${(Math.random()*800-400).toFixed(0)}deg;--delay:${(Math.random()*.65).toFixed(2)}s;--duration:${(2+Math.random()*1.8).toFixed(2)}s;--conf:${colors[i%colors.length]};--size:${6+Math.random()*7}px`;layer.append(p)}
 document.body.append(layer);setTimeout(()=>layer.remove(),4600);
}
function renderReveal(d){
 const t=templateFor(d.template);document.body.style.setProperty('--inv-accent',t.accent);document.body.style.setProperty('--inv-bg',t.bg);document.body.style.setProperty('--inv-end',t.end);document.body.style.setProperty('--inv-ink',t.ink);
 root.innerHTML=`<section class="recipient-panel reveal-panel"><div class="recipient-brand">GAMEQUIZ · CELEBRACIONES</div><div class="recipient-kicker">Una sorpresa para ti</div><h1>¡Tienes una invitación!</h1><p class="recipient-lead">Alguien quiere celebrar contigo. Abre la sorpresa para descubrir todos los detalles.</p><div id="inv-experience"></div><button class="recipient-skip" id="inv-skip">Ver invitación sin jugar</button></section>`;
 const exp=document.querySelector('#inv-experience');let revealed=false;
 const finish=()=>{if(revealed||!root.contains(exp))return;revealed=true;showInvitation(d);revealConfetti()};
 document.querySelector('#inv-skip').onclick=finish;
 if(d.reveal==='direct')finish();
 else if(d.reveal==='gift')gift(exp,finish);
 else if(d.reveal==='scratch')scratch(exp,finish);
 else if(d.reveal==='balloons')balloons(exp,finish);
 else if(d.reveal==='memory')memory(exp,finish);
 else envelope(exp,finish);
}
function gift(root,finish){
 root.innerHTML='<div class="inv-gift-stage"><button class="inv-gift-box" type="button" aria-label="Abrir regalo sorpresa"><span class="inv-gift-glow"></span><span class="inv-gift-base"></span><span class="inv-gift-lid"><i></i></span><span class="inv-gift-star">★</span></button></div><button class="recipient-cta" id="open-gift">Abrir regalo</button>';
 const box=root.querySelector('.inv-gift-box'),btn=root.querySelector('#open-gift');
 const open=()=>{if(box.disabled)return;box.disabled=btn.disabled=true;box.classList.add('opening');setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?0:900)};
 box.onclick=btn.onclick=open;
}
function envelope(root,finish){
 root.innerHTML=`<div class="envelope-scene"><button type="button" class="inv-envelope" id="open-envelope" aria-label="Abrir carta de invitación"><div class="envelope-paper"><span>¡Sorpresa!</span><b>Para ti</b></div><div class="envelope-back"></div><div class="envelope-flap"></div><span class="envelope-seal">♥</span></button></div><button class="recipient-cta" id="open-letter">Abrir mi carta</button>`;
 const open=()=>{const env=root.querySelector('.inv-envelope');if(env.classList.contains('opening'))return;env.classList.add('opening');root.querySelector('#open-letter').disabled=true;setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?0:850)};
 root.querySelector('#open-envelope').onclick=open;root.querySelector('#open-letter').onclick=open;
}
function scratch(root,finish){
 root.innerHTML=`<div class="scratch-frame"><div class="scratch-under"><span>🎁</span><b>¡Encontraste tu sorpresa!</b></div><canvas id="scratch-canvas" width="600" height="330" aria-label="Raspa la superficie con el dedo o el mouse"></canvas></div><p class="reveal-instruction">Desliza el dedo o mouse sobre el recuadro.</p><div class="reveal-bar"><div id="scratch-meter"></div></div><p id="scratch-count" role="status">0% descubierto</p>`;
 const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),meter=root.querySelector('#scratch-meter'),count=root.querySelector('#scratch-count');
 const grad=ctx.createLinearGradient(0,0,600,330);grad.addColorStop(0,'#d5d8ea');grad.addColorStop(.5,'#acb0c6');grad.addColorStop(1,'#e5e5f3');ctx.fillStyle=grad;ctx.fillRect(0,0,600,330);
 ctx.fillStyle='#ffffff32';for(let i=-300;i<600;i+=35){ctx.save();ctx.translate(i,0);ctx.rotate(-.42);ctx.fillRect(0,0,19,650);ctx.restore()}
 ctx.fillStyle='#51526e';ctx.textAlign='center';ctx.font='bold 40px Arial';ctx.fillText('RASPA AQUÍ',300,175);ctx.font='22px Arial';ctx.fillText('Descubre tu invitación',300,215);
 let down=false,last=null,done=false;const cells=new Set(),cols=30,rows=17;
 const erase=(x,y)=>{
  ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(x,y,47,0,Math.PI*2);ctx.fill();
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)if(Math.hypot((i+.5)*600/cols-x,(j+.5)*330/rows-y)<47)cells.add(j*cols+i);
 };
 const stroke=e=>{const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*600/r.width,y=(e.clientY-r.top)*330/r.height;
  if(last){const dx=x-last.x,dy=y-last.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/18));for(let i=1;i<=n;i++)erase(last.x+dx*i/n,last.y+dy*i/n)}else erase(x,y);
  last={x,y};const pct=Math.round(cells.size/(cols*rows)*100);meter.style.width=Math.min(100,pct*2.5)+'%';count.textContent=pct+'% descubierto';
  if(pct>=40&&!done){done=true;canvas.classList.add('scratch-done');setTimeout(finish,500);}
 };
 canvas.onpointerdown=e=>{if(done)return;down=true;last=null;canvas.setPointerCapture(e.pointerId);stroke(e)};
 canvas.onpointermove=e=>{if(down&&!done)stroke(e)};canvas.onpointerup=canvas.onpointercancel=()=>{down=false;last=null};
}
function balloons(root,finish){
 root.innerHTML=`<div class="balloon-game" role="group" aria-label="Explota seis globos">${Array.from({length:6},(_,i)=>`<button class="pop-balloon" style="--ball:${['#f44586','#6b64ec','#e7aa21','#25b99d','#fa8557','#54b6f1'][i]}" type="button" aria-label="Globo ${i+1}"><span>✦</span></button>`).join('')}</div><p class="reveal-instruction" id="pop-count" role="status">Explota los 6 globos para descubrir tu regalo (0/6).</p>`;
 let n=0;root.querySelectorAll('.pop-balloon').forEach(b=>b.onclick=()=>{if(b.disabled)return;b.disabled=true;b.classList.add('popped');b.textContent='✦';n++;root.querySelector('#pop-count').textContent=n+'/6 globos explotados';if(n===6)setTimeout(finish,350)});
}
function memory(root,finish){
 const symbols=['🎂','🎁','🎈','🎂','🎁','🎈'];for(let i=symbols.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[symbols[i],symbols[j]]=[symbols[j],symbols[i]]}
 root.innerHTML=`<div class="inv-memory" role="group" aria-label="Encuentra las tres parejas">${symbols.map((x,i)=>`<button type="button" class="inv-memory-card" aria-label="Tarjeta ${i+1}, oculta"><span>?</span></button>`).join('')}</div><p class="reveal-instruction" id="memory-count" role="status">Une las 3 parejas. Sin límite de tiempo.</p>`;
 let first=null,lock=false,matches=0;const buttons=[...root.querySelectorAll('button')];
 buttons.forEach((b,i)=>b.onclick=()=>{if(lock||b.disabled||first===i)return;b.classList.add('flipped');b.textContent=symbols[i];b.setAttribute('aria-label','Tarjeta '+(i+1)+': '+symbols[i]);
  if(first==null){first=i;return}const j=first;first=null;
  if(symbols[i]===symbols[j]){b.disabled=buttons[j].disabled=true;b.classList.add('matched');buttons[j].classList.add('matched');matches++;root.querySelector('#memory-count').textContent=matches+'/3 parejas encontradas';if(matches===3)setTimeout(finish,350);}
  else{lock=true;setTimeout(()=>{for(const k of [i,j]){buttons[k].classList.remove('flipped');buttons[k].textContent='?';buttons[k].setAttribute('aria-label','Tarjeta '+(k+1)+', oculta')}lock=false},750)}
 });
}
function showInvitation(d){
 root.innerHTML=`<section class="recipient-panel recipient-open"><div class="recipient-brand">GAMEQUIZ · CELEBRACIONES</div><p class="recipient-kicker">¡Sorpresa revelada!</p><h1>¡Te esperamos!</h1><p class="recipient-lead">Estás invitado <strong>${esc(invitePhrase(d))}</strong>.</p>
 <canvas id="recipient-card" role="img" aria-label="Tarjeta de invitación de ${esc(d.name)}"></canvas>
 <section class="recipient-details"><h2>Detalles del evento</h2><div><span>📅</span><p><b>Fecha</b><br>${esc(inviteDate(d))}</p></div><div><span>🕒</span><p><b>Hora</b><br>${esc(d.time)} h</p></div><div><span>📍</span><p><b>Dirección</b><br>${esc(d.address)}</p></div>${d.message?`<div><span>💌</span><p><b>Mensaje</b><br>${esc(d.message)}</p></div>`:''}</section>
 <div class="recipient-actions"><button class="recipient-cta" id="received-save" disabled>Descargar invitación (PNG)</button><button class="recipient-secondary" id="received-copy">Copiar detalles</button><button class="recipient-secondary" id="received-calendar">Añadir al calendario</button><button class="recipient-secondary" id="received-address">Copiar dirección</button><a class="recipient-secondary" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(d.address)}" target="_blank" rel="noopener noreferrer">Ver ubicación</a><button class="recipient-secondary" id="received-image-copy" disabled>Copiar imagen</button><button class="recipient-secondary" id="received-share" disabled>Compartir imagen</button></div>
 <p id="received-status" class="recipient-status" role="status"></p>
 <a class="recipient-create" href="${creator}">Crea tu propia invitación gratis</a><div class="recipient-copy-fallback" hidden><label>Selecciona y copia<textarea readonly id="received-copytext"></textarea></label></div></section>`;
 window.scrollTo({top:0,behavior:'instant'});
 const canvas=root.querySelector('canvas'),save=root.querySelector('#received-save'),share=root.querySelector('#received-share'),imageCopy=root.querySelector('#received-image-copy'),status=root.querySelector('#received-status');drawInvitation(canvas,d,1200);
 let blob=null;pngBlob(canvas).then(b=>{blob=b;save.disabled=share.disabled=imageCopy.disabled=false}).catch(e=>status.textContent=e.message);
 save.onclick=()=>{if(blob)downloadInvite(blob)};
 imageCopy.onclick=async()=>{if(!blob)return;try{if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('clipboard');await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);status.textContent='✓ Imagen copiada';}catch{downloadInvite(blob);status.textContent='Tu navegador no permite copiar imágenes. Descargamos el PNG.'}};
 async function copy(text){if(await copyInvite(text)){status.textContent='✓ Copiado';return;}root.querySelector('.recipient-copy-fallback').hidden=false;const t=root.querySelector('#received-copytext');t.value=text;t.focus();t.select();status.textContent='Selecciona y copia el texto.'}
 root.querySelector('#received-calendar').onclick=()=>downloadCalendar(d);
 root.querySelector('#received-copy').onclick=()=>copy(inviteDetails(d));root.querySelector('#received-address').onclick=()=>copy(d.address);
 share.onclick=async()=>{if(!blob)return;try{const file=new File([blob],'GameQuiz-invitacion.png',{type:'image/png'});if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({title:'Invitación · GameQuiz',files:[file]});return}}catch(err){if(err.name==='AbortError')return}downloadInvite(blob);status.textContent='Imagen descargada para compartir.'};
}
