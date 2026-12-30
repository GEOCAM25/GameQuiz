import {BOWLING_MESHES} from './bowling-models.mjs'
import {BOWL_BALLS,BOWL_OIL,BOWL_THEMES,bowlPreview,simulateModernBowl,bowlingMark} from './bowling-modern.mjs'
import {studioMaterial} from './studio.mjs'
import {bindFlick,flickPanel,shotKeys} from './flick.mjs'
import {guideLight} from './studio.mjs'
import {avatarBadge} from './characters.mjs'
import {stage} from './world.mjs'
import {PIN_LAYOUT,ALL_PINS,bowlingScore,simulateBowl} from './bowling.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
import {bowlingReplay,standingPins} from './shot-tools.mjs'
export function bowlScene(canvas,settings=null){
 const w=stage(canvas,'#131a3c',true),{T,scene,camera,box,disc,orb,group}=w
 const perspective=new T.PerspectiveCamera(49,1,1,2600);
 const modern=settings?.bowlingRules===2,low=!w.webgl||Number(globalThis.navigator?.deviceMemory||8)<=4,theme=settings?.bowlingTheme||'club',palette={club:{wall:'#273044',accent:'#ef9c55',light:'#fff0bc',floor:'#292237',rail:'#ad7751'},ocean:{wall:'#173b52',accent:'#46e9dd',light:'#d5ffff',floor:'#10263b',rail:'#398a9f'},neon:{wall:'#38275b',accent:'#ff66cb',light:'#aeb5ff',floor:'#211641',rail:'#634ab5'}}[theme]||{};
 const custom=[],materials=[];const mesh=(id,color,parent,x=0,y=0,z=0,scale=1)=>{let g=custom.find(a=>a.id===id)?.geometry;if(!g){const model=BOWLING_MESHES[id][low?'low':'high'];g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(model.position,3));g.setAttribute('normal',new T.Float32BufferAttribute(model.normal,3));g.setIndex(model.index);g.computeBoundingSphere();custom.push({id,geometry:g})}let m=materials.find(a=>a.color===color)?.material;if(!m){m=studioMaterial(T,{color,roughness:id==='pin'?.28:.18,metalness:id==='ball'?.16:0});materials.push({color,material:m})}const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.setScalar(scale);parent.add(o);return o};if(modern&&low)w.setQuality(.76);
 const Z=z=>480-z;
 canvas.style.background=modern?`radial-gradient(ellipse at 50% 42%,${palette.wall},${palette.floor} 82%)`:'radial-gradient(ellipse at 50% 42%,#35385f,#10122b 82%)';
 const strip=(color,x,y,width,height,zStart,zEnd)=>{const n=Math.ceil((zEnd-zStart)/90),len=(zEnd-zStart)/n;for(let i=0;i<n;i++)box(color,x,y,Z(zStart+(i+.5)*len),width,height,len+.04)};
 // Regulation-like proportions: eighteen-meter lane, approach and pin deck.
 strip(modern?palette.floor:'#25224a',0,-28,490,22,-160,1100);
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
   strip(modern?palette.rail:'#4f4b79',sign*73,0,4,6,0,1030);if(modern&&settings.bowlingBumpers)strip('#ecb45a',sign*54,3.4,4,6,0,1030);
   strip(modern?palette.accent:'#70d9ea',sign*75,3.4,2,1,0,1030);
   strip('#af8057',sign*135,-4,106,5,0,1030);
   for(let i=0;i<12;i++)strip('#c39972',sign*135-53+i*8.8,-1,.7,1,0,1030);
   strip('#29294c',sign*218,55,12,132,-110,1070);
   for(let z=20;z<1040;z+=80)box('#514475',sign*211,35,Z(z),2,70,54);
 }
 box('#14172a',0,-5,Z(1035),150,22,60);
 box(modern?palette.wall:'#262a43',0,72,Z(1070),260,150,16);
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
     box(modern?palette.light:'#d5f5ff',side*117,139,Z(z),85,3,14)
     box(modern?palette.accent:'#ff8cbd',side*117,146,Z(z)+9,85,5,2)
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
 if(modern){for(const side of [-1,1]){box(palette.wall,side*105,12,Z(-60),46,25,115);box(palette.rail,side*105,28,Z(-60),46,5,115);for(let i=0;i<3;i++)orb(['#1cbea9','#8b6aef','#f06b85'][i],side*105,41,Z(-24-i*34),10.5,10.5,10.5);for(let z=28;z<880;z+=95)box(palette.accent,side*78,2,Z(z),7,1,20)}const edge=BOWL_OIL[settings.bowlingOil].front;for(const sign of [-1,1]){box(palette.accent,sign*44,.30,Z(edge),6,.16,14);box(palette.light,sign*45,.33,Z(edge+20),3,.16,6)}}
 const stripeMaterial=modern?studioMaterial(T,{color:'#ce3149',roughness:.30}):null;const stripeGeos=modern?[[[3.10,23.05],[3.03,23.65],[2.99,24.23],[3.03,24.76]],[[3.13,26.45],[3.18,27.10],[3.38,27.8],[3.50,28.35]]].map(profile=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),low?12:32)):[];
 const pins=PIN_LAYOUT.map(p=>{
   const g=group(p.x,0,Z(p.z))
   if(modern){mesh('pin','#fff7eb',g);for(const geo of stripeGeos)g.add(new T.Mesh(geo,stripeMaterial));return g}
   disc('#e9ecf4',0,1,0,4.7,2,4.7,g)
   orb('#f8f6ef',0,10,0,6.1,9,6.1,g)
   disc('#fffdf8',0,21,0,3.3,11,3.3,g)
   disc('#e94259',0,24,0,3.45,2,3.45,g)
   disc('#e94259',0,28,0,3.45,2,3.45,g)
   orb('#fffdf6',0,32,0,4.65,5.3,4.65,g)
   return g;
 })
 const ball=group(),rollingBall=group(0,10.5,0,ball),ballGeo=new T.SphereGeometry(1,w.webgl?28:16,w.webgl?20:12)
 const ballColor=modern?BOWL_BALLS[settings.bowlingBall].color:'#7356d8';const ballBody=modern?mesh('ball',ballColor,rollingBall,0,0,0,10.5):orb(ballColor,0,0,0,10.5,10.5,10.5,rollingBall);if(!modern)ballBody.geometry=ballGeo;
 // Finger holes and an equatorial pearl band rotate with the ball.
 for(const [x,z] of [[-3,5],[3,5],[0,9]]){
   const y=Math.sqrt(10.5**2-x*x-z*z)
   orb('#241c37',x,modern?y-.45:y,z,modern?1.22:1.25,modern?.56:1.15,1.2,rollingBall)
 }
 const trim=new T.TorusGeometry(10.46,.33,5,32)
 for(const x of [-1.5,1.5]){
   const ring=disc('#7fddff',x,0,0,1,1,1,rollingBall)
   ring.geometry=trim;ring.rotation.y=Math.PI/2
 }
 disc('#98694d',1,.4,2,11,1,11,ball)
 const dots=Array.from({length:26},(_,i)=>disc(i%4===0?'#44eff2':'#eafafa',0,.5,0,1.7,.6,1.7,scene))
 const landing=disc('#e9c84a',0,.5,0,5,1,5,scene);const sweep=modern?group(0,45,Z(1010)):null;if(sweep){box(palette.wall,0,0,0,140,7,8,sweep);box(palette.accent,0,0,5,134,3,2,sweep);sweep.visible=false}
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
   ball.visible=visible&&!lane.done;ball.position.set(bx,0,Z(bz));rollingBall.rotation.x=rolling?-(bz-12)/10.5:0;if(sweep){const progress=shot?clamp((t-(shot.readyAt-520))/520,0,1):0;sweep.visible=!!shot&&progress>0;sweep.position.y=48-Math.min(1,progress*2)*31;sweep.position.z=Z(1010-Math.max(0,(progress-.5)*2)*68)}
   rollingBall.rotation.z=rolling?-bx/10.5:0;
   for(let i=0;i<pins.length;i++){
     const g=pins[i],p=PIN_LAYOUT[i];g.visible=!!(lane.standing&(1<<i));g.rotation.set(0,0,0);
     if(!g.visible)continue;
     if(A){
       const k=3+i*4,x=A[k]+(B[k]-A[k])*u,z=A[k+1]+(B[k+1]-A[k+1])*u,fall=A[k+2]+(B[k+2]-A[k+2])*u,dir=fall>0?A[k+3]:B[k+3]
       g.position.set(x,0,Z(z));g.rotation.order='YXZ';g.rotation.y=-dir;g.rotation.x=-fall*Math.PI/2;
     }else{const pos=modern?lane.positions?.find(v=>v.id===p.id)||p:p;g.position.set(pos.x,0,Z(pos.z))}
   }
   const key=JSON.stringify([controls,ready,lane.standing])
   if(key!==lastKey){
     lastKey=key;
     const path=ready?(modern?bowlPreview(controls,settings).points:simulateBowl(lane.standing,controls).frames):[];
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
 return {draw,aim,mode(m){mode=m},destroy(){ballGeo.dispose();trim.dispose();for(const geo of stripeGeos)geo.dispose();stripeMaterial?.dispose();w.destroy();for(const o of custom)o.geometry.dispose();for(const o of materials)o.material.dispose()},webgl:w.webgl}
}
const rollText=bowlingMark;
export function bowlingView(root,initial,{send,onExit,now,reduced}){
 let s=initial,game,raf,disposed=false,busy=false,last=-Infinity,lastSeq=-1,lastLaneSeq=-1,controls={x:0,angle:0,power:.68,spin:0};const modern=s.bowling.rules===2;
 let lastShot=null,replayAt=null,lastMask=-1,noticeUntil=0,lastContact=null,look=storage.get('gq-bowl-view','lane')
 if(!['pins','lane','top'].includes(look))look='lane'
 root.innerHTML=`<section class="sports table-sport bowl-sport ${modern?'bowl-v2 bowl-theme-'+s.bowling.settings.bowlingTheme:''}">
 <header class="table-head"><button id="bowl-exit" aria-label="Salir">×</button><div><small>${avatarBadge(s.players.find(p=>p.id===s.me)?.look)} ${s.bowling.total===3?'RÁPIDO':s.bowling.total+' CUADROS'}</small><b>Bowling 3D</b></div>${modern&&s.code!=='SOLO'?'<button type="button" id="bowl-pause" aria-label="Pausar para todos">Ⅱ</button>':''}<div id="bowl-total">0 pts</div></header>
 <div class="bowl-score" id="bowl-score"></div><div class="table-view"><canvas aria-label="Pista de bowling 3D"></canvas><div id="pin-map" role="img">${PIN_LAYOUT.map(p=>`<i style="left:${50+p.x}%;bottom:${7+(p.z-900)*.98}%" ${modern?'title="Pino '+(p.id+1)+'"':''}>${modern?p.id+1:''}</i>`).join('')}</div>
 <div id="bowl-call" hidden></div><button type="button" id="bowl-review" hidden>Ver repetición</button><div id="table-result" hidden></div></div>
 <div class="table-status" id="bowl-status" role="status"></div>
 <div class="bowl-controls">
   <div class="table-cameras"><button data-bowl-view="lane" aria-pressed="true">Pista</button><button data-bowl-view="top" aria-pressed="false">Cenital</button><button data-bowl-view="pins" aria-pressed="false">Pinos</button></div>
   ${modern?`<div class="bowl-instruments"><span id="bowl-oil">${esc(BOWL_OIL[s.bowling.settings.bowlingOil].name)}</span><span id="bowl-speed">Velocidad estimada</span><span id="bowl-pocket">Bolsillo</span></div><div class="bowl-precision">${[['x','Posición','-42','42','1'],['angle','Dirección','-0.15','0.15','0.002'],['power','Fuerza','0.2','1','0.01'],['spin','Efecto','-1','1','0.02']].map(([k,label,min,max,step])=>'<label><span>'+label+' <output id="bowl-'+k+'-value"></output></span><input type="range" aria-label="'+label+'" id="bowl-'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+controls[k]+'"></label>').join('')}</div><div class="bowl-action-row"><button type="button" id="bowl-reset">Centrar</button><button type="button" id="bowl-roll">🎳 Lanzar</button></div><p class="bowl-key-hint">También apunta en la pista y desliza hacia atrás · A/D posición, ←/→ dirección, ↑/↓ fuerza, Q/E efecto, espacio LANZAR.</p>${flickPanel('Desliza para lanzar')}` :flickPanel('Tira hacia abajo y suelta')}
 </div></section>`
 const $=q=>root.querySelector(q),cv=$('canvas');game=bowlScene(cv,modern?s.bowling.settings:null)
 const lane=()=>s.bowling.lane,ready=()=>s.phase==='bowling'&&!s.pause&&!(s.introUntil>now())&&!lane().shot&&!lane().done&&!busy&&replayAt===null;
 const keys=new AbortController();let controlsKey='',readyKey=null;const controlsDisplay=()=>{if(!modern)return;const k=JSON.stringify(controls);if(k===controlsKey)return;controlsKey=k;for(const field of ['x','angle','power','spin']){const el=$('#bowl-'+field),out=$('#bowl-'+field+'-value');if(document.activeElement!==el)el.value=String(controls[field]);out.textContent=field==='x'?(controls.x===0?'Centro':Math.abs(Math.round(controls.x))+(controls.x<0?' izq.':' der.')):field==='angle'?(controls.angle*180/Math.PI).toFixed(1)+'°':field==='power'?Math.round(controls.power*100)+'%':Math.round(controls.spin*100)+'%'}const guide=bowlPreview(controls,s.bowling.settings);$('#bowl-speed').textContent=guide.speed+' km/h aprox.';$('#bowl-pocket').textContent=guide.gutter?'Canaleta prevista':guide.bounces?'Rebote previsto':Math.abs(guide.deck||0)<3?'Centro':Math.abs(guide.deck||0)<13?'Bolsillo '+(guide.deck<0?'izq.':'der.'):'Desviado';$('#bowl-pocket').classList.toggle('warn',guide.gutter);}
 $('#bowl-exit').onclick=onExit
 if($('#bowl-pause'))$('#bowl-pause').onclick=()=>send({type:'pause'}).catch(e=>toast(e.message))
 function pauseOverlay(){if(!modern)return;const button=$('#bowl-pause');if(button)button.disabled=!s.canPause||lane().done||s.phase!=='bowling'||!!s.pause;}
 function aim(a){controls.angle=clamp(a,-.149,.149)}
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
 async function roll(){
   if(!ready())return
   busy=true;Audio.sfx(modern?'bowl-roll':'stroke')
   try{await send({type:'bowling',seq:lane().seq,...controls})}catch(e){toast(e.message)}finally{busy=false}
 }
 if(modern){for(const field of ['x','angle','power','spin'])$('#bowl-'+field).addEventListener('input',e=>{if(!ready())return;controls[field]=+e.target.value;controlsDisplay()},{signal:keys.signal});$('#bowl-roll').onclick=roll;$('#bowl-reset').onclick=()=>{if(!ready())return;controls={x:0,angle:0,power:.68,spin:0};controlsDisplay()};controlsDisplay()}
 let base
 function preview({dx,dy,power,spin},a){
   if(base?.a!==a)base={a,...controls}
   if(Math.abs(dx)>Math.abs(dy)*1.25){
     controls.x=clamp(base.x+dx*125/cv.clientWidth,-42,42)
     aim(base.angle);controls.spin=0
   }else if(dy>0){
     controls.x=base.x
     aim(base.angle+clamp(-dx/Math.max(40,dy),-1,1)*.089)
     controls.spin=spin;controls.power=Math.max(.2,power)
   }
 }
 bindFlick(cv,root,{ready,signal:keys.signal,move:preview,
  tap:e=>{const a=game.aim(e,controls.x);if(a!==null)aim(a)},
  release:(f,a)=>{preview(f,a);if(f.shot&&f.dy>=20)roll()}})
 function update(state){
   s=state;const b=s.bowling,l=b.lane;if(!l)return;
   if(lastSeq!==b.seq){
     lastSeq=b.seq;const result=bowlingScore(l.frames,b.total);$('#bowl-total').textContent=result.score+' pts';if(modern){const pending=l.frames.some((f,i)=>f.length>0&&result.values[i]===null);$('#bowl-total').classList.toggle('pending',pending);$('#bowl-total').title=pending?'Puntos confirmados; faltan lanzamientos para calcular bonos de strike o spare.':'Puntos confirmados';$('#bowl-total').setAttribute('aria-label',result.score+' puntos confirmados'+(pending?', hay bonificaciones pendientes':''))}
     $('#bowl-score').innerHTML=l.frames.map((f,i)=>`<div class="${l.index===i&&!l.done?'current':''}"><small>${i+1}</small><span>${[0,1,2].slice(0,i===l.total-1?3:2).map(j=>`<b>${rollText(f,j)}</b>`).join('')}</span><strong ${modern&&f.length&&result.values[i]===null?'title="Bonificación pendiente" aria-label="Bonificación pendiente"':''}>${result.values[i]??'—'}</strong></div>`).join('');
     if(lastLaneSeq!==l.seq){
       if(replayAt!==null)endReplay()
       if(l.shot){
         if(!modern)controls.angle=controls.spin=0;lastShot=bowlingReplay(l);noticeUntil=0
       }else if(modern&&l.lastReplay&&(!lastShot||lastShot.lane.shot.at!==l.lastReplay.at)){
         const r=l.lastReplay,shot=simulateModernBowl(r.standing,r.controls,s.bowling.settings,true,r.positions);lastShot=bowlingReplay({shot:{...shot,at:r.at,readyAt:r.readyAt},standing:r.standing,positions:r.positions,done:false})
       }else if(lastLaneSeq>=0&&lastShot&&!l.last.startsWith('Tiempo agotado')){
         const special=l.last.includes('STRIKE')||l.last.includes('SPARE')
         const count=lastShot.lane.shot.knocked||0;Audio.sfx(modern?(l.last.includes('STRIKE')?'bowl-strike':l.last.includes('SPARE')?'bowl-spare':l.last.includes('SPLIT')?'bowl-split':l.last.includes('Canaleta')?'bowl-gutter':count?'bowl-pins':'bowl-miss'):(special||count>=8?'hole':count?'correct':'wrong'))
         call.textContent=l.last
         call.classList.toggle('special',special)
         noticeUntil=performance.now()+1450
       }else if(!modern||!l.lastReplay)lastShot=null
       lastLaneSeq=l.seq
     }
   }
   if(s.phase==='results'){
     const result=$('#table-result'),board=[...b.board].sort((a,b)=>Number(!!a.retired)-Number(!!b.retired)||b.score-a.score);
     if(!result.firstElementChild){
       if(replayAt!==null)endReplay()
       result.hidden=false;if(modern){result.setAttribute('role','dialog');result.setAttribute('aria-modal','true');result.setAttribute('aria-label','Resultados de Bowling');result.tabIndex=-1;for(const el of root.querySelectorAll('.table-head,.bowl-score,.table-status,.bowl-controls'))el.inert=true;}const mine=board.find(p=>p.id===s.me),target=modern&&s.code==='SOLO'?s.settings.target:null,challenge=Number.isInteger(target)&&target>=0?((mine?.score||0)>target?'¡Reto superado!':(mine?.score||0)===target?'¡Igualaste la marca!':'¡A por la revancha!'):null,outcome=b.outcome,won=modern&&outcome?.competitive&&!outcome.tied&&outcome.winners.includes(s.me),tied=modern&&outcome?.competitive&&outcome.tied;
       result.innerHTML=`<section><h2>${modern?(challenge|| (won?'🏆 ¡Primer lugar!':tied?'¡Empate en la cima!':'¡Partida completa!')):(board.length===1?'¡Partida completa!':board[0]?.score===board[1]?.score?'¡Empate en la cima!':board[0]?.id===s.me?'¡Primer lugar!':'Bowling terminado')}</h2><p><b>${mine?.score??0} puntos</b>${challenge?' · Marca: '+target+' pts':''}</p>${modern?'<div class="bowl-result-stats"><span>🎳 '+l.stats.strikes+' strike'+(l.stats.strikes===1?'':'s')+'</span><span>'+l.stats.spares+' spare'+(l.stats.spares===1?'':'s')+'</span><span>'+l.stats.gutters+' canaleta'+(l.stats.gutters===1?'':'s')+'</span><span>'+l.stats.maxSpeed+' km/h máx.</span><span>'+l.stats.splitMade+' splits convertidos</span><span>'+l.stats.timeouts+' agotados</span></div>':''}<ol>${board.slice(0,10).map(p=>`<li>${p.cpu?'🤖':avatarBadge(s.players.find(x=>x.id===p.id)?.look)} ${esc(p.name)} · ${p.score} pts${p.retired?' · Retirado':''}</li>`).join('')}</ol>${s.code==='SOLO'||s.hostId===s.me?'<button id="bowl-replay" class="btn btn-primary">Revancha</button>':'<p>Esperando al anfitrión…</p>'}${lastShot?'<button id="review-last" class="btn btn-outline">Ver último lanzamiento</button>':''}<button type="button" class="btn btn-outline" ${modern&&s.code==='SOLO'?'data-action="dare"':'data-dare="bowling"'}>${modern&&s.code==='SOLO'?'Compartir marca':'Compartir juego'}</button><button id="bowl-back"  class="btn btn-outline">Salir</button></section>`;
       if($('#review-last'))$('#review-last').onclick=()=>review.click()
       $('#bowl-back').onclick=onExit;if($('#bowl-replay'))$('#bowl-replay').onclick=()=>send({type:'replay'}).catch(e=>toast(e.message))
     }
   }
 }
 function frame(ms){
   if(disposed)return;raf=requestAnimationFrame(frame);if(document.hidden||ms-last<(game.webgl?16:45))return;last=ms;
   const l=lane();if(!l)return
   if(replayAt!==null&&ms>=replayAt+lastShot.duration)endReplay()
   const wall=now(),t=s.pause?.at??wall,ok=ready(),reviewing=replayAt!==null;pauseOverlay(wall);if(modern){controlsDisplay();if(ok!==readyKey){readyKey=ok;for(const el of root.querySelectorAll('.bowl-precision input,#bowl-roll,#bowl-reset'))el.disabled=!ok}}
   const frameLane=reviewing?lastShot.lane:l,time=reviewing?lastShot.at+(ms-replayAt)*.5:t
   const mask=standingPins(frameLane,time);if(modern&&!reviewing&&l.shot?.first&&lastContact!==l.seq&&t>=l.shot.at+Math.round(l.shot.first.frame*1000/120)){lastContact=l.seq;Audio.sfx('bowl-pins')}
   if(mask!==lastMask){
     lastMask=mask
     let n=0
     for(const [i,el] of Array.from(pins.children).entries()){
       const up=!!(mask&(1<<i))
       if(up)n++
       el.classList.toggle('down',!up)
     }
     pins.setAttribute('aria-label',n+(n===1?' pino en pie':' pinos en pie'))
   }
   review.hidden=!reviewing&&(!lastShot||!!l.shot||s.phase==='results')
   call.hidden=reviewing||ms>=noticeUntil||s.phase==='results'
   const board=s.bowling.board.slice().sort((a,b)=>b.score-a.score),leader=board[0];
   const message=reviewing?'Repetición · 0,5×'+(l.done?'':' · Quedan '+Math.max(0,Math.ceil((l.deadline-t)/1000))+' s'):l.done?'Terminaste · '+(s.phase==='results'?'partida completa':(board.filter(p=>p.done||p.retired).length+'/'+board.length+' pistas terminadas')):l.shot?'Bola en movimiento…':('Ronda '+(l.index+1)+' · '+(l.index===0&&!l.frames[0]?.length?(modern?'Alinea y lanza · o desliza':'Desliza de lado para colocar la bola'):l.last)+' · '+Math.max(0,Math.ceil((l.deadline-t)/1000))+' s'+(board.length>1?' · Líder '+leader.name+' '+leader.score:''));
   if($('#bowl-status').textContent!==message)$('#bowl-status').textContent=message
   game.draw(frameLane,time,controls,ok,reduced,mask);
 }
 window.addEventListener('keydown',e=>{if(!ready())return;if(modern&&!/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')&&!document.querySelector('dialog[open]')){if(e.code==='KeyA'||e.code==='KeyD'){controls.x=clamp(controls.x+(e.code==='KeyA'?-2:2),-42,42);e.preventDefault();return}if(e.code==='KeyQ'||e.code==='KeyE'){controls.spin=clamp(controls.spin+(e.code==='KeyQ'?-.06:.06),-1,1);e.preventDefault();return}}shotKeys(e,roll,d=>aim(controls.angle+d*.002),d=>controls.power=clamp(controls.power+d,.2,1))},{signal:keys.signal})
 update(s);raf=requestAnimationFrame(frame);
 return {update,destroy(){disposed=true;cancelAnimationFrame(raf);keys.abort();game.destroy()}}
}
