import {tracks,grid,circuit,drive,position,clockText,clamp} from './formula.mjs'
import {grandPrixScene,miniMap,cockpit} from './gp-scene.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'

export function gpView(root,{exit,record,reduced}){
 const $=s=>root.querySelector(s)
 let track,g,screen,phase,frame,last,draw,map,idx,assist=storage.get('gq-gp-assist',true),difficulty=storage.get('gq-gp-difficulty','normal'),camera=storage.get('gq-gp-camera','cockpit'),guide=storage.get('gq-gp-guide',true),acc=0,best,startIn,lag=0,impact=false
 const held=new Map(),keys=new Set(),events=new AbortController()
 const on=(el,k,f)=>el.addEventListener(k,f,{signal:events.signal})
 function menu(){
   phase='menu';cancelAnimationFrame(frame)
   root.innerHTML=`<section class="gp-menu"><div><button class="gp-out" aria-label="Salir de Fórmula">×</button>
    <img src="arcade/media/formula.webp" alt=""><article><small>MONOPLAZAS · 6 PILOTOS</small><h1>Fórmula <em>GP</em></h1>
    <p>Acelera, frena antes de las curvas y gana en tres vueltas. Pilota con los dos pulgares o las flechas. Usa el impulso eléctrico en las rectas y recarga frenando.</p>
    <label><input type="checkbox" id="assist" ${assist?'checked':''}> Dirección asistida</label><div class="gp-settings"><label><input type="checkbox" id="guide" ${guide?'checked':''}> Trazada ideal</label><label>Nivel<select id="gp-level"><option value="rookie" ${difficulty==='rookie'?'selected':''}>Principiante</option><option value="normal" ${difficulty==='normal'?'selected':''}>Normal</option><option value="pro" ${difficulty==='pro'?'selected':''}>Experto</option></select></label></div>
    ${tracks.map((t,i)=>`<button class="gp-choice" data-track="${i}"><canvas width="260" height="240"></canvas><span>${t.name}<small>${t.place}</small></span><b>Correr</b></button>`).join('')}</article></div></section>`
   $('.gp-out').onclick=exit
   root.querySelectorAll('[data-track]').forEach((el,i)=>{
     const t=circuit(tracks[i]);miniMap(el.querySelector('canvas'),t)(grid(t))
     el.onclick=()=>{assist=$('#assist').checked;guide=$('#guide').checked;difficulty=$('#gp-level').value;storage.set('gq-gp-assist',assist);storage.set('gq-gp-guide',guide);storage.set('gq-gp-difficulty',difficulty);begin(i)}
   })
 }
 function reset(){
   held.clear();keys.clear()
   if($('#gp-stick'))$('#gp-stick').style.setProperty('--stick','0px')
 }
 function pause(){
   if(!['grid','go'].includes(phase))return
   phase='pause';reset();cancelAnimationFrame(frame)
   $('.gp-overlay').innerHTML='<article><h2>En pausa</h2><button id="resume-gp">Continuar</button><button id="retire-gp">Cambiar circuito</button><button id="quit-gp">Salir del juego</button></article>'
   $('#resume-gp').onclick=()=>{countdown()}
   $('#retire-gp').onclick=menu;$('#quit-gp').onclick=exit
 }
 function countdown(){
   phase='grid';last=performance.now();startIn=3;acc=0
   $('.gp-overlay').innerHTML='<div class="gp-count" role="status"></div>'
   frame=requestAnimationFrame(loop)
 }
 function begin(i){
   idx=i;track=circuit(tracks[i]);g=grid(track,difficulty);lag=0;impact=false;reset()
   best=storage.get('gq-gp-best-'+i,0)
   root.innerHTML=`<section class="gp"><canvas class="gp-world" aria-label="Vista desde el monoplaza"></canvas>
    <div class="gp-hud"><div><small>POSICIÓN</small><strong id="gp-place">6/6</strong><span id="gp-laps">Vuelta 1/3</span></div>
     <div class="gp-chrono"><small>TIEMPO DE VUELTA</small><b id="gp-time"></b><span id="gp-best"></span><span id="gp-speed">0 km/h</span></div>
     <canvas width="260" height="240" class="gp-map" aria-label="Mapa del circuito"></canvas>
     <button class="gp-pause" aria-label="Pausar carrera">Ⅱ</button><button id="gp-camera" aria-label="Cambiar cámara">◉</button></div>
    <div class="gp-cockpit">${cockpit}<div class="gp-dash"><span><i></i></span><b>1</b><strong>0</strong><small>km/h</small></div></div>
    <div class="gp-advice" role="status"></div><button type="button" class="gp-boost" data-boost aria-label="Impulso eléctrico (E)"><span>⚡ IMPULSO</span><i><b id="boost-bar"></b></i><small id="boost-percent">100%</small></button>
    <div class="gp-pedals"><button id="gp-stick" aria-label="Volante, desliza para girar"><span></span></button>
    <button data-pedal="brake">Freno</button><button data-pedal="gas">Acelerar</button></div>
    <div class="gp-overlay"></div></section>`
   screen=$('.gp');screen.dataset.camera=camera;draw=grandPrixScene($('.gp-world'),track);map=miniMap($('.gp-map'),track)
   $('.gp-pause').onclick=pause;$('#gp-camera').onclick=()=>{camera=camera==='cockpit'?'hood':'cockpit';screen.dataset.camera=camera;storage.set('gq-gp-camera',camera);};
   for(const b of root.querySelectorAll('.gp-pedals button,[data-boost]')){
     const action=b.hasAttribute('data-boost')?'boost':b.dataset.pedal||'steer'
     function press(e){
       const r=b.getBoundingClientRect()
       const dir=action==='steer'?clamp((e.clientX-r.left-r.width/2)/(r.width*.36),-1,1):0
       held.set(e.pointerId,{action,dir})
       if(action==='steer')b.style.setProperty('--stick',dir*r.width*.31+'px')
     }
     b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e)}
     b.onpointermove=e=>{if(held.has(e.pointerId))press(e)}
     b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{held.delete(e.pointerId);b.style.setProperty('--stick','0px')}
   }
   countdown()
 }
 function finish(){
   phase='done';reset()
   const pos=position(g),winner=pos===1,score=(7-pos)*250+Math.max(0,Math.round(800-g.time*4))
   record(score,3,track.name+' · '+pos+'º · '+clockText(g.time),'solo',winner);const old=storage.get('gq-gp-race-best-'+idx+'-'+difficulty,0);if(!old||g.time<old)storage.set('gq-gp-race-best-'+idx+'-'+difficulty,g.time)
   Audio.sfx(winner?'win':'finish')
   $('.gp-overlay').innerHTML=`<article><small>${track.name} · ${score} pts</small><h2>${winner?'¡Victoria!':pos+'º lugar'}</h2><b>${clockText(g.time)}</b>
     ${g.laps.map((v,i)=>`<p>Vuelta ${i+1} · ${clockText(v)} ${v===Math.min(...g.laps)?'★':''}</p>`).join('')}
     <button id="retry-gp">Correr de nuevo</button><button id="retire-gp">Cambiar circuito</button><button data-dare="formula">Compartir juego</button><button id="quit-gp">Salir del juego</button></article>`
   $('#retry-gp').onclick=()=>begin(idx);$('#retire-gp').onclick=menu;$('#quit-gp').onclick=exit
 }
 function loop(t){
   const dt=Math.min(.12,Math.max(0,(t-last)/1000));last=t
   const fingers=Array.from(held.values()),pressed=(a,k,l)=>keys.has(k)||keys.has(l)||fingers.some(x=>x.action===a)
   const input={gas:pressed('gas','ArrowUp','KeyW'),brake:pressed('brake','ArrowDown','KeyS'),boost:pressed('boost','KeyE','ShiftLeft'),assist,
     steer:fingers.find(x=>x.action==='steer')?.dir??(Number(pressed('right','ArrowRight','KeyD'))-Number(pressed('left','ArrowLeft','KeyA')))}
   if(phase==='grid'){
     startIn-=dt;const n=Math.ceil(startIn)
     if(n<=0){phase='go';Audio.sfx('go');$('.gp-overlay').innerHTML=''}
     else if($('.gp-count').textContent!==String(n)){$('.gp-count').textContent=n;Audio.sfx('count')}
   }else if(phase==='go'){
     const before=g.laps.length
     acc+=dt
     while(acc>=1/90){drive(track,g,input,1/90);acc-=1/90}
     if(g.laps.length!==before){
       const lap=g.laps.at(-1)
       if(!best||lap<best){best=lap;storage.set('gq-gp-best-'+idx,best)}
       lag=g.time+1.9;Audio.sfx('correct')
     }
   }else return
   draw(g,reduced,{guide,camera});map(g)
   const speed=Math.round(g.v*3.6),gear=Math.min(8,1+Math.floor(speed/42))
   $('#gp-speed').textContent=speed+' km/h';$('#gp-place').textContent=position(g)+' / 6'
   $('#gp-laps').textContent='Vuelta '+Math.min(3,g.laps.length+1)+'/3'
   $('#gp-time').textContent=clockText(g.time-g.lapStart)
   $('#gp-best').textContent=best?'Mejor '+clockText(best):track.name
   $('.gp-dash b').textContent=gear;$('.gp-dash strong').textContent=speed
   $('.gp-dash i').style.width=Math.min(100,25+speed%42*1.9)+'%'
   screen.style.setProperty('--turn',g.steer*6+'deg')
   screen.classList.toggle('gp-impact',g.hit>0);screen.classList.toggle('gp-boosting',g.boosting);$('#boost-bar').style.width=g.energy+'%';$('#boost-percent').textContent=Math.floor(g.energy)+'%';if(g.hit>0&&!impact){Audio.sfx('wrong');if(navigator.vibrate)navigator.vibrate(45)}impact=g.hit>0;
   const next=track.at(g.d),turn=track.at(g.d+Math.max(15,g.v*.72))
   const note=phase!=='go'?'':g.off?'¡Vuelve al asfalto!':g.hit?'¡Contacto!':lag>g.time?'Vuelta · '+clockText(g.laps.at(-1)):g.v<1?'Mantén Acelerar':g.v>next.brake+2?'Frena':Math.abs(turn.curve)>.012?(turn.curve>0?'Curva derecha':'Curva izquierda'):''
   if($('.gp-advice').textContent!==note)$('.gp-advice').textContent=note
   if(g.finish)finish();else frame=requestAnimationFrame(loop)
 }
 on(window,'keydown',e=>{
   if(phase==='menu'||phase==='done'||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
   if(e.code==='Escape'){pause();return}
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','KeyE','ShiftLeft'].includes(e.code)){e.preventDefault();keys.add(e.code)}
 })
 on(window,'keyup',e=>keys.delete(e.code));on(window,'blur',pause)
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 menu()
 return {destroy(){cancelAnimationFrame(frame);events.abort()}}
}
