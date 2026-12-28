import {poolGuide} from './shot-tools.mjs'
import {precisionField,bindPrecision,cueStrike} from './precision.mjs'
import {guideLight} from './studio.mjs'
import {avatarBadge} from './characters.mjs'
import {stage} from './world.mjs'
import {POOL_W,POOL_H,POOL_R,POOL_POCKETS,legalCue} from './pool.mjs'
import {esc,toast} from './ui.mjs'
import {Audio} from './audio.mjs'
const colors=['#fffdf2','#ffe035','#325ad8','#e44745','#8955bd','#f98b29','#25a96e','#9b3434','#18202a','#ffe035','#325ad8','#e44745','#8955bd','#f98b29','#25a96e','#9b3434'];
const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function poolScene(canvas,labels,state){
 const w=stage(canvas,'#171917',true),{T,camera,scene,box,disc,orb,group}=w;
 canvas.style.background='radial-gradient(ellipse at 50% 43%,#35342d 0%,#1a201d 67%,#101513 100%)';
 const map=(x,y)=>[x-POOL_W/2,y-POOL_H/2],r=POOL_R;
 const ballGeo=new T.SphereGeometry(1,w.webgl?32:20,w.webgl?22:14);
 const stripeGeo=new T.SphereGeometry(1,w.webgl?32:20,w.webgl?14:8,0,Math.PI*2,Math.PI*.29,Math.PI*.42);
 const stripeCapA=new T.SphereGeometry(1,w.webgl?32:20,w.webgl?8:5,0,Math.PI*2,0,Math.PI*.29);
 const stripeCapB=new T.SphereGeometry(1,w.webgl?32:20,w.webgl?8:5,0,Math.PI*2,Math.PI*.71,Math.PI*.29);
 const ringGeo=new T.TorusGeometry(1,.13,w.webgl?9:5,w.webgl?32:18);
 const rail='#084b3a',felt='#17684f';
 // Dark fitted club flooring, a perimeter rug and layered walnut cabinet.
 // Wide planks avoid a bright void as the camera orbits.
 box('#211e1a',0,-151,0,4000,8,3500);
 for(let i=-9;i<=9;i++){
   const z=i*136,shade=['#352a22','#31271f','#3d2f25','#392d24'][((i%4)+4)%4];
   box(shade,0,-146,z,3000,2,134);
   for(let j=-2;j<=2;j++)box('#231d17',j*460+(i%2)*230,-144.7,z,2,.5,132);
 }
 box('#0f1e1a',0,-142,0,1352,5,822);
 box('#71664c',0,-138.5,0,1308,2,778);
 box('#182f28',0,-136.7,0,1294,2,764);
 box('#253a30',0,-135.1,0,1266,1,736);
 // Thick supporting cabinet, inset rosewood panels, tapered metal-capped feet.
 box('#260f0b',0,-76,0,1068,64,574);
 box('#47291d',0,-64,0,1076,48,580);
 box('#86533a',0,-38,0,1092,9,594);
 box('#291810',0,-31,0,1098,5,600);
 box('#6e402b',0,-19,0,1102,22,600);
 box('#af8150',0,-7,0,1106,3,604);
 box('#083c2b',0,-5,0,1000,10,500);
 box(felt,0,.15,0,1000,.28,500);
 for(let i=0;i<42;i++){
   const x=-500+(i+.5)*1000/42;
   box(i%2?'#176950':'#16674e',x,.35,0,1000/42-.15,.10,498);
 }
 // Cloth perimeter seams and discreet head/foot spots.
 for(const side of [-1,1]){
   box('#104f3b',0,.59,side*240,998,.32,1.2);
   box('#104f3b',side*490,.59,0,1.2,.32,498);
   disc('#5f9978',side*250,.65,0,3.2,.45,3.2);
   disc('#0d4936',side*250,.91,0,1.7,.40,1.7);
 }
 for(const side of [-1,1]){
   // Rail sections stop at pocket mouths; the leather mouth and gold trim sit flush.
   for(const cx of [-250,250]){
     box('#41251a',cx,8,side*278,441,29,48);
     box('#925833',cx,22,side*279,441,7,46);
     box('#bb8650',cx,26,side*290,440,2,7);
     box('#5a3521',cx,27.2,side*284,438,1,1.4);
     box('#74482c',cx,27.4,side*277,436,1,1.5);
     box('#e0b56f',cx,25.2,side*300,440,2.3,2.5);
     box('#0e3627',cx,8,side*256,440,15,22);
     box(rail,cx,15,side*255,440,17,18);
     box('#26775c',cx,24,side*255,437,2.5,12);
     box('#073827',cx,8,side*246,435,7,5);
     // Grain and polished brass sights, restrained enough not to compete with balls.
     for(let j=-2;j<=2;j++)box(j%2?'#8b5634':'#a96d41',cx,26.4,side*(279+j*2.2),434,.35,.45);
   }
   box('#41251a',side*528,8,0,49,29,438);
   box('#955f37',side*529,22,0,48,7,438);
   box('#b47c49',side*543,26,0,7,2,435);
   box('#e0b56f',side*551,25.2,0,2.4,2.3,435);
   box(rail,side*506,15,0,18,17,438);
   box('#26775c',side*506,24,0,12,2.5,435);
   box('#073827',side*496,8,0,5,7,433);
   for(let j=-2;j<=2;j++)box(j%2?'#8b5634':'#ad7142',side*(529+j*2.2),26.4,0,.45,.35,432);
   for(let i=-3;i<=3;i++)if(i!==0){
     const brass=box('#be9a65',i*125,27,side*281,10,1.1,10);brass.rotation.y=Math.PI/4;
     const pearl=box('#f7edc8',i*125,27.8,side*281,6.5,.8,6.5);pearl.rotation.y=Math.PI/4;
   }
   for(const z of [-140,0,140]){
     const brass=box('#be9a65',side*531,27,z,10,1.1,10);brass.rotation.y=Math.PI/4;
     const pearl=box('#f7edc8',side*531,27.8,z,6.5,.8,6.5);pearl.rotation.y=Math.PI/4;
   }
   box('#91663f',0,-56,side*292,990,4,3);
   box('#56301d',0,-61,side*293,968,24,2);
   box('#bd9360',0,-77,side*292,990,2,3);
   for(const x of [-363,-122,122,363]){
     box('#3a2118',x,-61,side*295,220,20,4);
     box('#72482e',x,-61,side*298,208,16,2);
   }
   for(const z of [-200,200]){
     box('#281810',side*430,-116,z,50,54,54);
     box('#603e27',side*430,-106,z,58,65,62);
     box('#b99460',side*430,-137,z,60,7,63);
   }
 }
 // Pocket throat: dark leather and a narrow golden edge; mesh ring adds depth.
 for(const [x,y] of POOL_POCKETS){
   const [px,pz]=map(x,y);
   disc('#241b16',px,1.2,pz,31,5,31);
   disc('#9a7650',px,5,pz,28.8,3,28.8);
   disc('#2a1c13',px,7,pz,26.8,3,26.8);
   disc('#080e0d',px,9,pz,24.9,3,24.9);
   const ring=disc('#4f3424',px,7,pz,1,1,1);
   ring.geometry=ringGeo;ring.rotation.x=-Math.PI/2;ring.scale.set(28.4,28.4,6.5)
 }
 const objects=state.pool.balls.map(b=>{
   const g=group(),tone=colors[b.id],body=group(0,r,0,g);
   disc('#104132',2,.6,3,r*1.06,.50,r*1.06,g);
   // Nonoverlapping spherical panels prevent z-fighting between the band and caps.
   let stripe
   if(b.id>8){
     stripe=group(0,0,0,body);stripe.rotation.y=(b.id-8)*.31;
     for(const [geo,col] of [[stripeCapA,'#f8f4dd'],[stripeGeo,tone],[stripeCapB,'#f8f4dd']]){
       const panel=orb(col,0,0,0,r,r,r,stripe);panel.geometry=geo;panel.rotation.z=Math.PI/2;panel.material.roughness=.28;
     }
   }else{const ball=orb(tone,0,0,0,r,r,r,body);ball.geometry=ballGeo;ball.material.roughness=.28;}
   // One soft specular highlight, kept deliberately tiny to preserve ball colour.
   const highlight=orb('#fff9e6',-r*.27,r*.88,r*.30,r*.16,r*.08,r*.14,body);
   const label=document.createElement('span');label.className='pool-number';label.textContent=b.id||'';labels.append(label);
   label.title=b.id?'Bola '+b.id:'Blanca';
   return {id:b.id,g,label,stripe}
 })
 const dots=Array.from({length:36},(_,i)=>disc(i%4===0?'#f5cd67':'#f7f3d8',0,1,0,2.4,1.1,2.4,scene))
 const ghost=disc('#f5ce74',0,1,0,POOL_R,1,POOL_R,scene);const objectDots=Array.from({length:11},()=>disc('#79d4b5',0,1,0,2.5,1,2.5,scene))
 const flag=labels.closest(".pool-sport").querySelector('#pool-contact')
 const axis=new T.Vector3()
 const cue=group();
 box('#d6bd88',-67,13,0,136,5,5,cue);box('#623a24',-108,13,0,54,7,7,cue);
 box('#2b2922',-111,13,0,31,7.5,7.5,cue);
 for(const x of [-128,-90,-85])box('#c8a25b',x,13,0,2,7.8,7.8,cue);
 box('#eee4c6',-4,13,0,7,5,5,cue);box('#4e8d7e',.3,13,0,2.2,5,5,cue);
 w.batch()
 let mode='top',yaw=0,aspect=1;
 function configure(){
   aspect=Math.max(.25,canvas.clientWidth/Math.max(1,canvas.clientHeight));
   const top=mode==='top',rot=yaw+(aspect<1?Math.PI/2:0)+(top?0:-.19);
   camera.up.set(top?Math.sin(rot):0,top?0:1,top?-Math.cos(rot):0);
   camera.position.set(top?0:Math.sin(rot)*930,top?1100:650,top?0:Math.cos(rot)*930);
   camera.lookAt(0,top?0:-25,0);camera.updateMatrixWorld(true);
   let hw=0,hh=0;
   for(const x of [-558,558])for(const z of [-307,307])for(const y of top?[0,35]:[-104,35]){
     const v=new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
     hw=Math.max(hw,Math.abs(v.x));hh=Math.max(hh,Math.abs(v.y))
   }
   const h=Math.max(hh,hw/aspect)*(top?1.035:1.045);
   camera.left=-h*aspect;camera.right=h*aspect;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix()
 }
 function position(event){
   const r=canvas.getBoundingClientRect(),ray=new T.Raycaster(),v=new T.Vector3();
   ray.setFromCamera({x:2*(event.clientX-r.left)/r.width-1,y:1-2*(event.clientY-r.top)/r.height},camera)
   if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v))return null;
   const x=v.x+500,y=v.z+250;
   return x>=0&&x<=1000&&y>=0&&y<=500?{x,y}:null
 }
 function draw(g,t,angle,power,canAim,reduced){
   const shot=g.shot,interpolate=shot?.frames?.length&&t<shot.readyAt;
   let f=0,u=0;
   if(interpolate){const q=clamp((t-shot.at)/(shot.readyAt-shot.at),0,1)*(shot.frames.length-1);f=Math.floor(q);u=q-f}
   configure();
   for(const [i,o] of objects.entries()){
     const b=g.balls.find(b=>b.id===o.id),A=interpolate?shot.frames[f][i]:null,B=interpolate?shot.frames[Math.min(f+1,shot.frames.length-1)][i]:null;
     const visible=interpolate?!!A:!b.down;let x=b.x,y=b.y;
     if(A){x=A[0]+((B?.[0]??A[0])-A[0])*u;y=A[1]+((B?.[1]??A[1])-A[1])*u;}
     const [px,pz]=map(x,y)
     if(o.stripe&&A&&!reduced&&o.shotAt===shot.at){
       const vx=px-o.g.position.x,vz=pz-o.g.position.z,d=Math.hypot(vx,vz)
       if(d>.01)o.stripe.rotateOnWorldAxis(axis.set(vz/d,0,-vx/d),d/r)
     }
     if(o.g.visible&&!visible&&interpolate&&o.id&&o.shotAt===shot.at)Audio.sfx('hole')
     o.shotAt=interpolate?shot.at:null
     const sink=A&&!B&&!reduced?u:0
     o.g.visible=visible;o.g.position.set(px,-sink*12,pz)
     o.g.scale.setScalar(1-.64*sink)
     o.label.hidden=!visible||o.id===0;
     if(visible&&o.id!==0){
       const v=new T.Vector3(px,POOL_R*1.92,pz).project(camera);
       const d=2*POOL_R*canvas.clientHeight/(camera.top-camera.bottom);
       o.label.style.left=(v.x+1)*50+'%';o.label.style.top=(1-v.y)*50+'%';
       // Scale the spot to the actual projected ball; never hide the coloured shell.
       o.label.style.setProperty('--number-size',clamp(d*.59,4.2,13)+'px');
       o.label.style.setProperty('--number-font',clamp(d*.48,4,11)+'px');
     }
   }
   const b=g.balls[0],dx=Math.cos(angle),dy=Math.sin(angle),[x,z]=map(b.x,b.y);
   const {length,target,legal,kind,outgoing}=canAim?poolGuide(g,angle,power):{length:0}
   flag.hidden=!canAim
   if(canAim){
     const key=kind+':'+(target?.id||0)+':'+legal
     if(flag.dataset.key!==key){
       flag.dataset.key=key
       flag.classList.toggle('warning',legal===false||kind==='pocket')
       flag.style.setProperty('--ball',colors[target?.id||0])
       flag.innerHTML=target?`<b class="${target.id>8?'striped':''}"><i>${target.id}</i></b>${legal?'Primer contacto':'Grupo incorrecto'}`:
          kind==='rail'?'Banda':kind==='pocket'?'Riesgo de blanca':'Falta potencia'
     }
   }
   for(const [i,d] of dots.entries()){
     const l=(i+1)*Math.max(13,length/(dots.length+1))
     d.visible=canAim&&l<length;d.position.set(x+dx*l,1,z+dy*l)
   }
   guideLight(dots,t,2.4,reduced)
   ghost.visible=canAim&&length>2;ghost.position.set(x+dx*length,1,z+dy*length)
   for(const [i,dot] of objectDots.entries()){
     dot.visible=false;
     if(!canAim||!target)continue;
     const l=(i+1)*16
     if(l>=outgoing.length)continue
     const px=target.x+outgoing.dx*l,py=target.y+outgoing.dy*l
     dot.visible=true;dot.position.set(px-500,1,py-250)
   }
   const strike=!reduced&&interpolate?cueStrike(shot.frames,t,shot.at):null;
   cue.visible=canAim||!!strike;
   if(strike){const [sx,sz]=map(strike.x,strike.z);cue.rotation.y=-strike.angle;const d=POOL_R+9-strike.travel;cue.position.set(sx-Math.cos(strike.angle)*d,0,sz-Math.sin(strike.angle)*d);}
   else{cue.rotation.y=-angle;cue.position.set(x-dx*(POOL_R+9+power*24),0,z-dy*(POOL_R+9+power*24));}
   w.draw(null,camera)
 }
 return {draw,position,mode(m){mode=m;yaw=0},orbit(dx){yaw+=dx*.01},reset(){yaw=0},destroy(){ballGeo.dispose();stripeGeo.dispose();stripeCapA.dispose();stripeCapB.dispose();ringGeo.dispose();w.destroy()},webgl:w.webgl}
}
export function poolView(root,initial,{send,onExit,now,reduced}){
 let s=initial,game,angle=0,power=.95,placing=false,busy=false,raf,stopped=false,last=-Infinity,lastSeq=-1,previousShot=null,noticeTimer=null;
 root.innerHTML=`<section class="sports table-sport pool-sport">
   <header class="table-head"><button id="table-exit" aria-label="Salir">×</button><div><small>POOL CLUB · ${s.pool.variant==='quick'?'RÁPIDO':'BOLA 8'}</small><b>Pool 3D</b></div><div id="pool-contact" hidden></div><div id="table-clock"></div></header>
   <div id="table-score" class="table-score"></div>
   <div class="table-view"><canvas aria-label="Mesa de pool 3D"></canvas><div class="pool-numbers"></div><div id="pool-notice" class="sports-shot-notice" role="status" hidden></div><div id="table-result" hidden></div></div>
   <div class="table-status" id="table-status" role="status"></div>
   <div class="table-controls"><div class="table-cameras"><button data-view="top" aria-pressed="true">Cenital</button><button data-view="side" aria-pressed="false">3D</button><button id="turn-left" aria-label="Girar cámara">↺</button><button id="turn-right" aria-label="Girar cámara a la derecha">↻</button><button id="pool-reset" aria-label="Centrar cámara" title="Centrar cámara">◎</button><button id="pool-place" hidden>Colocar blanca</button><button id="pool-help" aria-label="Cómo jugar">?</button></div>
   ${precisionField({name:"Dirección",id:"table-direction",output:"table-angle",min:-180,max:180,step:0.2,value:0,text:"0°",wrap:true})}
   ${precisionField({name:"Potencia",id:"table-power",output:"table-power-label",min:4,max:100,step:1,value:95,text:"95%"})}
   <button id="table-shoot" class="btn btn-primary">Golpear</button></div>
 </section>`;
 const $=q=>root.querySelector(q),cv=$('canvas'),keys=new AbortController();
 game=poolScene(cv,$('.pool-numbers'),s);
 const turn=()=>s.pool.ids[s.pool.turn]===s.me&&s.phase==='pool'&&!s.pool.shot&&!busy;
 const fine=bindPrecision(root,()=>turn()&&!placing);
 const name=id=>id==='pool-bot'?'Máquina':s.players.find(p=>p.id===id)?.name||'Rival';
 const aim=v=>{angle=Math.atan2(Math.sin(v),Math.cos(v));const degrees=Math.round(angle/rad*10)/10;$('#table-direction').value=degrees;$('#table-angle').textContent=degrees.toLocaleString('es-CL')+'°'};
 const submit=async a=>{if(!turn())return;busy=true;try{await send({type:'pool',seq:s.pool.seq,...a})}catch(e){toast(e.message)}finally{busy=false}};
 $('#table-exit').onclick=onExit;
 $('#table-direction').oninput=e=>aim(+e.target.value*rad);
 $('#table-power').oninput=e=>{power=+e.target.value/100;$('#table-power-label').textContent=e.target.value+'%'};
 $('#table-shoot').onclick=()=>{placing=false;Audio.sfx('stroke');submit({kind:'shoot',angle,power})};
 $('#pool-help').onclick=()=>{toast(s.pool.variant==='quick'?'Emboca 4 de 7 bolas para ganar. Evita la blanca. Si embocas sin falta, repites turno.':'Bola 8: después de romper, emboca una lisa o rayada para elegir grupo. Mete las 7 de tu grupo y después la negra. Falta: bola en mano.');};
 $('#pool-place').onclick=()=>{placing=!placing;$('#pool-place').textContent=placing?'Cancelar':'Colocar blanca'};
 root.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>{game.mode(btn.dataset.view);root.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))});
 $('#turn-left').onclick=()=>game.orbit(-32);$('#turn-right').onclick=()=>game.orbit(32);$('#pool-reset').onclick=()=>game.reset();
 let gesture;
 cv.onpointerdown=e=>{if(gesture||e.button!==0)return;cv.setPointerCapture(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,drag:false}};
 cv.onpointermove=e=>{if(gesture?.id!==e.pointerId)return;if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8)gesture.drag=true;if(gesture.drag){game.orbit(e.clientX-gesture.last);gesture.last=e.clientX}};
 cv.onpointerup=e=>{
   if(gesture?.id!==e.pointerId)return;const tap=!gesture.drag;gesture=null;
   if(!tap||!turn())return;const p=game.position(e);if(!p)return;
   if(placing){if(!legalCue(s.pool.balls,p.x,p.y)){toast('Ese espacio está ocupado.');return}placing=false;$('#pool-place').textContent='Colocar blanca';submit({kind:'place',...p});return}
   const b=s.pool.balls[0];if(Math.hypot(p.x-b.x,p.y-b.y)>5)aim(Math.atan2(p.y-b.y,p.x-b.x))
 };
 cv.onpointercancel=cv.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)gesture=null};
 window.addEventListener('keydown',e=>{if(/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;if(e.key==='ArrowLeft'){if(turn())aim(angle-.2*rad);}else if(e.key==='ArrowRight'){if(turn())aim(angle+.2*rad);}else if(e.key==='ArrowUp'||e.key==='ArrowDown'){const el=$('#table-power');if(turn()){el.value=Math.max(4,Math.min(100,+el.value+(e.key==='ArrowUp'?1:-1)));el.dispatchEvent(new Event('input',{bubbles:true}));}}else if(e.code==='Space'&&!e.repeat)$('#table-shoot').click();else return;e.preventDefault()},{signal:keys.signal});
 function update(state){
   s=state;const g=s.pool;
   if(lastSeq!==g.seq){
     lastSeq=g.seq;placing=false;$('#pool-place').textContent='Colocar blanca';
     $('#table-score').innerHTML=g.ids.map((id,i)=>{
       const group=g.groups[i],ids=g.variant==='quick'?[]:group==='solids'?[1,2,3,4,5,6,7]:group==='stripes'?[9,10,11,12,13,14,15]:[];
       const tray=ids.length?ids.map(n=>'<i aria-label="Bola '+n+'" class="pool-score-ball '+(n>8?'stripe ':'')+(g.balls.find(b=>b.id===n)?.down?'potted':'')+'" style="--ball:'+colors[n]+'"></i>').join(''):'<i class="pool-score-ball neutral"></i>';
       return '<div class="'+(g.turn===i?'active':'')+'"><div class="pool-player-name"><b>'+avatarBadge(s.players.find(p=>p.id===id)?.look||{character:'c9'})+esc(name(id))+'</b><strong>'+g.points[i]+'<small>/'+(g.variant==='normal'?7:4)+'</small></strong></div><div class="pool-player-detail"><span>'+(g.variant==='normal'?(group==='solids'?'Lisas':group==='stripes'?'Rayadas':'Mesa abierta'):'Rápido')+'</span><div class="pool-score-tray">'+tray+'</div></div></div>';
     }).join('');
     if(g.shot)previousShot=g.shot;
     else if(previousShot){const potted=(previousShot.potted||[]).filter(n=>n!==0);const scratched=(previousShot.potted||[]).includes(0),el=$('#pool-notice');clearTimeout(noticeTimer);
       if(potted.length||scratched){el.textContent=scratched?'Falta · bola blanca':potted.length===1?'¡Bola embocada!':'¡'+potted.length+' bolas embocadas!';el.dataset.tone=scratched?'bad':'good';el.hidden=false;Audio.sfx(scratched?'wrong':'hole');noticeTimer=setTimeout(()=>el.hidden=true,1700);}previousShot=null;}
     if(g.shots===1&&!g.shot&&power===.95){power=.55;$('#table-power').value=55;$('#table-power-label').textContent='55%'}
   }
   if(s.phase==='results'){
     const el=$('#table-result');
     if(el.hidden){el.hidden=false;el.innerHTML=`<section><h2>${g.winner===-1?'Empate':g.ids[g.winner]===s.me?'¡Ganaste!':'Ganó '+esc(name(g.ids[g.winner]))}</h2><p>${esc(g.reason)}</p><p>${g.shots} tiros</p>${s.code==='SOLO'||s.hostId===s.me?'<button id="table-replay" class="btn btn-primary">Revancha</button>':'<p>Esperando al anfitrión…</p>'}<button type="button" class="btn btn-outline" data-dare="pool">Compartir juego</button><button id="table-back" class="btn btn-outline">Salir</button></section>`;$('#table-back').onclick=onExit;if($('#table-replay'))$('#table-replay').onclick=()=>send({type:'replay'}).catch(e=>toast(e.message))}
   }
 }
 function frame(ms){
   if(stopped)return;raf=requestAnimationFrame(frame);if(document.hidden||ms-last<(game.webgl?16:50))return;last=ms;
   const g=s.pool,t=now(),mine=turn();$('#table-clock').textContent=s.phase==='results'?'✓':g.shot?'●':Math.max(0,Math.ceil((s.deadline-t)/1000))+' s';
   $('#table-status').textContent=s.phase==='results'?g.reason:g.shot?'Bolas en movimiento…':placing?'Toca un lugar libre de la mesa':(mine?'Tu turno · ':name(g.ids[g.turn])+' · ')+g.reason;
   $('#table-shoot').disabled=!mine||placing;$('#pool-place').hidden=!mine||!g.ballInHand;$('#table-direction').disabled=!mine;$('#table-power').disabled=!mine;fine.update(mine&&!placing);
   game.draw(g,t,angle,power,mine&&!placing,reduced);
 }
 update(s);raf=requestAnimationFrame(frame);
 return {update,destroy(){stopped=true;cancelAnimationFrame(raf);keys.abort();fine.destroy();clearTimeout(noticeTimer);game.destroy()}}
}
