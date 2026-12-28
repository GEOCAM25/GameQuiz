import {precisionField,bindPrecision} from './precision.mjs'
import {guideLight} from './studio.mjs'
import {avatarBadge} from './characters.mjs'
import {stage} from './world.mjs'
import {PIN_LAYOUT,ALL_PINS,bowlingScore,simulateBowl} from './bowling.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
import {bowlingReplay,standingPins} from './shot-tools.mjs'
function bowlScene(canvas){
 const w=stage(canvas,'#131a3c',true),{T,scene,camera,box,disc,orb,group}=w
 const perspective=new T.PerspectiveCamera(49,1,1,2600);
 const Z=z=>480-z;
 canvas.style.background='radial-gradient(ellipse at 50% 42%,#35385f,#10122b 82%)';
 const strip=(color,x,y,width,height,zStart,zEnd)=>{const n=Math.ceil((zEnd-zStart)/90),len=(zEnd-zStart)/n;for(let i=0;i<n;i++)box(color,x,y,Z(zStart+(i+.5)*len),width,height,len+.04)};
 // Regulation-like proportions: eighteen-meter lane, approach and pin deck.
 strip('#25224a',0,-28,490,22,-160,1100);
 for(let i=0;i<12;i++){
   const x=-53+(i+.5)*106/12;
   strip(i%3===0?'#d9ae73':i%3===1?'#d4a267':'#e9bd81',x,-2,106/12,4,0,1030)
   strip('#a47748',x+4.4,.12,.25,.2,0,1030)
 }
 box('#dbb483',0,-1,Z(-55),106,2,110);
 box('#7a5138',0,1,Z(1),106,1,2)
 // Gutter troughs with recessed dark floor, outer rails, and neighboring lanes.
 for(const sign of [-1,1]){
   strip('#272746',sign*62,-9,18,10,0,1030);
   strip('#4f4b79',sign*73,0,4,6,0,1030);
   strip('#70d9ea',sign*75,3.4,2,1,0,1030);
   strip('#af8057',sign*135,-4,106,5,0,1030);
   for(let i=0;i<12;i++)strip('#c39972',sign*135-53+i*8.8,-1,.7,1,0,1030);
   strip('#29294c',sign*218,55,12,132,-110,1070);
   for(let z=20;z<1040;z+=80)box('#514475',sign*211,35,Z(z),2,70,54);
 }
 box('#14172a',0,-5,Z(1035),150,22,60);
 box('#262a43',0,72,Z(1070),260,150,16);
 box('#1e3557',0,62,Z(1058),155,85,6);
 box('#7bd9e8',0,103,Z(1054),155,3,4);
 box('#f099ef',0,21,Z(1054),155,2,4);
 // A three-dimensional pin display on the back wall, visible from the lane.
 const lamps=PIN_LAYOUT.map(p=>{
   const g=group(p.x,40+(p.z-900)*.69,Z(1052))
   box('#1e1d43',0,0,0,12,12,2,g)
   return orb('#7effea',0,0,2,4.8,4.8,1.4,g)
 })
 for(const side of [-1,1]){
   for(const z of [135,365,595,825]){
     box('#100e34',side*117,145,Z(z),90,10,17)
     box('#d5f5ff',side*117,139,Z(z),85,3,14)
     box('#ff8cbd',side*117,146,Z(z)+9,85,5,2)
   }
 }
 // Oiled boards and aim marks: real lane arrows and foul markers.
 for(const x of [-36,-24,-12,0,12,24,36]){
   const z=235+Math.abs(x)*1.4
   const arrow=w.shape('cone','#765239',x,.35,Z(z),2.9,5,2.9);arrow.rotation.x=-Math.PI/2;
   disc('#836047',x,.3,Z(75),1.7,.4,1.7);
 }
 for(let i=0;i<8;i++){
   const z=75+i*118;
   for(const s of [-1,1]){box(i%2?'#a55eea':'#52b5e8',s*190,45,Z(z),5,82,5);box('#d7f5ff',s*190,86,Z(z),18,3,10)}
 }
 const pins=PIN_LAYOUT.map(p=>{
   const g=group(p.x,0,Z(p.z))
   disc('#e9ecf4',0,1,0,4.7,2,4.7,g)
   orb('#f8f6ef',0,10,0,6.1,9,6.1,g)
   disc('#fffdf8',0,21,0,3.3,11,3.3,g)
   disc('#e94259',0,24,0,3.45,2,3.45,g)
   disc('#e94259',0,28,0,3.45,2,3.45,g)
   orb('#fffdf6',0,32,0,4.65,5.3,4.65,g)
   return g;
 })
 const ball=group(),rollingBall=group(0,10.5,0,ball),ballGeo=new T.SphereGeometry(1,w.webgl?28:16,w.webgl?20:12)
 const ballBody=orb('#7356d8',0,0,0,10.5,10.5,10.5,rollingBall);ballBody.geometry=ballGeo;
 // Finger holes and an equatorial pearl band rotate with the ball.
 for(const [x,z] of [[-3,5],[3,5],[0,9]]){
   const y=Math.sqrt(10.5**2-x*x-z*z)
   orb('#271a56',x,y,z,1.25,1.15,1.2,rollingBall)
 }
 const trim=new T.TorusGeometry(10.46,.33,5,32)
 for(const x of [-1.5,1.5]){
   const ring=disc('#7fddff',x,0,0,1,1,1,rollingBall)
   ring.geometry=trim;ring.rotation.y=Math.PI/2
 }
 disc('#98694d',1,.4,2,11,1,11,ball)
 const dots=Array.from({length:26},(_,i)=>disc(i%4===0?'#44eff2':'#eafafa',0,.5,0,1.7,.6,1.7,scene))
 const landing=disc('#e9c84a',0,.5,0,5,1,5,scene)
 w.batch()
 let mode='lane',lastKey='',active=perspective
 function setup(aspect,ballX,ballZ,rolling){
   const ar=clamp(aspect,.25,5);
   if(mode==='top'){
     const horizontal=ar>=1.35;const half=(horizontal?Math.max(125,560/ar):Math.max(560,125/ar))*1.04;
     camera.left=-half*ar;camera.right=half*ar;camera.top=half;camera.bottom=-half;
     camera.position.set(0,1050,0);camera.up.set(horizontal?1:0,0,horizontal?0:-1);camera.lookAt(0,0,0);camera.updateProjectionMatrix();active=camera;
   }else{
     perspective.up.set(0,1,0);perspective.aspect=ar;perspective.fov=ar<.8?55:49;
     if(mode==='pins'){
       perspective.position.set(123,115,Z(746));perspective.lookAt(0,8,Z(952))
     }else if(rolling){
       const from=Math.min(790,ballZ-135);
       perspective.position.set(ballX*.48,92,Z(from));perspective.lookAt(ballX*.18,14,Z(Math.min(957,ballZ+240)))
     }else{
       perspective.position.set(ballX*.5,103,Z(-158));perspective.lookAt(0,8,Z(284))
     }
     perspective.updateProjectionMatrix();active=perspective;
   }
   active.updateMatrixWorld(true)
 }
 function aim(event,x){
   const r=canvas.getBoundingClientRect(),ray=new T.Raycaster(),v=new T.Vector3();
   ray.setFromCamera({x:(event.clientX-r.left)*2/r.width-1,y:1-(event.clientY-r.top)*2/r.height},active);
   if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v))return null;
   const z=480-v.z;if(Math.abs(v.x)>80||z<45||z>1030)return null;
   return clamp(Math.atan2(v.x-x,z-12),-.15,.15)
 }
 function draw(lane,t,controls,ready,reduced,mask){
   for(const [i,lamp] of lamps.entries())lamp.visible=!!(mask&(1<<i))
   const shot=lane.shot,rolling=!!shot;
   let bx=controls.x,bz=12,visible=true,A=null,B=null,u=0;
   if(shot){
     const q=clamp((t-shot.at)/(shot.readyAt-shot.at),0,1)*(shot.frames.length-1),i=Math.floor(q);
     A=shot.frames[i];B=shot.frames[Math.min(i+1,shot.frames.length-1)];u=q-i;
     bx=A[0]+(B[0]-A[0])*u;bz=A[1]+(B[1]-A[1])*u;visible=!!A[2];
   }
   ball.visible=visible&&!lane.done;ball.position.set(bx,0,Z(bz));rollingBall.rotation.x=rolling?-(bz-12)/10.5:0;
   rollingBall.rotation.z=rolling?-bx/10.5:0;
   for(let i=0;i<pins.length;i++){
     const g=pins[i],p=PIN_LAYOUT[i];g.visible=!!(lane.standing&(1<<i));g.rotation.set(0,0,0);
     if(!g.visible)continue;
     if(A){
       const k=3+i*4,x=A[k]+(B[k]-A[k])*u,z=A[k+1]+(B[k+1]-A[k+1])*u,fall=A[k+2]+(B[k+2]-A[k+2])*u,dir=fall>0?A[k+3]:B[k+3]
       g.position.set(x,0,Z(z));g.rotation.order='YXZ';g.rotation.y=-dir;g.rotation.x=-fall*Math.PI/2;
     }else g.position.set(p.x,0,Z(p.z));
   }
   const key=JSON.stringify([controls,ready,lane.standing])
   if(key!==lastKey){
     lastKey=key;
     const path=ready?simulateBowl(lane.standing,controls).frames:[];
     for(let i=0;i<dots.length;i++){
       const target=path[Math.floor((i+1)*path.length/(dots.length+1))];
       dots[i].visible=!!target&&target[2]===1&&Math.abs(target[0])<50&&target[1]<900;
       if(dots[i].visible){dots[i].position.set(target[0],.5,Z(target[1]))}
     }
     const deck=path.find(p=>p[1]>=885&&Math.abs(p[0])<50&&p[2]);
     landing.visible=!!deck&&ready;if(landing.visible)landing.position.set(deck[0],.6,Z(885))
   }
   guideLight(dots,t,1.7,reduced)
   const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);setup(aspect,bx,bz,rolling&&!reduced);w.draw(null,active)
 }
 return {draw,aim,mode(m){mode=m},destroy(){ballGeo.dispose();trim.dispose();w.destroy()},webgl:w.webgl}
}
const rollText=(f,j)=>f[j]==null?'':f[j]===10?'X':j===1&&f[0]!==10&&f[0]+f[1]===10?'/':j===2&&f[1]!==10&&f[0]===10&&f[1]+f[2]===10?'/':f[j]===0?'–':String(f[j]);
export function bowlingView(root,initial,{send,onExit,now,reduced}){
 let s=initial,game,raf,disposed=false,busy=false,last=-Infinity,lastSeq=-1,lastLaneSeq=-1,controls={x:0,angle:0,power:.68,spin:0};
 let lastShot=null,replayAt=null,lastMask=-1,noticeUntil=0,look=storage.get('gq-bowl-view','lane')
 if(!['pins','lane','top'].includes(look))look='lane'
 root.innerHTML=`<section class="sports table-sport bowl-sport">
 <header class="table-head"><button id="bowl-exit" aria-label="Salir">×</button><div><small>${avatarBadge(s.players.find(p=>p.id===s.me)?.look)} ${s.bowling.total===3?'RÁPIDO':'10 RONDAS'}</small><b>Bowling 3D</b></div><div id="bowl-total">0 pts</div></header>
 <div class="bowl-score" id="bowl-score"></div><div class="table-view"><canvas aria-label="Pista de bowling 3D"></canvas><div id="pin-map" role="img">${PIN_LAYOUT.map(p=>`<i style="left:${50+p.x}%;bottom:${7+(p.z-900)*.98}%"></i>`).join('')}</div>
 <div id="bowl-call" hidden></div><button type="button" id="bowl-review" hidden>Ver repetición</button><div id="table-result" hidden></div></div>
 <div class="table-status" id="bowl-status" role="status"></div>
 <div class="bowl-controls">
   <div class="table-cameras"><button data-bowl-view="lane" aria-pressed="true">Pista</button><button data-bowl-view="top" aria-pressed="false">Cenital</button><button data-bowl-view="pins" aria-pressed="false">Pinos</button></div>
   ${precisionField({name:"Posición",id:"bowl-pos",output:"pos-value",min:-42,max:42,step:1,value:0,text:"0"})}
   ${precisionField({name:"Dirección",id:"bowl-aim",output:"aim-value",min:-8.5,max:8.5,step:0.1,value:0,text:"0°"})}
   ${precisionField({name:"Fuerza",id:"bowl-power",output:"speed-value",min:20,max:100,step:1,value:68,text:"68%"})}
   ${precisionField({name:"Efecto",id:"bowl-spin",output:"spin-value",min:-100,max:100,step:1,value:0,text:"0"})}
   <button id="bowl-roll" class="btn btn-primary">Lanzar bola</button>
 </div></section>`
 const $=q=>root.querySelector(q),cv=$('canvas');game=bowlScene(cv)
 const lane=()=>s.bowling.lane,ready=()=>s.phase==='bowling'&&!lane().shot&&!lane().done&&!busy&&replayAt===null;
 const fine=bindPrecision(root,ready),keys=new AbortController();
 $('#bowl-exit').onclick=onExit;
 $('#bowl-pos').oninput=e=>{controls.x=+e.target.value;$('#pos-value').textContent=controls.x};
 function aim(a){controls.angle=a;const v=Math.round(a*180/Math.PI*10)/10;$('#bowl-aim').value=v;$('#aim-value').textContent=v+'°'}
 $('#bowl-aim').oninput=e=>aim(+e.target.value*Math.PI/180)
 $('#bowl-power').oninput=e=>{controls.power=+e.target.value/100;$('#speed-value').textContent=e.target.value+'%'};
 $('#bowl-spin').oninput=e=>{controls.spin=+e.target.value/100;$('#spin-value').textContent=e.target.value};
 function choose(view){
   look=view;game.mode(look)
   root.querySelectorAll('[data-bowl-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bowlView===look)))
 }
 choose(look)
 const review=$('#bowl-review'),call=$('#bowl-call'),pins=$('#pin-map')
 function endReplay(){
   replayAt=null;choose(look)
   review.textContent='Ver repetición'
   $('.bowl-sport').classList.remove('reviewing')
   $('#table-result').hidden=s.phase!=='results'
 }
 review.onclick=()=>{
   if(replayAt!==null){endReplay();return}
   if(!lastShot||lane().shot||busy)return
   replayAt=performance.now()
   noticeUntil=0
   game.mode('pins')
   review.textContent='Volver al juego'
   $('#table-result').hidden=true
   $('.bowl-sport').classList.add('reviewing')
 }
 root.querySelectorAll('[data-bowl-view]').forEach(btn=>btn.onclick=()=>{
   if(replayAt!==null)endReplay()
   choose(btn.dataset.bowlView);storage.set('gq-bowl-view',look)
 })
 cv.onpointerdown=e=>{if(ready()){const a=game.aim(e,controls.x);if(a!==null)aim(a)}}
 $('#bowl-roll').onclick=async()=>{if(!ready())return;busy=true;Audio.sfx('stroke');try{await send({type:'bowling',seq:lane().seq,...controls})}catch(e){toast(e.message)}finally{busy=false}};
 function update(state){
   s=state;const b=s.bowling,l=b.lane;if(!l)return;
   if(lastSeq!==b.seq){
     lastSeq=b.seq;const result=bowlingScore(l.frames,b.total);$('#bowl-total').textContent=result.score+' pts';
     $('#bowl-score').innerHTML=l.frames.map((f,i)=>`<div class="${l.index===i&&!l.done?'current':''}"><small>${i+1}</small><span>${[0,1,2].slice(0,i===l.total-1?3:2).map(j=>`<b>${rollText(f,j)}</b>`).join('')}</span><strong>${result.values[i]??'—'}</strong></div>`).join('');
     if(lastLaneSeq!==l.seq){
       if(replayAt!==null)endReplay()
       if(l.shot){
         lastShot=bowlingReplay(l);noticeUntil=0
       }else if(lastLaneSeq>=0&&lastShot&&!l.last.startsWith('Tiempo agotado')){
         const special=l.last.includes('STRIKE')||l.last.includes('SPARE')
         const count=lastShot.lane.shot.knocked||0;Audio.sfx(special||count>=8?'hole':count?'correct':'wrong')
         call.textContent=l.last
         call.classList.toggle('special',special)
         noticeUntil=performance.now()+1450
       }else lastShot=null
       lastLaneSeq=l.seq
     }
   }
   if(s.phase==='results'){
     const result=$('#table-result'),board=[...b.board].sort((a,b)=>b.score-a.score);
     if(!result.firstElementChild){
       if(replayAt!==null)endReplay()
       result.hidden=false;const mine=board.find(p=>p.id===s.me);
       result.innerHTML=`<section><h2>${board.length===1?'¡Partida completa!':board[0]?.score===board[1]?.score?'¡Empate en la cima!':board[0]?.id===s.me?'¡Primer lugar!':'Bowling terminado'}</h2><p><b>${mine?.score??0} puntos</b></p><ol>${board.slice(0,10).map(p=>`<li>${avatarBadge(s.players.find(x=>x.id===p.id)?.look)} ${esc(p.name)} · ${p.score} pts</li>`).join('')}</ol>${s.code==='SOLO'||s.hostId===s.me?'<button id="bowl-replay" class="btn btn-primary">Revancha</button>':'<p>Esperando al anfitrión…</p>'}${lastShot?'<button id="review-last" class="btn btn-outline">Ver último lanzamiento</button>':''}<button type="button" class="btn btn-outline" data-dare="bowling">Compartir juego</button><button id="bowl-back"  class="btn btn-outline">Salir</button></section>`;
       if($('#review-last'))$('#review-last').onclick=()=>review.click()
       $('#bowl-back').onclick=onExit;if($('#bowl-replay'))$('#bowl-replay').onclick=()=>send({type:'replay'}).catch(e=>toast(e.message))
     }
   }
 }
 function frame(ms){
   if(disposed)return;raf=requestAnimationFrame(frame);if(document.hidden||ms-last<(game.webgl?16:45))return;last=ms;
   const l=lane();if(!l)return
   if(replayAt!==null&&ms>=replayAt+lastShot.duration)endReplay()
   const t=now(),ok=ready(),reviewing=replayAt!==null
   const frameLane=reviewing?lastShot.lane:l,time=reviewing?lastShot.at+(ms-replayAt)*.5:t
   const mask=standingPins(frameLane,time)
   if(mask!==lastMask){
     lastMask=mask
     let n=0
     for(const [i,el] of Array.from(pins.children).entries()){
       const up=!!(mask&(1<<i))
       if(up)n++
       el.classList.toggle('down',!up)
     }
     pins.setAttribute('aria-label',n+' pinos en pie')
   }
   review.hidden=!reviewing&&(!lastShot||!!l.shot||s.phase==='results')
   call.hidden=reviewing||ms>=noticeUntil||s.phase==='results'
   $('#bowl-roll').disabled=!ok;
   for(const id of ['#bowl-pos','#bowl-aim','#bowl-power','#bowl-spin'])$(id).disabled=!ok;fine.update(ok);
   const board=s.bowling.board.slice().sort((a,b)=>b.score-a.score),leader=board[0];
   const message=reviewing?'Repetición · 0,5×'+(l.done?'':' · Quedan '+Math.max(0,Math.ceil((l.deadline-t)/1000))+' s'):l.done?'Terminaste · '+(s.phase==='results'?'partida completa':(board.filter(p=>p.done).length+'/'+board.length+' jugadores listos')):l.shot?'Bola en movimiento…':('Ronda '+(l.index+1)+' · '+l.last+' · '+Math.max(0,Math.ceil((l.deadline-t)/1000))+' s'+(board.length>1?' · Líder '+leader.name+' '+leader.score:''));
   if($('#bowl-status').textContent!==message)$('#bowl-status').textContent=message
   game.draw(frameLane,time,controls,ok,reduced,mask);
 }
 window.addEventListener('keydown',e=>{if(!ready()||/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
   if(e.code==='Space'&&!e.repeat)$('#bowl-roll').click();else{const key={ArrowLeft:['bowl-aim',-.1],ArrowRight:['bowl-aim',.1],ArrowUp:['bowl-power',1],ArrowDown:['bowl-power',-1]}[e.key];if(!key)return;const el=$('#'+key[0]);el.value=Math.max(+el.min,Math.min(+el.max,+el.value+key[1]));el.dispatchEvent(new Event('input',{bubbles:true}));}e.preventDefault();},{signal:keys.signal});
 update(s);raf=requestAnimationFrame(frame);
 return {update,destroy(){disposed=true;cancelAnimationFrame(raf);fine.destroy();keys.abort();game.destroy()}}
}
