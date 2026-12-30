import {tracks,grid,circuit,drive,position,clockText,clamp,cupGrid,raceOrder,cupStanding,validStages,gpPoints} from './formula.mjs'
import {grandPrixScene} from './gp-world.mjs'
import {miniMap,cockpit} from './gp-scene.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'

export function gpView(root,{exit,record,reduced}){
 const $=s=>root.querySelector(s)
 let track,g,screen,phase,frame,last,draw,map,idx,assist=storage.get('gq-gp-assist',true),difficulty=storage.get('gq-gp-difficulty','normal'),camera=storage.get('gq-gp-camera','cockpit'),guide=storage.get('gq-gp-guide',true),acc=0,best,startIn,lag=0,impact=false
 const held=new Map(),keys=new Set(),events=new AbortController()
 const on=(el,k,f)=>el.addEventListener(k,f,{signal:events.signal})
 let dashUpdate=0,automatic=storage.get('gp-automatic',false),cup=false,stages=[]
 const cupKey=()=>'gp-cup-1-'+difficulty
 function standing(){
   return `<ol class="gp-table">${cupStanding(stages).map((driver,i)=>`<li class="${driver.id===5?'gp-you':''}"><i>${i+1}</i><span data-livery="${driver.id}"></span>${driver.name}<small>+${gpPoints[driver.last]}</small><b>${driver.points} pts</b></li>`).join('')}</ol>`
 }
 function menu(){
   draw?.destroy();draw=null;phase='menu';cup=false;cancelAnimationFrame(frame)
   root.innerHTML=`<section class="gp-menu"><div><button class="gp-out" aria-label="Salir de Fórmula">×</button>
     <img src="arcade/media/formula.webp" alt=""><article><small>MONOPLAZAS · 6 PILOTOS</small><h1>Fórmula <em>GP</em></h1>
     <p>Gira con el volante o las flechas. La tierra te frena. Si chocas, gira hacia la pista y acelera.</p>
     <div class="gp-settings"><label>Nivel<select id="gp-level"><option value="rookie">Principiante</option><option value="normal">Normal</option><option value="pro">Experto</option></select></label>
     <label><input type="checkbox" id="automatic"> Acelerar solo</label>
     <label><input type="checkbox" id="assist"> Estabilizar al girar</label>
     <label><input type="checkbox" id="guide"> Trazada ideal</label></div>
     <div id="gp-series"></div>
     <h3>Carrera rápida</h3>
     <div class="gp-quick"></div></article></div></section>`
   $('.gp-out').onclick=exit
   $('#assist').checked=assist;$('#guide').checked=guide;$('#automatic').checked=automatic
   $('#gp-level').value=difficulty
   function save(){
     assist=$('#assist').checked;guide=$('#guide').checked;automatic=$('#automatic').checked
     storage.set('gq-gp-assist',assist);storage.set('gq-gp-guide',guide);storage.set('gp-automatic',automatic)
   }
   function choices(){
     difficulty=$('#gp-level').value
     storage.set('gq-gp-difficulty',difficulty)
     stages=storage.get(cupKey(),[])
     if(!validStages(stages)||stages.length===tracks.length)stages=[]
     const n=stages.length,place=1+cupStanding(stages).findIndex(d=>d.id===5)
     const badge=storage.get('gp-trophy-'+difficulty,0)
     $('#gp-series').innerHTML=`<button id="cup-go"><span>🏆</span><span>${n?'Continuar copa · '+place+'º':'Copa de circuitos'}<small>${n?'Etapa '+(n+1)+' de 4 · '+tracks[n].name:'4 carreras · '+(badge?'Mejor puesto '+badge+'º':'Progreso automático')}</small></span><b>›</b></button>`
     $('#cup-go').onclick=()=>{save();cup=true;begin(n)}
     $('.gp-quick').innerHTML=tracks.map((t,i)=>{
       const bestTime=storage.get('gq-gp12-race-best-'+i+'-'+difficulty,0)
       return `<button class="gp-choice" data-track="${i}"><canvas width="260" height="240"></canvas><span>${t.name}<small>${bestTime?'Récord '+clockText(bestTime):t.place}</small></span><b>Correr</b></button>`
     }).join('')
     root.querySelectorAll('[data-track]').forEach((el,i)=>{
       const t=circuit(tracks[i]);miniMap(el.querySelector('canvas'),t)(grid(t))
       el.onclick=()=>{save();begin(i)}
     })
   }
   $('#gp-level').onchange=choices;choices()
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
   if(cup){
     $('#retire-gp').textContent='Volver al menú'
     $('.gp-overlay h2').insertAdjacentHTML('afterend',`<p>Etapa ${idx+1} de 4 · ${track.name}</p><p>Si sales, reiniciarás esta carrera. Se conservan las etapas terminadas.</p>`)
   }
   $('#retire-gp').onclick=menu;$('#quit-gp').onclick=exit
 }
 function countdown(){
   const phaseBefore=phase==='pause'||reduced
   phase='grid';last=performance.now();startIn=phaseBefore?3:6;acc=0
   $('.gp-overlay').innerHTML='<div class="gp-count" role="status"></div>'
   frame=requestAnimationFrame(loop)
 }
 function begin(i){
   draw?.destroy();dashUpdate=0;idx=i;track=circuit(tracks[i]);g=cup?cupGrid(track,difficulty,i):grid(track,difficulty);lag=0;impact=false;reset()
   best=storage.get('gq-gp12-best-'+i,0)
   root.innerHTML=`<section class="gp"><canvas class="gp-world" aria-label="Vista desde el monoplaza"></canvas>
    <div class="gp-hud"><div><small>POSICIÓN</small><strong id="gp-place">6/6</strong><span id="gp-laps">Vuelta 1/3</span></div>
     <div class="gp-chrono"><small>TIEMPO DE VUELTA</small><b id="gp-time"></b><span id="gp-best"></span><span id="gp-speed">0 km/h</span></div>
     <canvas width="260" height="240" class="gp-map" aria-label="Mapa del circuito"></canvas>
     <button class="gp-pause" aria-label="Pausar carrera">Ⅱ</button><button id="gp-camera" aria-label="Cambiar cámara">◉</button></div>
    <div class="gp-cockpit">${cockpit}<div class="gp-dash"><span><i></i></span><b>1</b><strong>0</strong><small>km/h</small></div></div>
    <div class="gp-advice" role="status"></div><button type="button" class="gp-boost" data-boost aria-label="Impulso eléctrico (E)"><span>⚡ IMPULSO</span><i><b id="boost-bar"></b></i><small id="boost-percent">100%</small></button>
    <div class="gp-pedals"><button id="gp-stick" aria-label="Volante, desliza para girar"><span></span></button>
    <button data-pedal="brake">Freno</button><button data-pedal="gas" aria-pressed="${automatic}">${automatic?'Auto ✓':'Acelerar'}</button></div>
    <div class="gp-overlay"></div></section>`
   screen=$('.gp');screen.dataset.camera=camera;draw=grandPrixScene($('.gp-world'),track);map=miniMap($('.gp-map'),track)
   $('.gp-pause').onclick=pause;$('#gp-camera').onclick=()=>{camera=camera==='cockpit'?'hood':'cockpit';screen.dataset.camera=camera;storage.set('gq-gp-camera',camera);};
   const gasButton=$('[data-pedal="gas"]')
   if(automatic)gasButton.onclick=()=>{
     automatic=!automatic
     gasButton.textContent=automatic?'Auto ✓':'Auto'
     gasButton.setAttribute('aria-pressed',String(automatic))
   }
   for(const b of root.querySelectorAll('.gp-pedals button,[data-boost]')){
     if(b===gasButton&&automatic)continue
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
   record(score,3,track.name+' · '+pos+'º · '+clockText(g.time),'solo',winner);const old=storage.get('gq-gp12-race-best-'+idx+'-'+difficulty,0);if(!old||g.time<old)storage.set('gq-gp12-race-best-'+idx+'-'+difficulty,g.time)
   const recordText=!old||g.time<old?'¡Nuevo récord!':'Récord '+clockText(old)
   if(cup){
     stages.push(raceOrder(g))
     const end=stages.length===tracks.length
     const place=1+cupStanding(stages).findIndex(d=>d.id===5)
     if(end){
       storage.remove(cupKey())
       const key='gp-trophy-'+difficulty
       storage.set(key,Math.min(place,storage.get(key,7)))
     }else storage.set(cupKey(),stages)
     Audio.sfx((end?place===1:winner)?'win':'finish')
     $('.gp-overlay').innerHTML=`<article class="cup-score"><small>COPA · ETAPA ${idx+1} DE 4</small>
       <h2>${end?(place===1?'🏆 ¡Campeón!':place+'º en la copa'):'Clasificación'}</h2>
       <p>${track.name} · ${pos}º · ${clockText(g.time)}</p>
       ${standing()}<small>Desempate por mejores puestos y luego por la última carrera.</small>
       <button id="cup-next">${end?'Jugar otra copa':'Siguiente · '+tracks[idx+1].name}</button>
       <button id="cup-back">${end?'Volver al menú':'Guardar y salir'}</button></article>`
     $('#cup-back').onclick=menu
     $('#cup-next').onclick=()=>{if(phase!=='done')return;if(end)stages=[];begin(stages.length)}
     return
   }
   Audio.sfx(winner?'win':'finish')
   $('.gp-overlay').innerHTML=`<article><small>${track.name} · ${score} pts</small><h2>${winner?'¡Victoria!':pos+'º lugar'}</h2><b>${clockText(g.time)}</b><p class="gp-record">${recordText}</p>
     ${g.laps.map((v,i)=>`<p>Vuelta ${i+1} · ${clockText(v)} ${v===Math.min(...g.laps)?'★':''}</p>`).join('')}
     <button id="retry-gp">Correr de nuevo</button><button id="retire-gp">Cambiar circuito</button><button data-dare="formula">Compartir juego</button><button id="quit-gp">Salir del juego</button></article>`
   $('#retry-gp').onclick=()=>begin(idx);$('#retire-gp').onclick=menu;$('#quit-gp').onclick=exit
 }
 function loop(t){
   const dt=Math.min(.2,Math.max(0,(t-last)/1000));last=t
   const fingers=Array.from(held.values()),pressed=(a,k,l)=>keys.has(k)||keys.has(l)||fingers.some(x=>x.action===a)
   const input={gas:automatic||pressed('gas','ArrowUp','KeyW'),brake:pressed('brake','ArrowDown','KeyS'),boost:pressed('boost','KeyE','ShiftLeft'),assist,
     steer:fingers.find(x=>x.action==='steer')?.dir??(Number(pressed('right','ArrowRight','KeyD'))-Number(pressed('left','ArrowLeft','KeyA')))}
   if(phase==='grid'){
     startIn-=dt;const n=Math.min(3,Math.ceil(startIn))
     if(startIn>3){
       $('.gp-count').classList.add('grid-intro');$('.gp-count').textContent='En parrilla'
     }else if(n<=0){phase='go';Audio.sfx('go');$('.gp-overlay').innerHTML=''}
     else if($('.gp-count').textContent!==String(n)){$('.gp-count').classList.remove('grid-intro');$('.gp-count').textContent=n;$('.gp-count').dataset.lights=String(n);Audio.sfx('count')}
   }else if(phase==='go'){
     const before=g.laps.length
     acc+=dt
     while(acc>=1/90){drive(track,g,input,1/90);acc-=1/90}
     if(g.laps.length!==before){
       const lap=g.laps.at(-1)
       if(!best||lap<best){best=lap;storage.set('gq-gp12-best-'+idx,best)}
       lag=g.time+1.9;Audio.sfx('correct')
     }
   }else return
   const intro=phase==='grid'?clamp((startIn-3)/3,0,1):0
   screen.classList.toggle('gp-grid',intro>0)
   screen.classList.toggle('gp-dirt',g.off)
   draw(g,reduced,{guide,camera,intro,lights:phase==='grid'&&startIn<=3?Math.ceil(startIn):0})
   screen.style.setProperty('--turn',g.steer*6+'deg')
   if(t<dashUpdate&&!g.finish){frame=requestAnimationFrame(loop);return}
   dashUpdate=t+50
   map(g)
   const speed=Math.round(g.v*3.6),gear=Math.min(8,1+Math.floor(speed/42))
   $('#gp-speed').textContent=speed+' km/h';$('#gp-place').textContent=position(g)+' / 6'
   $('#gp-laps').textContent=(cup?'Copa '+(idx+1)+'/4 · ':'')+'Vuelta '+Math.min(3,g.laps.length+1)+'/3'
   $('#gp-time').textContent=clockText(g.time-g.lapStart)
   $('#gp-best').textContent=best?'Mejor '+clockText(best):track.name
   $('.gp-dash b').textContent=gear;$('.gp-dash strong').textContent=speed
   $('.gp-dash i').style.width=Math.min(100,25+speed%42*1.9)+'%'
   screen.classList.toggle('gp-impact',g.hit>0);screen.classList.toggle('gp-boosting',g.boosting);$('#boost-bar').style.width=g.energy+'%';$('#boost-percent').textContent=Math.floor(g.energy)+'%';if(g.hit>0&&!impact){Audio.sfx('wrong');if(navigator.vibrate)navigator.vibrate(45)}impact=g.hit>0;
   const next=track.at(g.d),turn=track.at(g.d+Math.max(15,g.v*.72))
   const note=phase!=='go'?'':g.wall?(g.wall>0?'Gira a la izquierda ◀':'Gira a la derecha ▶'):g.off?'Tierra · Menos agarre':g.hit?'¡Contacto!':lag>g.time?'Vuelta · '+clockText(g.laps.at(-1)):g.v<1?'Mantén Acelerar':g.v>next.brake+2?'Frena':Math.abs(turn.curve)>.012?(turn.curve>0?'Curva derecha':'Curva izquierda'):''
   if($('.gp-advice').textContent!==note)$('.gp-advice').textContent=note
   if(g.finish)finish();else frame=requestAnimationFrame(loop)
 }
 on(window,'keydown',e=>{
   if(phase==='menu'||phase==='done'||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
   if(e.code==='Escape'){pause();return}
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','KeyE','ShiftLeft'].includes(e.code)){e.preventDefault();keys.add(e.code)}
 })
 on(window,'keyup',e=>keys.delete(e.code));on(window,'blur',()=>{held.clear();keys.clear()})
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 menu()
 return {destroy(){cancelAnimationFrame(frame);draw?.destroy();events.abort()}}
}
