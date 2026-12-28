import {bindSteering,raceRibbon,placeInRace} from './track-controls.mjs'
import {avatarBadge} from './characters.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
import {tracks,runner,hz,step,pilot,raceSpawn,raceBots} from './race.mjs'
import {course} from './course.mjs'
import {circuits,driver,drive,autoDrive,model,vehicles,powers,pulseTarget,stepRival} from './motor.mjs'
import {coast} from './coast.mjs'
import {green} from './green.mjs'
import {GOLF_VIEW_LABELS,normalizeAngle} from './golf-camera.mjs'

function precisionControl(id,title,out,min,max,step){
 return `<div class="fine-control"><label for="${id}">${title} <output id="${out}"></output></label>
   <div><button type="button" data-adjust="${id}" data-by="-1" aria-label="Reducir ${title.toLowerCase()}">−</button>
   <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${id==='power'?50:0}">
   <button type="button" data-adjust="${id}" data-by="1" aria-label="Aumentar ${title.toLowerCase()}">+</button></div></div>`
}
export function sportsView(root,initial,{send,relay,onExit,now,reduced}){
 let s=initial,disposed=false,raf,lastDraw=-100,game,busy=false,finishKey=''
 const q=s.question,motor=q.kind==='motor',golf=q.kind==='golf',salto=q.kind==='race',solo=s.code==='SOLO',level=motor?circuits[q.track]:golf?q.course:tracks[q.track],$=sel=>root.querySelector(sel)
 const controller=new AbortController()
 const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:controller.signal})
 const vehicle=model(s.players.find(p=>p.id===s.me)?.vehicle)
 const rivals=vehicles.filter(v=>v!==vehicle).sort((a,b)=>b.top-a.top)
 const bots=solo&&!golf?['Lima','Chispa','Chicle'].map((name,i)=>({name,id:'bot'+i,vehicle:rivals[i].id,look:{character:['c1','c3','c9'][i],color:['#72dbb5','#ffac82','#f594bc'][i],outfit:'Deportista'}})).filter(b=>!salto||!s.race||s.race.active.includes(b.id)):[]
 const people=[...s.players.filter(p=>!salto||!s.race||s.race.active.includes(p.id)||p.id===s.me),...bots],others=new Map(),live=new Map()
 const init=motor?(i=0)=>driver(i,i?rivals[i-1].id:vehicle.id):runner,simulate=motor?drive:step,ai=motor?autoDrive:pilot
 const run=salto?raceSpawn(s.race?.active,s.me,solo):init()
 const recordKey=motor?'gq9-best-'+vehicle.id+'-'+q.track:'gq96-best-'+q.kind+'-'+q.track
 const saved=solo&&!golf?storage.get(recordKey,null):null
 const ghost=typeof saved==='string'&&(motor?/^[0-8]{1,2250}$/:/^[0-5]{1,2250}$/).test(saved)?init():null
 if(ghost)people.push({id:'record',vehicle:vehicle.id,look:{character:'c27',color:'#a69afa',outfit:'Deportista'}})
 const penalties=[0,0,0]
 const delay=i=>motor?[0,6,14][i]+penalties[i]:0
 let use=false,startCue=null,goCue=false,watching=false
 let keys='',direction=0,jump=0,lastPost=-1e5,posting=false,lastTry=0,noticeUntil=0
 let angle=0,power=.5,ready=false
 const cameraKey='gq10-camera-'+q.kind
 let elevated=storage.get(cameraKey,false)===true
 let redrawRibbon,resetSteering,previousPlace=0
 if(golf)angle=Math.atan2(level.hole[1]-level.start[1],level.hole[0]-level.start[0])
 else if(salto){for(const p of people)if(p.id!==s.me)others.set(p.id,raceSpawn(s.race?.active,p.id,solo))}
 else bots.forEach((bot,i)=>others.set(bot.id,init(i+1)))
 root.innerHTML=`<section class="sports ${golf?'putt':motor?'sprint driving':'sprint salto-turbo'}">
   <canvas aria-label="${golf?'Campo de minigolf. Toca para apuntar, arrastra para girar la cámara.':motor?'Carrera de autos en tres dimensiones':'Pista de obstáculos en tres dimensiones'}"></canvas>
   <div class="sport-top">
    <button class="sport-out" aria-label="Salir de la partida">×</button>
    <div><small>${avatarBadge(s.players.find(p=>p.id===s.me)?.look)} ${golf?`Hoyo ${s.index+1}/${s.total} · Par ${level.par}`:`Pista ${s.index+1} de ${s.total}${motor?' · '+vehicle.name:''}`}</small><b>${esc(level.name)}</b></div>
    ${golf?'<div class="golf-score"><b id="sport-label"></b><small id="golf-distance"></small></div>':'<button id="race-camera" title="Cambiar cámara (C)" aria-label="Vista elevada" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/></svg></button>'}<strong id="seconds"></strong>
   </div>
   ${golf?'':'<div class="sport-hud"><b id="sport-label"></b><b id="place"></b></div>'}
   ${salto?'<div id="race-slots" class="race-slots"></div><div class="race-start" role="status" hidden></div>':''}
   ${motor?'<div class="road-info"><span id="road8"></span><span id="reserve9"></span><span id="combo8"></span></div>':''}
   <div class="sport-tip" role="status"></div>
   ${golf?`<div class="golf-camera" aria-label="Controles de cámara">
      <div class="golf-views" role="group" aria-label="Vista">${Object.entries(GOLF_VIEW_LABELS).map(([id,label])=>`<button data-golf-view="${id}" aria-pressed="${id==='ball'}">${label}</button>`).join('')}</div>
      <div class="golf-orbit" role="group" aria-label="Mueve la cámara"><button id="orbit-left" aria-label="Girar cámara a la izquierda">↺</button><button id="orbit-right" aria-label="Girar cámara a la derecha">↻</button><button id="golf-out" aria-label="Alejar cámara">−</button><button id="golf-in" aria-label="Acercar cámara">+</button><button id="golf-reset" aria-label="Centrar cámara hacia el hoyo">◎</button></div>
   </div><div class="golf-hint">Toca para apuntar · Arrastra para girar</div><div class="swing">
      ${precisionControl('direction','Dirección','degrees',-180,180,.5)}
      ${precisionControl('power','Potencia','percent',5,100,1)}
      <button id="strike" class="btn btn-primary">Golpear</button>
   </div>`:`<div class="pad"><button data-steer="-1" aria-label="Izquierda">◀</button><button data-steer="1" aria-label="Derecha">▶</button>${motor?'<button id="cast" disabled><b>◇</b><small>Poder</small></button>':''}<button id="jump">${motor?'Nitro':'Saltar'}</button></div>
   <div class="distance" aria-hidden="true"><i></i>${ghost?'<b id="pace"></b>':''}</div>`}
   <div class="sport-finish" hidden></div>
 </section>`
 const cv=$('canvas'),tip=$('.sport-tip')
 window.scrollTo(0,0)
 $('.sport-out').onclick=()=>{resetSteering?.();jump=0;use=false;onExit()}
 function say(msg,ms=2000){tip.textContent=msg;noticeUntil=performance.now()+ms}
 function raceName(id){return id===s.me?'Tú':people.find(p=>p.id===id)?.name||s.players.find(p=>p.id===id)?.name||['Lima','Chispa','Chicle'][raceBots.indexOf(id)]||'Participante'}
 function drawRaceResult(){
   if(!salto||!s.race)return false
   const r=s.race,end=s.phase==='reveal',status=r.status,panel=$('.sport-finish')
   if(status==='racing'&&!end){panel.hidden=true;watching=false;return true}
   if(watching&&!end){panel.hidden=true;return true}
   if(status==='racing'&&end)return false
   const eliminated=status==='eliminated',final=s.index>=s.total-1,win=final&&r.champion===s.me
   const key=[r.seq,s.phase,status,s.me,s.hostId,watching].join(':')
   if(key===finishKey&&!panel.hidden)return true
   finishKey=key;panel.hidden=false
   const finish=r.finished.find(f=>f.id===s.me),myRound=r.eliminated[s.me]
   const title=eliminated?'¡Eliminado!':win?'🏆 ¡Campeón!':'¡Clasificado!'
   const explanation=eliminated?(myRound===s.index?'Se llenaron los cupos de clasificación o terminó el tiempo.':'Tu carrera terminó en la pista '+(myRound+1)+'.'):(win?'Ganaste la final.':'Estás entre los '+r.quota+' mejores.')
   if(!eliminated&&finish&&solo&&run.finish&&(!ghost||run.finish<saved.length))storage.set(recordKey,keys)
   const done=final||(eliminated&&solo),canNext=end&&s.me===s.hostId
   panel.innerHTML='<div><small>'+esc(level.name)+'</small><h2>'+title+'</h2><p>'+esc(explanation)+'</p><b>'+r.finished.length+' / '+r.quota+' cupos ocupados</b><ol>'+r.finished.map(f=>'<li class="'+(f.id===s.me?'self7':'')+'">'+f.place+'º '+esc(raceName(f.id))+' <strong>'+(f.frame/hz).toFixed(2)+' s</strong></li>').join('')+'</ol><div class="race-result-actions">'+(canNext?'<button class="btn btn-primary full" id="sport-next">'+(done?'Ver resultados':'Siguiente pista')+'</button>':'')+(eliminated?'<button class="btn btn-outline full" id="race-exit">Salir de la partida</button>':'')+(eliminated&&!solo?'<button class="btn btn-outline full" id="race-watch">Ver resto</button>':'')+'</div><p>'+(end?(done?'Torneo terminado':'Siguiente pista en unos segundos'):'Esperando la clasificación…')+'</p></div>'
   if($('#sport-next'))$('#sport-next').onclick=async e=>{e.currentTarget.disabled=true;try{await send({type:'next'})}catch(err){toast(err.message);e.currentTarget.disabled=false}}
   if($('#race-exit'))$('#race-exit').onclick=onExit
   if($('#race-watch'))$('#race-watch').onclick=()=>{watching=true;panel.hidden=true}
   return true
 }
 function drawResult(){
   if(drawRaceResult())return
   const h=s.history.at(-1),mine=h?.mine,key=s.hostId+':'+s.phase+':'+s.players.length
   if(key===finishKey)return
   finishKey=key
   const end=s.phase==='reveal',panel=$('.sport-finish')
   panel.hidden=false
   const places=[...bots.map((b,i)=>({name:b.name,time:others.get(b.id).finish?others.get(b.id).finish+delay(i):Infinity})),{name:'Tú',time:run.finish||Infinity}].sort((a,b)=>a.time-b.time)
   const won=bots.length&&run.finish&&places[0].name==='Tú'
   const record=solo&&!golf&&run.finish&&(!ghost||run.finish<saved.length)
   if(record&&end&&mine?.correct)storage.set(recordKey,keys)
   const status=won?'¡Primer lugar!':golf?(mine?.correct?'¡Dentro!':'Fin del hoyo'):mine?.correct?'¡Meta!':'Fin del tiempo'
   const self=golf?s.golf[s.me].strokes+(s.golf[s.me].strokes===1?' golpe':' golpes'):(run.finish/hz).toFixed(2)+' s'
   panel.innerHTML=`<div><small>${esc(level.name)}</small><h2>${end?status:golf?'Hoyo terminado':'¡Meta!'}</h2>
    <b>${end?(mine?.correct?esc(golf?self:mine.value)+' · ':'')+'+'+(mine?.points||0)+' puntos':self}</b>
    ${solo&&!golf&&run.finish?`<p class="record7">${record&&ghost?'¡Nuevo récord! · ':''}Mejor tiempo · ${((record?run.finish:saved.length)/hz).toFixed(2)} s</p>`:''}
    ${motor?`<p class="stats8">Poderes ${run.used} · Saltos ${run.jumps} · Derrapes ${run.slides}</p>`:''}
    ${bots.length?`<ol>${places.map(p=>`<li class="${p.name==='Tú'?'self7':''}">${p.name} <strong>${isFinite(p.time)?(p.time/hz).toFixed(2)+' s':'En pista'}</strong></li>`).join('')}</ol>`:
    `<ol>${s.players.slice().sort((a,b)=>b.score-a.score).map(p=>`<li>${avatarBadge(p.look)} ${esc(p.name)} <strong>${p.score} pts</strong></li>`).join('')}</ol>`}
    ${end&&s.me===s.hostId?`<button class="btn btn-primary full" id="sport-next">${s.index===s.total-1?'Ver resultados':golf?'Siguiente hoyo':'Siguiente pista'}</button>`:`<p>${end?'Esperando al anfitrión…':'Esperando al grupo…'}</p>`}</div>`
   if($('#sport-next'))$('#sport-next').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await send({type:'next'})}catch(err){toast(err.message);b.disabled=false}}
 }
 function update(state){
   s=state
   if(!golf&&(state.phase!=='playing'||state.race&&state.race.status!=='racing'))resetSteering?.()
   if(salto&&state.race){$('#race-slots').textContent=state.race.finished.length+' / '+state.race.quota+' clasificados';if(state.race.status!=='racing'||state.phase==='reveal')drawRaceResult();}else if(state.phase==='reveal'||state.myAnswer)drawResult()
 }
 function aim(a){
   if(!Number.isFinite(a))return
   angle=normalizeAngle(a)
   const degrees=angle*180/Math.PI
   $('#direction').value=degrees
   $('#degrees').textContent=Number(degrees.toFixed(1)).toLocaleString('es-CL')+'°'
   $('#direction').style.setProperty('--fill',(degrees+180)/3.6+'%')
 }
 function strength(n){
   power=Math.max(5,Math.min(100,n))/100
   const value=Math.round(power*100)
   $('#power').value=value
   $('#percent').textContent=value+'%'
   $('#power').style.setProperty('--fill',value+'%')
 }
 function shoot(){
   if(!ready||busy||s.phase!=='playing'||s.myAnswer)return
   busy=true;Audio.sfx('stroke')
   send({type:'golf',roundId:q.id,angle,power}).catch(e=>toast(e.message)).finally(()=>busy=false)
 }
 function initGolf(){
   game=green(cv,s);aim(angle);strength(50)
   for(const el of root.querySelectorAll('[data-adjust]'))el.onclick=()=>{
     const by=Number(el.dataset.by)
     if(el.dataset.adjust==='direction')aim(angle+by*Math.PI/360)
     else strength(Math.round(power*100)+by)
   }
   $('#direction').oninput=e=>aim(+e.target.value*Math.PI/180)
   $('#power').oninput=e=>strength(+e.target.value)
   const select=mode=>{
     if(!game.select(mode))return
     root.querySelectorAll('[data-golf-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.golfView===mode)))
   }
   root.querySelectorAll('[data-golf-view]').forEach(btn=>btn.onclick=()=>select(btn.dataset.golfView))
   $('#orbit-left').onclick=()=>game.orbit(-40)
   $('#orbit-right').onclick=()=>game.orbit(40)
   $('#golf-in').onclick=()=>game.zoom(1.17)
   $('#golf-out').onclick=()=>game.zoom(1/1.17)
   $('#golf-reset').onclick=()=>game.recenter(s.golf[s.me])
   $('#strike').onclick=shoot
   // Tap = aim. Drag = orbit. Never change aim during a drag, and never shoot.
   let gesture=null
   cv.onpointerdown=e=>{
     if(gesture!==null||e.button!==0)return
     e.preventDefault();cv.setPointerCapture(e.pointerId)
     gesture={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,drag:false}
   }
   cv.onpointermove=e=>{
     if(gesture?.id!==e.pointerId)return
     if(!gesture.drag&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8)gesture.drag=true
     if(gesture.drag){
       game.orbit(e.clientX-gesture.px,e.clientY-gesture.py)
       gesture.px=e.clientX;gesture.py=e.clientY
     }
   }
   cv.onpointerup=e=>{
     if(gesture?.id!==e.pointerId)return
     const tap=!gesture.drag&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<=8
     gesture=null
     if(tap&&ready){const a=game.aim(e,s.golf[s.me]);if(a!==null)aim(a)}
   }
   cv.onpointercancel=cv.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)gesture=null}
   on(cv,'wheel',e=>{e.preventDefault();game.zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.003))})
   on(window,'keydown',e=>{
     if(e.target.matches('input,textarea,button,select')||document.querySelector('dialog[open]'))return
     if(e.code==='Digit1')select('ball')
     else if(e.code==='Digit2')select('field')
     else if(e.code==='Digit3')select('top')
     else if(e.code==='ArrowLeft')game.orbit(-20)
     else if(e.code==='ArrowRight')game.orbit(20)
     else if(e.code==='KeyC')game.recenter(s.golf[s.me])
     else if(e.code==='Space'){if(!e.repeat)shoot()}
     else return
     e.preventDefault()
   })
 }
 function initRace(){
   game=(motor?coast:course)(cv,level,people,s.me)
   if(!salto)say(ghost?'El violeta marca tu mejor carrera':motor?'Elige tu cristal con las flechas':solo?'Carrera con 3 robots · Corre en automático':'Corre en automático · Salta las barras',1750)
   redrawRibbon=raceRibbon($('.distance'),level.length)
   const cameraButton=$('#race-camera')
   const applyView=()=>{
     cameraButton.setAttribute('aria-pressed',String(elevated))
     game.setElevated(elevated)
   }
   const toggleCamera=()=>{
     elevated=!elevated
     storage.set(cameraKey,elevated);applyView()
     say(elevated?'Cámara elevada':'Cámara de seguimiento',900)
   }
   applyView()
   cameraButton.onclick=toggleCamera
   resetSteering=bindSteering(root.querySelectorAll('[data-steer]'),on,
     ()=>s.phase==='playing'&&!s.myAnswer&&(!salto||!s.race||s.race.status==='racing'),dir=>direction=dir)
   if(motor){
     const trigger=()=>{if(run.held&&!run.effect)use=true}
     $('#cast').onpointerdown=e=>{e.preventDefault();trigger()}
     $('#cast').onclick=e=>{if(e.detail===0)trigger()}
   }
   $('#jump').onpointerdown=e=>{e.preventDefault();if(!salto||s.phase==='playing'&&(!s.race||s.race.status==='racing'))jump=5}
   $('#jump').onclick=e=>{if(e.detail===0&&(!salto||s.phase==='playing'&&(!s.race||s.race.status==='racing')))jump=5}
   on(window,'keydown',e=>{
     if(e.target.matches('input,textarea')||document.querySelector('dialog[open]')||salto&&(s.phase!=='playing'||s.race&&s.race.status!=='racing'))return
     if(e.code==='KeyC'){if(!e.repeat)toggleCamera()}
     else if(motor&&e.code==='KeyE'){if(!e.repeat&&run.held&&!run.effect)use=true}
     else if(['Space','ArrowUp','KeyW'].includes(e.code)){if(!e.repeat&&run.effect!=='comet')jump=5}
     else return
     e.preventDefault()
   })
   on(document,'visibilitychange',()=>{jump=0;use=false})
   on(window,'blur',()=>{direction=jump=0;use=false})
 }
 async function sync(ms,spectate=false){
   if(posting||solo||ms-lastPost<550||!spectate&&(!keys.length||s.myAnswer))return
   posting=true;lastPost=ms
   try{
     const result=await relay(spectate?{roundId:q.id,spectate:true}:{roundId:q.id,keys})
     for(const p of result.runners)if(p.id!==s.me){
       live.set(p.id,p)
       if(!others.has(p.id))others.set(p.id,{...p})
     }
   }catch{if(!disposed&&s.phase==='playing')say('Sincronizando…',700)}
   finally{posting=false}
 }
 function raceFrame(ms,t){
   const goal=Math.min(2250,Math.floor((t-s.startedAt)*hz/1000))
   while(!run.finish&&run.f<goal){
     const k=direction+1+(use?6:jump?3:0)
     if(!use&&jump)jump=run.y>0?jump-1:0
     use=false
     const held=run.held,used=run.used,saves=run.saves
     const hits=run.miss,pads=run.pads,jumps=run.jumps,slides=run.slides
     keys+=k;simulate(run,level,k)
     if(motor){
       // Step opponents on the same clock even if several frames were batched.
       for(const [i,b] of bots.entries()){
         const bot=others.get(b.id)
         if(!bot.finish&&bot.f<run.f-delay(i))stepRival(bot,level,i,run)
       }
       if(run.used!==used){
         let msg=powers[run.effect].name+' · '+powers[run.effect].tip
         if(run.effect==='pulse'){
           if(solo){
             const pack=bots.map(b=>others.get(b.id)),target=pulseTarget(run,pack)
             const i=pack.indexOf(target)
             if(i>=0&&penalties[i]<90){
               penalties[i]+=30;target.burst=18
               msg='¡Pulso! '+bots[i].name+' +1 s'
             }else msg='Pulso · Nitro recargado'
           }else msg='Pulso · Impacto al cierre de pista'
         }
         say(msg,1050);Audio.sfx('go')
       }else if(!held&&run.held){
         const effect=powers[run.held]
         say(effect.name+' · '+effect.tip,1080);Audio.sfx('join')
       }else if(saves!==run.saves)say('¡Barrera rota!',650)
       else if(run.miss!==hits)say('¡Choque!',550)
       else if(run.jumps!==jumps)say('¡En el aire!',740)
       else if(run.slides!==slides)say('¡Derrape! + Nitro',750)
       else if(run.pads!==pads&&run.charge<100)say('¡Recarga!',650)
       else if(run.boost===56)say('¡Nitro!',700)
       continue
     }
     if(run.fall===17)say('¡Ups! Vuelve a intentarlo',900)
     if(run.boost===29)say('¡Turbo!',800)
   }
   if(!motor)for(const [i,b] of bots.entries()){
     const p=others.get(b.id)
     while(!p.finish&&p.f<goal-delay(i))simulate(p,level,ai(p,level,salto?raceBots.indexOf(b.id):i))
   }
   if(ghost){
     while(!ghost.finish&&ghost.f<goal&&ghost.f<saved.length)simulate(ghost,level,+saved[ghost.f])
     $('#pace').style.left=(100*ghost.z/level.length)+'%'
   }
   if(run.finish&&!busy&&!s.myAnswer&&s.phase==='playing'&&ms-lastTry>450){
     lastTry=ms;busy=true
     send({type:'race',roundId:q.id,keys}).catch(e=>{if(!disposed)say(e.message)}).finally(()=>busy=false)
   }else if(!run.finish&&s.phase==='playing')sync(ms)
   for(const [id,p] of live){
     const v=others.get(id)
     for(const k of ['x','y','z'])v[k]+=(p[k]-v[k])*.16
     v.f++;v.finish=p.finish;v.boost=p.boost;v.air=p.air;v.dx=p.dx;v.effect=p.effect;v.left=p.left;v.burst=p.burst
   }
   others.delete('record')
   const pos=placeInRace(run,others,bots.length?delay:undefined)
   if(previousPlace>pos&&!reduced){
     $('#place').animate?.([{scale:1},{scale:1.18,offset:.4},{scale:1}],{duration:350})
   }
   previousPlace=pos
   $('#place').textContent=pos+'º de '+(salto&&s.race?s.race.active.length:bots.length+s.players.length)
   if(motor){
     const span=level.spans.find(a=>a.end>run.z+12)||level.spans.at(-1)
     const ramp=level.items.find(a=>a.type==='ramp'&&a.z>run.z&&a.z-run.z<48)
     $('#road8').textContent=ramp?'Rampa '+(ramp.x===0?'↑':ramp.x<0?'↖':'↗'):span.dir?(span.dir<0?'↰ Izquierda':'↱ Derecha')+(span.strong?' · cerrada':''):'↑ Recta'
     $('#combo8').textContent=run.streak>1?'Racha ×'+run.streak:''
     $('#sport-label').textContent=Math.round(run.speed*108)+' km/h · '+Math.ceil(level.length-run.z)+' m'
     const btn=$('#cast'),fx=powers[run.effect||run.held]
     const queue=$('#reserve9')
     const target=run.held==='pulse'&&!run.effect&&pulseTarget(run,others.values())
     queue.textContent=run.effect&&run.held?'Luego · '+powers[run.held].name:target?'◎ A tiro':''
     btn.disabled=!!run.effect||!run.held
     btn.classList.toggle('lit',!!fx)
     btn.classList.toggle('inuse',!!run.effect)
     btn.style.setProperty('--gem',fx?.color||'#d8d8ff')
     btn.firstElementChild.textContent=fx?.icon||'◇'
     btn.lastElementChild.textContent=run.effect?(run.left/hz).toFixed(1)+' s':fx?.name||'Poder'
     btn.setAttribute('aria-label',fx?(run.effect?'Activo · ':'Usar ')+fx.name:'Recoge un cristal')
     $('#jump').style.setProperty('--tank',run.charge+'%')
     $('#jump').textContent=run.boost?'¡Turbo!':run.charge>=100?'Nitro ⚡':Math.floor(run.charge)+'%'
     $('#jump').disabled=run.boost>0||run.charge<100||run.effect==='comet'
     root.querySelector('.driving').classList.toggle('boosting',(!!run.boost||run.effect==='comet')&&!reduced)
   }else $('#sport-label').textContent=Math.floor(run.z)+' / '+level.length+' m'
   redrawRibbon(ms,run,others)
   if(ghost)others.set('record',ghost)
   game.draw(run,others,reduced)
 }
 function render(ms){
   if(disposed)return
   raf=requestAnimationFrame(render)
   if(document.hidden||ms-lastDraw<(game.webgl?14:31))return
   lastDraw=ms
   const t=now()
   if(ms>=noticeUntil)tip.textContent=''
   $('#seconds').textContent=s.phase==='playing'?Math.max(0,Math.ceil((s.deadline-t)/1000))+' s':'✓'
   if(salto&&s.race){
     const count=$('.race-start'),isRacing=s.race.status==='racing',waiting=s.phase==='countdown'||t<s.startedAt;
     root.querySelectorAll('.pad button').forEach(b=>b.disabled=waiting||!isRacing);
     if(waiting){
       direction=jump=0;
       const n=Math.max(1,Math.min(3,Math.ceil((s.startedAt-t)/1000)));
       count.hidden=!isRacing;count.textContent=n;
       if(isRacing&&startCue!==n){startCue=n;Audio.sfx('count')}
       $('#seconds').textContent='Salida';$('#sport-label').textContent='0 / '+level.length+' m';$('#place').textContent='Salida conjunta';
       game.draw(run,others,reduced,true,false);return
     }
     if(isRacing&&!goCue){goCue=true;Audio.sfx('go');count.hidden=false;count.textContent='¡YA!';setTimeout(()=>{if(!disposed)count.hidden=true},650)}
     if(!isRacing&&watching&&s.phase==='playing'){
       const goal=Math.max(0,Math.min(2250,Math.floor((t-s.startedAt)*hz/1000)));
       for(const [i,b] of bots.entries()){const p=others.get(b.id);while(!p.finish&&p.f<goal)simulate(p,level,ai(p,level,raceBots.indexOf(b.id)))}
       sync(ms,true);redrawRibbon(ms,run,others);
       for(const [id,p] of live){const v=others.get(id);for(const k of ['x','y','z'])v[k]+=(p[k]-v[k])*.2;v.f=p.f;v.finish=p.finish}
       const leader=[...others.values()].sort((a,b)=>b.z-a.z)[0];if(leader){game.draw(leader,others,reduced,false,true);$('#sport-label').textContent='Viendo carrera';$('#place').textContent='Espectador'}return
     }
     if(!isRacing)return;
   }
   if(s.phase!=='playing'||s.myAnswer)return
   if(!golf){raceFrame(ms,t);return}
   const b=s.golf[s.me]
   ready=!b.sunk&&b.strokes<8&&t>=b.readyAt
   $('#strike').disabled=!ready||busy
   $('#sport-label').textContent='Golpes · '+b.strokes+'/8'
   $('#golf-distance').textContent='Al hoyo · '+(Math.hypot(level.hole[0]-b.x,level.hole[1]-b.y)/20).toFixed(1)+' m'
   game.draw(s,t,angle,power,ready,reduced)
 }
 if(golf)initGolf();else initRace()
 update(s);raf=requestAnimationFrame(render)
 return {update,destroy(){disposed=true;cancelAnimationFrame(raf);controller.abort();game.destroy()}}
}
