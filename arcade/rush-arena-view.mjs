// Three.js arena presentation with an isometric canvas fallback. The view
// interpolates only visual positions. All moves and scores remain server-side.
import {avatarThumbnail,characterFor} from './characters.mjs'
import {createAvatarFactory} from './avatar-model.mjs'
import {esc} from './ui.mjs'

const CONFIG={
 bomb:{title:'La bomba loca',icon:'💣',sub:'Pasa la bomba al acercarte. Escapa antes de que estalle.',theme:'bomb',special:'Pasar / Turbo',status:'¡Aléjate!',accent:'#f87b63'},
 crown:{title:'Roba la corona',icon:'👑',sub:'Acércate al rey para quitarle la corona. Más tiempo = más puntos.',theme:'crown',special:'Robar / Turbo',status:'¡Atrapa al rey!',accent:'#f8c545'},
 floor:{title:'Piso que desaparece',icon:'⚡',sub:'Las baldosas se rompen tras pisarlas. Corre o salta sobre los huecos.',theme:'floor',special:'Saltar',status:'¡No te detengas!',accent:'#53d9d2'}
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const directions={ArrowUp:[-1,-1],ArrowDown:[1,1],ArrowLeft:[-1,1],ArrowRight:[1,-1],w:[-1,-1],s:[1,1],a:[-1,1],d:[1,-1]};
const PALETTE=['#74e3b8','#fdcb71','#a698fb','#ff8a8f','#6fcaff','#f7a4dc','#78deea','#eccc7a','#a2d16c','#d0e4f9'];
const describe=(g,p)=>{
 if(!p)return'';
 if(p.eliminated)return 'Eliminado · puedes mirar a tus amigos';
 if(g.mode==='bomb')return g.holder===p.id?'¡TIENES LA BOMBA! Acércate a alguien.':'¡Corre! Aléjate de la bomba.';
 if(g.mode==='crown')return g.holder===p.id?'¡ERES EL REY! Escapa de todos.':'¡Roba la corona acercándote al rey!';
 return '¡Sigue en movimiento! Salta sobre las baldosas rojas.';
};

export function arenaRushView(root,g,{id,send,now=Date.now,reduced=false}={}){
 let state=g,destroyed=false,raf=0,frameAt=0,sendBusy=false,sendAgain=false,lastSend=0,lastSignature='',specialBusy=false,seenEvent=0,gesture=null;
 const cfg=CONFIG[g.mode];
 root.innerHTML='<section class="arush arush-'+cfg.theme+'"><div class="arush-info"><div class="arush-icon">'+cfg.icon+'</div><div><strong>'+cfg.title+'</strong><p>'+cfg.sub+'</p></div><div class="arush-badge" role="status"></div></div><div class="arush-stage"><div class="arush-render" role="img" aria-label="Arena de juego"></div><div class="arush-labels" aria-hidden="true"></div><div class="arush-notice" role="status"></div><div class="arush-flash" aria-hidden="true"></div><div class="arush-stage-badge"></div></div><div class="arush-leader" aria-label="Puntos de jugadores"></div><div class="arush-controls"><div class="arush-dpad" aria-label="Dirección"><button class="arush-up" data-dir="ArrowUp" aria-label="Arriba">▲</button><button class="arush-left" data-dir="ArrowLeft" aria-label="Izquierda">◀</button><span class="arush-pad-dot" aria-hidden="true">●</span><button class="arush-right" data-dir="ArrowRight" aria-label="Derecha">▶</button><button class="arush-down" data-dir="ArrowDown" aria-label="Abajo">▼</button></div><div class="arush-action"><button class="arush-special" aria-label="'+cfg.special+'">'+(g.mode==='floor'?'⬆':g.mode==='bomb'?'💨':'⚡')+'<span>'+cfg.special+'</span></button><small class="arush-hint">Flechas / WASD · Espacio</small></div></div><p class="arush-touch-hint">Mantén pulsada una dirección o arrastra en la arena.</p></section>';
 const section=root.querySelector('.arush'),stage=root.querySelector('.arush-stage'),visual=root.querySelector('.arush-render'),labels=root.querySelector('.arush-labels'),badge=root.querySelector('.arush-badge'),notice=root.querySelector('.arush-notice'),flash=root.querySelector('.arush-flash'),leaders=root.querySelector('.arush-leader'),stageBadge=root.querySelector('.arush-stage-badge'),special=root.querySelector('.arush-special');
 const buttons=[...root.querySelectorAll('[data-dir]')],ctrl=new AbortController(),on=(el,event,fn,options={})=>el.addEventListener(event,fn,{...options,signal:ctrl.signal});
 const held=new Map(),keyboard=new Set(),positions=new Map();
 const me=()=>state.players.find(x=>x.id===id);
 const canMove=()=>!destroyed&&!state.finished&&!me()?.eliminated&&now()>=state.startAt;
 function direction(){
   let x=0,y=0;
   for(const key of [...new Set([...held.values(),...keyboard])]){const d=directions[key];if(d){x+=d[0];y+=d[1]}}
   if(gesture?.dx||gesture?.dy){x+=gesture.dx;y+=gesture.dy;}
   const n=Math.max(1,Math.hypot(x,y));return {dx:x/n,dy:y/n};
 }
 function input(force=false){
   if(!canMove())return;
   const d=direction(),key=d.dx.toFixed(3)+':'+d.dy.toFixed(3),t=performance.now();
   if(!force&&key===lastSignature&&(key==='0.000:0.000'||t-lastSend<190))return;
   if(sendBusy){sendAgain=true;return}
   sendBusy=true;lastSend=t;lastSignature=key;
   Promise.resolve(send({kind:'move',...d})).catch(()=>{}).finally(()=>{sendBusy=false;if(sendAgain&&!destroyed){sendAgain=false;input(true)}});
 }
 function clearInput(){const had=held.size||keyboard.size||gesture;held.clear();keyboard.clear();gesture=null;buttons.forEach(b=>b.classList.remove('held'));if(had)input(true)}
 function trigger(){
   if(!canMove()||specialBusy)return;
   specialBusy=true;Promise.resolve(send({kind:'special'})).catch(()=>{}).finally(()=>{specialBusy=false});
 }
 for(const b of buttons){
   on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);held.set(e.pointerId,b.dataset.dir);b.classList.add('held');input(true)});
   const release=e=>{held.delete(e.pointerId);b.classList.remove('held');input(true)};
   on(b,'pointerup',release);on(b,'pointercancel',release);on(b,'lostpointercapture',release);
   on(b,'click',e=>{if(e.detail===0){keyboard.add(b.dataset.dir);input(true);setTimeout(()=>{keyboard.delete(b.dataset.dir);input(true)},240)}});
 }
 on(special,'click',trigger);
 on(document,'keydown',e=>{if(e.target?.matches('input,textarea,select')||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(directions[k]){e.preventDefault();if(!keyboard.has(k)){keyboard.add(k);input(true)}}else if(e.code==='Space'){e.preventDefault();if(!e.repeat)trigger()}});
 on(document,'keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(keyboard.delete(k)){e.preventDefault();input(true)}});
 on(window,'blur',clearInput);on(document,'visibilitychange',()=>{if(document.hidden)clearInput()});
 // Screen directions are mapped to diagonal world vectors in the isometric
 // camera, so up/right feel like up/right, not "north-east" on a grid.
 on(visual,'pointerdown',e=>{if(!canMove()||gesture)return;visual.setPointerCapture?.(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};e.preventDefault()});
 on(visual,'pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y,mag=Math.hypot(dx,dy);if(mag<9){gesture.dx=gesture.dy=0}else{const scale=Math.max(24,mag);gesture.dx=(dx+dy)/Math.SQRT2/scale;gesture.dy=(-dx+dy)/Math.SQRT2/scale;}input(false)});
 const release=e=>{if(gesture?.id===e.pointerId){gesture=null;input(true)}};
 on(visual,'pointerup',release);on(visual,'pointercancel',release);on(visual,'lostpointercapture',release);
 function animateEvent(){
   if(!state.event||state.event.seq===seenEvent)return;
   seenEvent=state.event.seq;const ev=state.event;
   if(ev.kind==='boom'||ev.kind==='fall'||ev.kind==='pass'||ev.kind==='steal'){
     if(!reduced){flash.classList.remove('pop');void flash.offsetWidth;flash.classList.add('pop')}
     if(ev.id===id||ev.from===id){try{navigator.vibrate?.(ev.kind==='boom'||ev.kind==='fall'?70:25)}catch{}}
   }
 }
 let previousLeader='';
 function updateHud(){
   const p=me(),remaining=Math.max(0,state.endAt-now()),live=state.players.filter(x=>!x.eliminated).length;
   badge.textContent=state.mode==='crown'?Math.ceil(remaining/1000)+' s':live+' en pie';
   notice.textContent=now()<state.startAt?'Prepárate':describe(state,p);
   notice.classList.toggle('urgent',!!p&&(p.eliminated||state.mode==='bomb'&&state.holder===p.id));notice.classList.toggle('gold',state.mode==='crown'&&state.holder===p?.id);
   const h=state.players.find(x=>x.id===state.holder);
   if(state.mode==='bomb'){
     stageBadge.innerHTML='💣 <b>'+Math.max(0,Math.ceil((state.fuseAt-now())/1000))+' s</b> · '+esc(h?.name||'Bomba');
     stageBadge.classList.toggle('danger',state.fuseAt-now()<3200);
   }else if(state.mode==='crown'){stageBadge.innerHTML='👑 '+esc(h?.name||'Sin corona');}
   else{const safe=state.tiles?.filter(x=>x>=0).length||0;stageBadge.textContent='⚡ '+safe+' baldosas';}
   special.disabled=!canMove();buttons.forEach(b=>b.disabled=!canMove());
   const signature=JSON.stringify(state.players.map(x=>[x.id,x.score,x.eliminated]));
   if(signature!==previousLeader){
     previousLeader=signature;
     leaders.innerHTML=[...state.players].sort((a,b)=>Number(a.eliminated)-Number(b.eliminated)||b.score-a.score).slice(0,10).map((p,i)=>'<span class="'+(p.id===id?'own ':'')+(p.eliminated?'out':'')+'"><b>'+esc(p.name)+'</b><small>'+(state.mode==='crown'?(p.score/10).toFixed(1)+' s':p.score+' pts')+'</small></span>').join('');
   }
 }
 let painter;
 try{painter=makeThree(visual,labels,state,id,reduced)}catch{visual.innerHTML='';labels.innerHTML='';painter=makeCanvas(visual,state,id,reduced)}
 function draw(t){
   if(destroyed)return;raf=requestAnimationFrame(draw);
   if(t-frameAt<(reduced?80:25))return;const elapsed=frameAt?Math.min(100,t-frameAt):25;frameAt=t;
   const clock=now();input();animateEvent();updateHud();
   for(const p of state.players){
     let d=positions.get(p.id);if(!d){d={x:p.x,y:p.y};positions.set(p.id,d)}
     const age=clamp((clock-(state.stepAt??clock))/1000,0,.2),lead=p.id===id?.13:.0;
     let x=clamp(p.x+(p.vx||0)*(age+lead),.35,state.size-.35),y=clamp(p.y+(p.vy||0)*(age+lead),.35,state.size-.35);
     if(p.id===id&&canMove()){
       const input=direction(),speed=state.mode==='floor'?4:state.mode==='bomb'?3.5:3.2;
       if(Math.abs(input.dx)+Math.abs(input.dy)>.1){x=clamp(p.x+input.dx*speed*(age+lead),.35,state.size-.35);y=clamp(p.y+input.dy*speed*(age+lead),.35,state.size-.35)}
     }
     const f=reduced?1:1-Math.exp(-elapsed/85);d.x+=(x-d.x)*f;d.y+=(y-d.y)*f;
   }
   painter.draw(state,positions,clock,t);
 }
 raf=requestAnimationFrame(draw);updateHud();
 return {update(next){if(!next)return;state=next;if(me()?.eliminated||state.finished)clearInput();updateHud()},destroy(){destroyed=true;ctrl.abort();cancelAnimationFrame(raf);painter.destroy();root.innerHTML=''}};
}

function makeThree(visual,labels,g,id,reduced){
 const T=window.THREE;if(!T?.WebGLRenderer)throw Error('WebGL no disponible');
 let renderer,observer;const disposables=new Set(),factory=createAvatarFactory(T,{lod:'low',merge:true});
 const own=x=>{disposables.add(x);return x},material=(c,extra={})=>own(new T.MeshStandardMaterial({color:c,roughness:.65,...extra}));
 try{
   renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 }catch(e){factory.dispose();throw e}
 renderer.setPixelRatio(Math.min(1.8,window.devicePixelRatio||1));renderer.setClearColor(0,0);visual.appendChild(renderer.domElement);
 const scene=new T.Scene(),size=g.size,center=size/2,camera=new T.OrthographicCamera(-1,1,1,-1,.1,150);
 const light=new T.HemisphereLight(0xfff5da,0x53558d,2.25),key=new T.DirectionalLight(0xfff1d6,2.7),rim=new T.DirectionalLight(0x9acfff,1.0);
 key.position.set(-6,15,9);rim.position.set(12,6,-9);scene.add(light,key,rim);
 const tileGeo=own(new T.BoxGeometry(.94,.26,.94)),tileMats=g.mode==='bomb'?[material('#473478'),material('#59469b')]:g.mode==='crown'?[material('#d1bcf4'),material('#f7edff')]:[material('#20b9c0'),material('#35d4cc')],warning=material('#fc6b43',{emissive:0xe94822,emissiveIntensity:.22}),tileMeshes=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let o=new T.Mesh(tileGeo,tileMats[(x+y)%2]);o.position.set(x+.5,-.15,y+.5);scene.add(o);tileMeshes.push(o)
 }
 const platformGeo=own(new T.BoxGeometry(size+.38,.42,size+.38)),platformMat=material(g.mode==='bomb'?'#252042':'#8576b9');
 if(g.mode!=='floor'){const base=new T.Mesh(platformGeo,platformMat);base.position.set(center,-.46,center);scene.add(base)}
 // Beveled corner posts and thin lane trim frame the stage.
 const rails=material(g.mode==='bomb'?'#ff885b':g.mode==='crown'?'#e8b34e':'#8fecda',{metalness:.2});
 if(g.mode!=='floor'){
   const hor=own(new T.BoxGeometry(size,.15,.10)),ver=own(new T.BoxGeometry(.10,.15,size));
   for(const n of [0,size]){const a=new T.Mesh(hor,rails);a.position.set(center,.04,n);scene.add(a);const b=new T.Mesh(ver,rails);b.position.set(n,.04,center);scene.add(b)}
 }
 const postGeo=own(new T.CylinderGeometry(.13,.18,.6,8)),ballGeo=own(new T.SphereGeometry(.18,12,8));
 for(const x of [0,size])for(const z of [0,size]){let post=new T.Mesh(postGeo,rails);post.position.set(x,.21,z);scene.add(post);let bulb=new T.Mesh(ballGeo,rails);bulb.position.set(x,.60,z);scene.add(bulb)}
 // Decorative suspended clouds/orbs provide parallax depth without covering
 // the playable tiles. No assets or network fetch are required.
 const orbitGeo=own(new T.SphereGeometry(.34,12,8)),orbitMat=material(g.mode==='crown'?'#f9e4f8':g.mode==='floor'?'#e1fcff':'#a890ef');
 for(let j=0;j<12;j++){
   const a=j*Math.PI/6;const o=new T.Mesh(orbitGeo,orbitMat);const r=size*.86+(j%3)*.4;
   o.position.set(center+Math.cos(a)*r,-.9-(j%3)*.45,center+Math.sin(a)*r);o.scale.set(1.5+(j%2),.58,1.1);scene.add(o)
 }
 const shadowGeo=own(new T.CircleGeometry(.36,20)),shadowMat=own(new T.MeshBasicMaterial({color:'#201f47',transparent:true,opacity:.24,depthWrite:false}));
 const marker=new T.Group(),bombMat=material('#323052',{metalness:.18}),goldMat=material('#f8c745',{metalness:.36,emissive:0xf8a440,emissiveIntensity:.13}),whiteMat=material('#fff0c2');
 if(g.mode==='bomb'){
   const body=new T.Mesh(own(new T.SphereGeometry(.27,18,13)),bombMat);marker.add(body);
   const fuse=new T.Mesh(own(new T.CylinderGeometry(.025,.038,.22,10)),whiteMat);fuse.rotation.z=-.55;fuse.position.set(.1,.3,0);marker.add(fuse);
   const spark=new T.Mesh(own(new T.SphereGeometry(.095,12,8)),material('#ff8643',{emissive:0xff6b21,emissiveIntensity:.8}));spark.position.set(.16,.39,0);marker.add(spark)
 }else if(g.mode==='crown'){
   const ring=new T.Mesh(own(new T.CylinderGeometry(.29,.24,.15,12,1,true)),goldMat);marker.add(ring);
   const peakGeo=own(new T.ConeGeometry(.105,.25,4)),gemGeo=own(new T.OctahedronGeometry(.06)),gemMat=material('#ff6395');
   for(let j=0;j<5;j++){const a=j*2*Math.PI/5;let o=new T.Mesh(peakGeo,goldMat);o.position.set(Math.cos(a)*.22,.17,Math.sin(a)*.22);o.rotation.y=a;marker.add(o);let gem=new T.Mesh(gemGeo,gemMat);gem.position.set(Math.cos(a)*.22,.25,Math.sin(a)*.22);marker.add(gem)}
 }
 scene.add(marker);marker.visible=g.mode!=='floor';
 const people=new Map(),v=new T.Vector3(),drops=new Map();
 function add(p,i){
   const o=factory.build(p.look||{character:'c'+i},{lod:'low'});o.root.scale.setScalar(.58);scene.add(o.root);
   const shadow=new T.Mesh(shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;scene.add(shadow);
   const label=document.createElement('span');label.className='arush-player-label'+(p.id===id?' own':'');label.textContent=p.name;labels.appendChild(label);
   people.set(p.id,{o,shadow,label,phase:i*.8,angle:0})
 }
 function fit(){
   const w=visual.clientWidth||600,h=visual.clientHeight||450;renderer.setSize(w,h,false);
   const ratio=w/h,span=size*.88+.9;
   camera.left=-span*ratio;camera.right=span*ratio;camera.top=span;camera.bottom=-span;
   // Ensure square board fits portrait view as well as landscape (45° yaw).
   if(ratio<1.15){const xspan=size*.79+.5;camera.left=-xspan;camera.right=xspan;camera.top=xspan/ratio;camera.bottom=-xspan/ratio}
   camera.position.set(center+size*1.24,size*1.48,center+size*1.24);camera.lookAt(center,.0,center);camera.updateProjectionMatrix();
 }
 observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;observer?.observe(visual);fit();
 function draw(state,positions,clock,t){
   const phase=t/1000;
   for(let k=0;k<tileMeshes.length;k++){
     const mesh=tileMeshes[k],status=state.tiles?.[k]??0;
     if(status===-1){
       if(!drops.has(k))drops.set(k,t);
       const d=reduced?1:Math.min(1,(t-drops.get(k))/450);
       mesh.position.y=-.15-d*d*3;mesh.visible=d<1;
     }else{
       drops.delete(k);mesh.position.y=-.15;mesh.visible=true;
       const tileM=tileMats[(k%size+Math.floor(k/size))%2];mesh.material=status>0&&(reduced||Math.sin(phase*20)>-.35)?warning:tileM;
     }
   }
   state.players.forEach((p,i)=>{
     if(!people.has(p.id))add(p,i);
     const {o,shadow,label}=people.get(p.id),d=positions.get(p.id)||p;
     const hidden=p.eliminated;
     o.root.visible=!hidden;shadow.visible=!hidden;label.hidden=hidden;
     if(hidden)return;
     const jumping=p.jumpUntil>clock,air=jumping&&!reduced?Math.sin(Math.PI*clamp((p.jumpUntil-clock)/490,0,1))*.82:0;
     const speed=Math.hypot(p.vx||0,p.vy||0),bounce=!reduced?.035*Math.sin(phase*10+i)+(speed>.1?.045*Math.abs(Math.sin(phase*17)):0):0;
     o.root.position.set(d.x,air+bounce,d.y);shadow.position.set(d.x,.006,d.y);shadow.scale.setScalar(1-Math.min(.3,air*.25));
     if(speed>.1)o.root.rotation.y=Math.atan2(p.vx,p.vy);
     if(!reduced){const run=speed>.1?Math.sin(phase*17+i)*.38:0;for(let j=0;j<o.arms.length;j++)o.arms[j].rotation.x=(j%2?-1:1)*run;for(let j=0;j<o.legs.length;j++)o.legs[j].rotation.x=(j%2?1:-1)*run;}
     v.set(d.x,1.28+air,d.y).project(camera);
     label.style.left=(v.x*.5+.5)*100+'%';label.style.top=(.5-v.y*.5)*100+'%';label.classList.toggle('held-item',state.holder===p.id);
   });
   const holder=state.players.find(p=>p.id===state.holder&&!p.eliminated);
   marker.visible=!!holder&&state.mode!=='floor';
   if(holder){const d=positions.get(holder.id)||holder;marker.position.set(d.x,1.53+(reduced?0:Math.sin(phase*6)*.05),d.y);marker.rotation.y=phase*.85;marker.scale.setScalar(state.mode==='bomb'&&state.fuseAt-clock<2500&&!reduced?1+.11*Math.sin(phase*18):1)}
   renderer.render(scene,camera);
 }
 return {draw,destroy(){observer?.disconnect();for(const {o,label} of people.values()){o.dispose();label.remove();}factory.dispose();for(const item of disposables)item.dispose();renderer.dispose();renderer.domElement.remove()}}
}
function makeCanvas(visual,g,id,reduced){
 const canvas=document.createElement('canvas');canvas.className='arush-flat';visual.appendChild(canvas);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas no disponible');
 let W=600,H=420,unit=24,pixel=1;const images=new Map(),drops=new Map();
 const mode=g.mode,size=g.size;
 function fit(){
   W=visual.clientWidth||600;H=visual.clientHeight||420;pixel=Math.min(2,window.devicePixelRatio||1);canvas.width=W*pixel;canvas.height=H*pixel;canvas.style.width=W+'px';canvas.style.height=H+'px';unit=Math.min(W/(size*2+2),H/(size*.99+3.8))
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;observer?.observe(visual);fit();
 const point=(x,y,z=0)=>[W/2+(x-y)*unit,H*.15+(x+y)*unit*.50-z*unit];
 function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.stroke()}}
 function draw(state,positions,clock,t){
   ctx.setTransform(pixel,0,0,pixel,0,0);ctx.clearRect(0,0,W,H);
   const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,mode==='bomb'?'#352864':mode==='crown'?'#7263af':'#237eab');grad.addColorStop(1,mode==='bomb'?'#18133b':mode==='crown'?'#c9a5df':'#83d8ef');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
   for(let j=0;j<12;j++){const x=(j*83%W),y=H*.07+j*23%Math.max(100,H-80);ctx.beginPath();ctx.ellipse(x,y,9+j%4*7,4+j%3*2,0,0,Math.PI*2);ctx.fillStyle='#ffffff16';ctx.fill()}
   for(let sum=0;sum<size*2-1;sum++)for(let y=0;y<size;y++){
     const x=sum-y;if(x<0||x>=size)continue;const k=y*size+x,st=state.tiles?.[k]??0;
     let lift=0;if(st===-1){if(!drops.has(k))drops.set(k,t);const f=reduced?1:(t-drops.get(k))/430;if(f>=1)continue;lift=-f*f*3}
     const w=.93,points=[point(x+.04,y+.04,lift),point(x+w,y+.04,lift),point(x+w,y+w,lift),point(x+.04,y+w,lift)],depth=Math.max(4,unit*.28);
     const warn=st>0&&(reduced||Math.sin(t*.02)>-.4);
     const top=warn?'#ff7656':mode==='bomb'?((x+y)%2?'#6d57ae':'#7d6bbd'):mode==='crown'?((x+y)%2?'#e8cdff':'#fff0ed'):((x+y)%2?'#44dcd0':'#28bfc2');
     const left=mode==='bomb'?'#33265e':mode==='crown'?'#9584be':'#1782a7';
     const right=mode==='bomb'?'#514186':mode==='crown'?'#b6a1d6':'#219ab1';
     poly([points[1],points[2],[points[2][0],points[2][1]+depth],[points[1][0],points[1][1]+depth]],left);
     poly([points[2],points[3],[points[3][0],points[3][1]+depth],[points[2][0],points[2][1]+depth]],right);
     poly(points,top,'#ffffff35');
   }
   const order=state.players.map((p,i)=>({p,i,d:positions.get(p.id)||p})).filter(x=>!x.p.eliminated).sort((a,b)=>a.d.x+a.d.y-b.d.x-b.d.y);
   for(const {p,i,d} of order){
     const [x,y]=point(d.x,d.y),air=p.jumpUntil>clock&&!reduced?Math.sin(Math.PI*clamp((p.jumpUntil-clock)/490,0,1))*unit:0,rad=Math.max(11,unit*.69);
     ctx.beginPath();ctx.ellipse(x,y,rad*.79,rad*.31,0,0,Math.PI*2);ctx.fillStyle='#19133444';ctx.fill();
     const py=y-rad-air,asset=avatarThumbnail(p.look||{character:'c'+i});let image=images.get(asset);if(!image){image=new Image();image.src=asset;images.set(asset,image)}
     ctx.save();ctx.beginPath();ctx.arc(x,py,rad,0,Math.PI*2);ctx.clip();ctx.fillStyle=PALETTE[i%PALETTE.length];ctx.fillRect(x-rad,py-rad,2*rad,2*rad);
     if(image.complete&&image.naturalWidth)ctx.drawImage(image,x-rad,py-rad,rad*2,rad*2);
     else{ctx.font=Math.max(14,rad)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(characterFor(p.look)?.emoji||'😀',x,py)}
     ctx.restore();ctx.beginPath();ctx.arc(x,py,rad,0,Math.PI*2);ctx.strokeStyle=p.id===id?'#fff':'#e6d8ff';ctx.lineWidth=p.id===id?3:1.5;ctx.stroke();
     if(state.holder===p.id){ctx.font='bold '+Math.max(16,rad*.95)+'px Arial';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText(mode==='bomb'?'💣':'👑',x,py-rad*.8)}
     ctx.font='bold '+Math.max(10,Math.min(13,unit*.57))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='top';
     const name=String(p.name).slice(0,13),tw=ctx.measureText(name).width;
     ctx.fillStyle=p.id===id?'#5c43cb':'#201e4c';ctx.fillRect(x-tw/2-3,y+3,tw+6,15);ctx.fillStyle='white';ctx.fillText(name,x,y+4)
   }
 }
 return {draw,destroy(){observer?.disconnect();canvas.remove();images.clear()}}
}
