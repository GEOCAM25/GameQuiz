import {tracks,grid,circuit,clamp,cupStanding,validStages,gpPoints,gpDrivers} from './formula.mjs'
import {createGP,driveGP as drive,gpPosition as position,gpOrder as raceOrder,gpClockText as clockText,gpTelemetry,gpParticipated,gpLiveGap,gpFinishResults,gpResultScore,GP_RACE_MODES,gpMode,gpDifficulty,GP_STEP} from './formula-modern.mjs'
import {grandPrixScene} from './gp-world.mjs'
import {miniMap,cockpit} from './gp-scene.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'

export function gpView(root,{exit,record,reduced}){
 const $=s=>root.querySelector(s)
 let track,g,screen,phase,frame,last,draw,map,idx,assist=storage.get('gq-gp-assist',true),difficulty=gpDifficulty(storage.get('gq-gp-difficulty','normal')),camera=['cockpit','hood','wide'].includes(storage.get('gq-gp-camera','cockpit'))?storage.get('gq-gp-camera','cockpit'):'cockpit',guide=storage.get('gq-gp-guide',true),acc=0,best,legacyBest,startIn,lag=0,impact=false
 const held=new Map(),keys=new Set(),events=new AbortController()
 const on=(el,k,f)=>el.addEventListener(k,f,{signal:events.signal})
 let dashUpdate=0,automatic=storage.get('gp-automatic',false),cup=false,stages=[],mode=gpMode(storage.get('gp-race-mode-v2','standard')),eventSeq=-1,lastSector=null,raceRecorded=false
 const raceKey=(i,m=mode,isCup=false)=>'gq-gp13-race-best-'+i+'-'+difficulty+'-'+(isCup?'cup':m);
 const lapKey=(i,m=mode,isCup=false)=>'gq-gp13-lap-best-'+i+'-'+difficulty+'-'+(isCup?'cup':m);
 const legacyLap=(i)=>storage.get('gq-gp12-best-'+i,0);
 const raceTable=()=>'<details class="gp-finish-times"><summary>Clasificación y tiempos</summary><ol>'+gpFinishResults(g).map(r=>'<li class="'+(r.id===5?'gp-you':'')+'"><i>'+r.position+'</i><b>'+gpDrivers[r.id]+'</b><span>'+ (r.time==null?'Sin finalizar':clockText(r.time)) +'</span><small>'+ (r.delta==null?'—':r.position===1?'Líder':'+'+r.delta.toFixed(3)+' s') +'</small></li>').join('')+'</ol></details>';
 const overlayFocus=()=>{const overlay=$('.gp-overlay'),card=overlay?.querySelector('article');if(card){card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',card.querySelector('h2')?.textContent||'Fórmula GP');card.tabIndex=-1;card.focus({preventScroll:true})}}
 const blockControls=blocked=>{for(const b of root.querySelectorAll('.gp-hud button,.gp-pedals button,[data-boost]'))b.disabled=blocked}
 const cupKey=()=>'gp-cup-1-'+difficulty
 function standing(){
   return `<ol class="gp-table">${cupStanding(stages).map((driver,i)=>`<li class="${driver.id===5?'gp-you':''}"><i>${i+1}</i><span data-livery="${driver.id}"></span>${driver.name}<small>+${gpPoints[driver.last]}</small><b>${driver.points} pts</b></li>`).join('')}</ol>`
 }
 function menu(){
   Audio.gpEngine(null);draw?.destroy();draw=null;phase='menu';cup=false;cancelAnimationFrame(frame)
   root.innerHTML=`<section class="gp-menu"><div><button class="gp-out" aria-label="Salir de Fórmula">×</button>
     <img src="arcade/media/formula.webp" alt=""><article><small>MONOPLAZAS · 6 PILOTOS</small><h1>Fórmula <em>GP</em></h1>
     <p>Gira con el volante o las flechas. Elige una vuelta rápida, un gran premio, resistencia o cronómetro. Aprende con la ayuda de trazada y freno.</p>
     <div class="gp-settings"><label>Nivel<select id="gp-level"><option value="rookie">Principiante</option><option value="normal">Normal</option><option value="pro">Experto</option></select></label>
     <label>Modalidad rápida<select id="gp-mode">${Object.entries(GP_RACE_MODES).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select></label><label><input type="checkbox" id="automatic"> Acelerar solo</label>
     <label><input type="checkbox" id="assist"> Ayuda de trazada y freno</label>
     <label><input type="checkbox" id="guide"> Trazada ideal</label></div>
     <div id="gp-series"></div>
     <h3>Carrera rápida</h3>
     <div class="gp-quick"></div></article></div></section>`
   $('.gp-out').onclick=exit
   $('#assist').checked=assist;$('#guide').checked=guide;$('#automatic').checked=automatic
   $('#gp-level').value=difficulty;$('#gp-mode').value=mode
   function save(){
     assist=$('#assist').checked;guide=$('#guide').checked;automatic=$('#automatic').checked
     storage.set('gq-gp-assist',assist);storage.set('gq-gp-guide',guide);storage.set('gp-automatic',automatic);mode=gpMode($('#gp-mode').value);storage.set('gp-race-mode-v2',mode)
   }
   function choices(){
     difficulty=gpDifficulty($('#gp-level').value);mode=gpMode($('#gp-mode').value);storage.set('gp-race-mode-v2',mode)
     storage.set('gq-gp-difficulty',difficulty)
     stages=storage.get(cupKey(),[])
     if(!validStages(stages)||stages.length===tracks.length)stages=[]
     const n=stages.length,place=1+cupStanding(stages).findIndex(d=>d.id===5)
     const badge=storage.get('gp-trophy-'+difficulty,0)
     $('#gp-series').innerHTML=`<button id="cup-go"><span>🏆</span><span>${n?'Continuar copa · '+place+'º':'Copa de circuitos'}<small>${n?'Etapa '+(n+1)+' de 4 · '+tracks[n].name:'4 carreras · '+(badge?'Mejor puesto '+badge+'º':'Progreso automático')}</small></span><b>›</b></button>`
     $('#cup-go').onclick=()=>{save();cup=true;begin(n)}
     $('.gp-quick').innerHTML=tracks.map((t,i)=>{
       const bestTime=storage.get(raceKey(i),0),oldTime=mode==='standard'?storage.get('gq-gp12-race-best-'+i+'-'+difficulty,0):0
       return `<button class="gp-choice" data-track="${i}"><canvas width="260" height="240"></canvas><span>${t.name}<small>${bestTime?'Récord '+clockText(bestTime):oldTime?'Récord anterior '+clockText(oldTime):t.place.replace('3 vueltas',GP_RACE_MODES[mode].laps+' '+(GP_RACE_MODES[mode].laps===1?'vuelta':'vueltas'))}</small></span><b>Correr</b></button>`
     }).join('')
     root.querySelectorAll('[data-track]').forEach((el,i)=>{
       const t=circuit(tracks[i]);miniMap(el.querySelector('canvas'),t)(grid(t))
       el.onclick=()=>{save();begin(i)}
     })
   }
   $('#gp-level').onchange=choices;$('#gp-mode').onchange=choices;choices()
 }
 function reset(){
   held.clear();keys.clear()
   if($('#gp-stick'))$('#gp-stick').style.setProperty('--stick','0px')
 }
 function pause(){
   if(!['grid','go'].includes(phase))return
   phase='pause';screen.classList.add('gp-modal-open');Audio.gpEngine(null);reset();cancelAnimationFrame(frame);blockControls(true)
   $('.gp-overlay').innerHTML='<article><h2>En pausa</h2><button id="resume-gp">Continuar</button><button id="retire-gp">Cambiar circuito</button><button id="quit-gp">Salir del juego</button></article>'
   $('#resume-gp').onclick=()=>{countdown()}
   if(cup){
     $('#retire-gp').textContent='Volver al menú'
     $('.gp-overlay h2').insertAdjacentHTML('afterend',`<p>Etapa ${idx+1} de 4 · ${track.name}</p><p>Si sales, reiniciarás esta carrera. Se conservan las etapas terminadas.</p>`)
   }
   $('#retire-gp').onclick=menu;$('#quit-gp').onclick=exit;overlayFocus()
 }
 function countdown(){
   const phaseBefore=phase==='pause'||reduced
   phase='grid';screen.classList.remove('gp-modal-open');blockControls(false);last=performance.now();startIn=phaseBefore?3:6;acc=0
   $('.gp-overlay').innerHTML='<div class="gp-count" role="status"></div>'
   frame=requestAnimationFrame(loop)
 }
 function begin(i){
   Audio.gpEngine(null);draw?.destroy();dashUpdate=0;idx=i;track=circuit(tracks[i]);g=createGP(track,{difficulty,mode:cup?'standard':mode,cupStage:cup?i:null,seed:Math.floor(Math.random()*2147483647)});lag=0;impact=false;eventSeq=-1;lastSector=null;raceRecorded=false;reset()
   best=storage.get(lapKey(i,g.mode,cup),0);legacyBest=legacyLap(i)
   root.innerHTML=`<section class="gp"><canvas class="gp-world" aria-label="Vista desde el monoplaza"></canvas>
    <div class="gp-hud"><div><small>POSICIÓN</small><strong id="gp-place">${g.rivals.length?'6/6':'CRONO'}</strong><span id="gp-laps">Vuelta 1/${g.lapsTarget}</span><span id="gp-gap"></span></div>
     <div class="gp-chrono"><small id="gp-time-label">TIEMPO DE VUELTA</small><b id="gp-time"></b><span id="gp-best"></span><span id="gp-speed">0 km/h</span><span id="gp-sector">S1 · 0.000</span><span id="gp-total">Total 0:00.000</span><span id="gp-split" hidden></span></div>
     <canvas width="260" height="240" class="gp-map" aria-label="Mapa del circuito"></canvas>
     <button class="gp-pause" aria-label="Pausar carrera">Ⅱ</button><button id="gp-camera" aria-label="Cambiar cámara"><span>CAM</span><small></small></button><button id="gp-auto-toggle" type="button" aria-pressed="${automatic}">${automatic?'AUTO ✓':'AUTO'}</button></div>
    <div class="gp-cockpit">${cockpit}<div class="gp-dash"><span><i></i></span><b>1</b><strong>0</strong><small>km/h</small></div></div>
    <div class="gp-key-legend">PC · WASD / flechas · E impulso · C cámara · P pausa</div><div class="gp-advice" role="status"></div><button type="button" class="gp-boost" data-boost aria-label="Impulso eléctrico (E)"><span>⚡ IMPULSO</span><i><b id="boost-bar"></b></i><small id="boost-percent">100%</small></button>
    <div class="gp-pedals"><button id="gp-stick" aria-label="Volante, desliza para girar"><span></span></button>
    <button data-pedal="brake">Freno</button><button data-pedal="gas">Acelerar</button></div>
    <div class="gp-overlay"></div></section>`
   screen=$('.gp');screen.dataset.camera=camera;draw=grandPrixScene($('.gp-world'),track);map=miniMap($('.gp-map'),track)
   const cameraButton=$('#gp-camera');function cameraUI(){const name=({cockpit:'Cabina',hood:'Exterior',wide:'Amplia'})[camera];cameraButton.title='Cámara: '+name;cameraButton.setAttribute('aria-description','Vista '+name);cameraButton.querySelector('small').textContent=({cockpit:'1/3',hood:'2/3',wide:'3/3'})[camera]}
   cameraUI();$('.gp-pause').onclick=pause;cameraButton.onclick=()=>{camera=({cockpit:'hood',hood:'wide',wide:'cockpit'})[camera]||'cockpit';screen.dataset.camera=camera;cameraUI();storage.set('gq-gp-camera',camera);};
   $('#gp-auto-toggle').onclick=()=>{automatic=!automatic;storage.set('gp-automatic',automatic);$('#gp-auto-toggle').textContent=automatic?'AUTO ✓':'AUTO';$('#gp-auto-toggle').setAttribute('aria-pressed',String(automatic))};
   for(const b of root.querySelectorAll('.gp-pedals button,[data-boost]')){
     const action=b.hasAttribute('data-boost')?'boost':b.dataset.pedal||'steer'
     function press(e){
       const r=b.getBoundingClientRect()
       const dir=action==='steer'?clamp((e.clientX-r.left-r.width/2)/(r.width*.36),-1,1):0
       held.set(e.pointerId,{action,dir})
       if(action==='steer')b.style.setProperty('--stick',dir*r.width*.31+'px')
     }
     b.onpointerdown=e=>{if(!['grid','go'].includes(phase)||b.disabled)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}press(e)}
     b.onpointermove=e=>{if(held.has(e.pointerId))press(e)}
     b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{held.delete(e.pointerId);b.style.setProperty('--stick','0px')}
   }
   countdown()
 }
 function finish(){
   phase='done';screen.classList.add('gp-modal-open');Audio.gpEngine(null);reset();blockControls(true)
   const pos=position(g),timeTrial=g.mode==='time',winner=timeTrial?null:pos===1,metrics=gpTelemetry(g),score=gpResultScore(g.mode,g.lapsTarget,metrics.timeMs,pos),key=raceKey(idx,g.mode,cup),old=storage.get(key,0);
   if(!raceRecorded&&metrics.participated){raceRecorded=true;record(score,g.lapsTarget,track.name+' · '+(cup?'Copa':GP_RACE_MODES[g.mode].name)+' · '+(timeTrial?'Contrarreloj':pos+'º')+' · '+clockText(g.time),'solo',winner,metrics);if(!old||g.time<old)storage.set(key,g.time);const previous=storage.get(lapKey(idx,g.mode,cup),0);if(!previous||g.bestLap<previous)storage.set(lapKey(idx,g.mode,cup),g.bestLap)}
   const recordText=!metrics.participated?'Sin conducción registrada · no suma XP':!old||g.time<old?'¡Nuevo récord!':'Récord '+clockText(old)
   if(cup&&!metrics.participated){$('.gp-overlay').innerHTML='<article><h2>Sin conducción registrada</h2><p>Esta etapa no se guarda. Conduce para completar la copa.</p><button id="retry-gp">Volver a correr</button><button id="retire-gp">Menú</button></article>';$('#retry-gp').onclick=()=>begin(idx);$('#retire-gp').onclick=menu;overlayFocus();return}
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
       ${standing()}${raceTable()}<small>Desempate por mejores puestos y luego por la última carrera.</small>
       <button id="cup-next">${end?'Jugar otra copa':'Siguiente · '+tracks[idx+1].name}</button>
       <button id="cup-back">${end?'Volver al menú':'Guardar y salir'}</button></article>`
     $('#cup-back').onclick=menu
     $('#cup-next').onclick=()=>{if(phase!=='done')return;if(end)stages=[];begin(stages.length)}
     overlayFocus();return
   }
   Audio.sfx(metrics.participated&&winner?'win':'finish')
   $('.gp-overlay').innerHTML=`<article><small>${track.name} · ${GP_RACE_MODES[g.mode].name} · ${metrics.participated?score:0} pts</small><h2>${!metrics.participated?'Carrera sin conducción':timeTrial?'¡Tiempo registrado!':winner?'¡Victoria!':pos+'º lugar'}</h2><b>${clockText(g.time)}</b><p class="gp-record">${recordText}</p><div class="gp-result-stats"><span>🏁 ${metrics.cleanLaps}/${g.lapsTarget} limpias</span><span>⚡ ${(metrics.boostMs/1000).toFixed(1)} s impulso</span><span>💥 ${metrics.collisions} contactos</span><span>⚙ ${metrics.peakKmh} km/h</span></div><small class="gp-sector-caption">Mejores sectores de la carrera</small><div class="gp-sector-result">${metrics.sectors.map((ms,i)=>`<span>S${i+1} · ${clockText(ms/1000)}</span>`).join('')}</div>
     ${!timeTrial?raceTable():''}
     ${g.laps.map((v,i)=>`<p>Vuelta ${i+1} · ${clockText(v)} ${v===Math.min(...g.laps)?'★':''}</p>`).join('')}
     <button id="retry-gp">Correr de nuevo</button><button id="retire-gp">Cambiar circuito</button><button data-dare="formula">Compartir juego</button><button id="quit-gp">Salir del juego</button></article>`
   $('#retry-gp').onclick=()=>begin(idx);$('#retire-gp').onclick=menu;$('#quit-gp').onclick=exit;overlayFocus()
 }
 function loop(t){
   const dt=Math.min(.2,Math.max(0,(t-last)/1000));last=t
   const fingers=Array.from(held.values()),pressed=(a,k,l)=>keys.has(k)||keys.has(l)||fingers.some(x=>x.action===a)
   const gasPressed=pressed('gas','ArrowUp','KeyW'),braking=pressed('brake','ArrowDown','KeyS'),boostPressed=pressed('boost','KeyE','ShiftLeft'),steer=fingers.find(x=>x.action==='steer')?.dir??(Number(pressed('right','ArrowRight','KeyD'))-Number(pressed('left','ArrowLeft','KeyA')));
   const input={gas:automatic||gasPressed,brake:braking,boost:boostPressed,assist,manual:gasPressed||braking||boostPressed||Math.abs(steer)>.04,steer}
   if(phase==='grid'){
     startIn-=dt;const n=Math.min(3,Math.ceil(startIn))
     if(startIn>3){
       $('.gp-count').classList.add('grid-intro');$('.gp-count').textContent='En parrilla'
     }else if(n<=0){phase='go';Audio.sfx('go');$('.gp-overlay').innerHTML=''}
     else if($('.gp-count').textContent!==String(n)){$('.gp-count').classList.remove('grid-intro');$('.gp-count').textContent=n;$('.gp-count').dataset.lights=String(n);Audio.sfx('count')}
   }else if(phase==='go'){
     const before=g.laps.length
     acc+=dt
     while(acc>=GP_STEP&&!g.finish){drive(track,g,input,GP_STEP);acc-=GP_STEP}
     if(g.laps.length!==before){
       const lap=g.laps.at(-1)
       if(gpParticipated(g)&&(!best||lap<best))best=lap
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
   const speed=Math.round(g.v*3.6),gear=Math.min(8,1+Math.floor(speed/42));if(!g.finish&&['grid','go'].includes(phase))Audio.gpEngine({speed,gear,gas:input.gas,braking:input.brake,boosting:g.boosting,off:g.off})
   $('#gp-speed').textContent=speed+' km/h';$('#gp-place').textContent=g.rivals.length?position(g)+' / 6':'CRONO'
   const gap=gpLiveGap(g);$('#gp-gap').textContent=gap.seconds==null?(g.rivals.length?'—':'Sin rivales'):gap.kind==='finishLead'?'Ventaja '+gap.seconds.toFixed(3)+' s':gap.kind==='finishBehind'?'+'+gap.seconds.toFixed(3)+' s meta':(gap.kind==='lead'?'−':'+')+gap.seconds.toFixed(1)+' s aprox.';$('#gp-laps').textContent=(cup?'Copa '+(idx+1)+'/4 · ':'')+'Vuelta '+Math.min(g.lapsTarget,g.laps.length+1)+'/'+g.lapsTarget
   $('#gp-time').textContent=clockText(g.finish?g.time:g.time-g.lapStart);if(g.finish)$('#gp-time-label').textContent='TIEMPO TOTAL'
   $('#gp-best').textContent=best?'Mejor '+clockText(best):legacyBest?'Anterior '+clockText(legacyBest):track.name;$('#gp-sector').textContent=g.finish?'S3 · '+clockText(g.sectorHistory.at(-1)?.seconds||0):'S'+(g.sectorIndex%3+1)+' · '+clockText(Math.max(0,g.time-g.sectorStart));
   $('.gp-dash b').textContent=gear;$('.gp-dash strong').textContent=speed
   $('.gp-dash i').style.width=Math.min(100,25+speed%42*1.9)+'%'
   screen.classList.toggle('gp-impact',g.hit>0);screen.classList.toggle('gp-boosting',g.boosting);$('#boost-bar').style.width=g.energy+'%';$('#boost-percent').textContent=Math.floor(g.energy)+'%';if(g.hit>0&&!impact){Audio.sfx(g.wall?'gp-wall':'gp-contact')}impact=g.hit>0;for(const e of g.events){if(e.seq<=eventSeq)continue;eventSeq=e.seq;if(e.kind==='pass')Audio.sfx('gp-pass');if(e.kind==='sector'){lastSector={...e,until:g.time+2.7};Audio.sfx(e.personalBest?'gp-sector-best':'gp-sector');}}
   $('#gp-total').hidden=g.finish||g.lapsTarget===1;$('#gp-total').textContent='Total '+clockText(g.time);
   const split=$('#gp-split');split.hidden=!lastSector||g.finish||g.time>=lastSector.until;
   if(!split.hidden){split.dataset.best=String(lastSector.personalBest);split.textContent='S'+lastSector.sector+' '+clockText(lastSector.seconds)+(lastSector.delta==null?'':(lastSector.delta<0?' −':' +')+Math.abs(lastSector.delta).toFixed(3)+'s')}
   const next=track.at(g.d),turn=track.at(g.d+Math.max(15,g.v*.72))
   const note=phase!=='go'?'':g.wall?(g.wall>0?'Gira a la izquierda ◀':'Gira a la derecha ▶'):g.off?'Tierra · Menos agarre':g.hit?'¡Contacto!':lag>g.time?'Vuelta · '+clockText(g.laps.at(-1)):g.v<1?'Mantén Acelerar':g.v>next.brake+2?'Frena':Math.abs(turn.curve)>.012?(turn.curve>0?'Curva derecha':'Curva izquierda'):''
   if($('.gp-advice').textContent!==note)$('.gp-advice').textContent=note
   if(g.finish)finish();else frame=requestAnimationFrame(loop)
 }
 on(window,'keydown',e=>{
   if(e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
   if(e.key==='Tab'&&['pause','done'].includes(phase)){const card=$('.gp-overlay article'),items=[...card?.querySelectorAll('button:not(:disabled),summary')??[]];if(items.length&&(e.shiftKey&&(document.activeElement===items[0]||document.activeElement===card)||!e.shiftKey&&document.activeElement===items.at(-1))){e.preventDefault();(e.shiftKey?items.at(-1):items[0]).focus()}return}
   if(phase==='menu'||phase==='done')return
   if(e.repeat&&['KeyC','KeyP','Escape'].includes(e.code))return
   if(e.code==='KeyC'&&phase==='go'){e.preventDefault();$('#gp-camera').click();return}if(e.code==='Escape'||e.code==='KeyP'){if(phase==='pause')countdown();else pause();return}if(phase!=='grid'&&phase!=='go')return
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyS','KeyA','KeyD','KeyE','ShiftLeft'].includes(e.code)){e.preventDefault();keys.add(e.code)}
 })
 on(window,'keyup',e=>keys.delete(e.code));on(window,'blur',reset)
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 menu()
 return {destroy(){Audio.gpEngine(null);cancelAnimationFrame(frame);draw?.destroy();events.abort()}}
}
