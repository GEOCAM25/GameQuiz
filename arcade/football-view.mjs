import {footballParticipated,footballPoints,footballWin} from './football-progress.mjs'
import {FOOTBALL_ARENAS,footballArena,footballCameraInput,footballPassTarget} from './football-modern.mjs'
import {FOOTBALL_BALL_MODEL,FOOTBALL_BALL_LOW} from './football-ball-model.mjs'
import {footballRenderTarget} from './football-motion.mjs'
import {stage} from './world.mjs'
import {createAvatarFactory} from './avatar-model.mjs'
import {avatarBadge} from './characters.mjs'
import {FOOTBALL_W,FOOTBALL_L,GOAL_W} from './football.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
const palette=['#426bf0','#ff615b'],teamNames=['Azul','Coral'],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function fieldScene(canvas,labels,reduced,pitch='copa'){
 const theme=FOOTBALL_ARENAS[footballArena(pitch)],w=stage(canvas,theme.sky,true,{trackQuality:true}),{T,camera,scene,box,disc,orb,group}=w;
 canvas.style.background='linear-gradient('+theme.sky+'88,'+theme.base+'b0),url(arcade/media/world-arena.webp) center/cover';
 if(pitch==='night'){scene.add(new T.HemisphereLight(0x8acfff,0x2c254e,.45));}else if(pitch==='coast'){scene.add(new T.HemisphereLight(0xffdab7,0x2f8c83,.38));}
 const halfW=FOOTBALL_W/2,halfL=FOOTBALL_L/2,turfResources=[];
 // Turf stripes, raised arena, painted field and real goal nets.
 box(theme.base,0,-1.2,0,FOOTBALL_W+10,2.2,FOOTBALL_L+12);
 box(pitch==='night'?'#294a56':pitch==='coast'?'#ead096':'#d1e8a4',0,-.09,0,FOOTBALL_W+3,.25,FOOTBALL_L+3);
 let grassTexture=null,grassMaterials=null,grassGeo=null;
 if(w.webgl){
  grassTexture=new T.TextureLoader().load('arcade/media/football-turf.webp');grassTexture.wrapS=grassTexture.wrapT=T.RepeatWrapping;grassTexture.repeat.set(6,1.25);grassTexture.colorSpace=T.SRGBColorSpace;grassTexture.anisotropy=4;
  grassMaterials=theme.turf.map(color=>new T.MeshStandardMaterial({color,map:grassTexture,roughness:.94}));grassGeo=new T.PlaneGeometry(FOOTBALL_W,FOOTBALL_L/12+.006);turfResources.push(grassTexture,grassGeo,...grassMaterials);
 }
 for(let i=0;i<12;i++){
  const z=-halfL+(i+.5)*FOOTBALL_L/12;
  box(theme.turf[i%2],0,.06,z,FOOTBALL_W+.005,.12,FOOTBALL_L/12+.005);if(grassGeo){const blade=new T.Mesh(grassGeo,grassMaterials[i%2]);blade.rotation.x=-Math.PI/2;blade.position.set(0,.128,z);w.fixed.add(blade)}
  // Fine mowing impressions remain visible in the software renderer.
  for(let j=0;j<3;j++)box(theme.turf[i%2],0,.123,z+(j-1)*.90,FOOTBALL_W,.012,.035);
 }
 for(const side of [-1,1]){
  const z=side*(halfL-10)
  disc('#fcfff1',0,.16,z,.18,.036,.18)
  for(let j=0;j<18;j++){
   const x=side*(halfW+1.59)
   box(j%3===0?'#ffe457':j%2?'#7175ff':'#f04c8d',x,1.23,(j-8.5)*FOOTBALL_L/18,.28,.08,FOOTBALL_L/18-.21)
  }
  for(const x of [-4.7,4.7])box('#efffec',x,.15,side*(halfL-1.35),.12,.035,2.7)
  box('#efffec',0,.15,side*(halfL-2.7),9.4,.035,.12)
 }
 const white='#f6ffe8',line=(x,z,ww,dd)=>box(white,x,.15,z,ww,.035,dd);
 for(const s of [-1,1]){line(s*halfW,0,.14,FOOTBALL_L);line(0,s*halfL,FOOTBALL_W,.14);line(0,s*(halfL-6),15,.12);for(const x of [-7.5,7.5])line(x,s*(halfL-3),.12,6);line(0,s*(halfL-2.6),GOAL_W+2,.11);for(const x of [-(GOAL_W+2)/2,(GOAL_W+2)/2])line(x,s*(halfL-1.3),.11,2.6);
  const depth=2.2;for(const x of [-GOAL_W/2,GOAL_W/2]){box(white,x,1.4,s*halfL,.18,2.8,.18);box(white,x,1.4,s*(halfL+depth),.13,2.8,.13);box(white,x,2.8,s*(halfL+depth/2),.13,.13,depth);}
  box(white,0,2.8,s*halfL,GOAL_W,.18,.18);box(white,0,2.8,s*(halfL+depth),GOAL_W,.1,.11);
  for(let i=0;i<=12;i++)box('#c5d8df',-GOAL_W/2+i*GOAL_W/12,1.4,s*(halfL+depth),.035,2.8,.045);
  for(let i=0;i<=6;i++)box('#c5d8df',0,i*.45,s*(halfL+depth),GOAL_W,.035,.04);
  for(const x of [-GOAL_W/2,GOAL_W/2])for(let i=1;i<4;i++)box('#b7d4d9',x,i*.7,s*(halfL+depth/2),.035,.035,depth);
  box(s<0?palette[1]:palette[0],0,-.2,s*(halfL+3.2),FOOTBALL_W+4,.35,1.4);
  for(const x of [-halfW,halfW]){box('#f7f7e9',x,1,s*halfL,.09,2,.09);box(s<0?palette[1]:palette[0],x+.38,1.73,s*halfL,.76,.48,.08);}
 }
 line(0,0,FOOTBALL_W,.13);disc(white,0,.16,0,.32,.035,.32);
 for(let i=0;i<48;i++){const a=i*Math.PI/24;const piece=line(Math.cos(a)*4.4,Math.sin(a)*4.4,.60,.12);piece.rotation.y=-a-Math.PI/2}
 // Colorful stands, tunnel, floodlight towers. static props are batched.
 for(const side of [-1,1]){
  for(let row=0;row<3;row++){const x=side*(halfW+2.6+row*.94);box(theme.stand[row%2],x,.25+row*.64,0,1.05,.75+row*.45,FOOTBALL_L+4);
   for(let i=0;i<32;i++){
    const z=(i-15.5)*FOOTBALL_L/32,y=.91+row*.78
    const team=palette[+(z<0)]
    orb(i%3?team:'#fff2b7',x,y-.12,z,.44,.5,.46)
    orb(theme.crowd[(i+row*3)%4],x,y+.38,z,.33,.33,.33)
   }}
  box(theme.trim,side*(halfW+1.8),.6,0,.22,1.2,FOOTBALL_L+3);
  for(const z of [-17,17]){box('#34416d',side*(halfW+4),3,z,.25,6,.25);box('#edf7ff',side*(halfW+4),6.15,z,1.9,.56,1.4);for(let i=-1;i<=1;i++)box(theme.light,side*(halfW+4)+i*.54,6.08,z+.71,.4,.3,.04);}
 }
 // Arena-specific original scenic details, batched with the existing stadium.
 for(const side of [-1,1]){
  for(let j=0;j<8;j++){const z=(j-3.5)*5.5,x=side*(halfW+1.55);box(theme.base,x,.35,z,.30,.62,4.9);box(theme.trim,x-side*.17,.48,z,.035,.18,2.5);box('#e7efff',x-side*.18,.31,z,.035,.08,1.1)}
  if(pitch==='night'){for(let j=0;j<10;j++)box(j%2?'#ec6bd8':'#78f4ff',side*(halfW+4.25),2.6,(j-4.5)*4.7,.16,.14,3.3);for(const z of [-21,21])box('#6ddddf',side*(halfW+3.9),3.3,z,.15,6.5,.15)}
  if(pitch==='coast'){for(const z of [-21,-8,8,21]){let x=side*(halfW+4.8);box('#83513d',x,2.1,z,.26,4.2,.26);for(let k=0;k<6;k++){const a=k*Math.PI/3,leaf=box(k%2?'#327d58':'#58a75e',x+Math.cos(a)*.92,4.28,z+Math.sin(a)*.92,1.85,.18,.40);leaf.rotation.y=-a;leaf.rotation.z=Math.cos(a)*.17}orb('#d99146',x,4.1,z,.35,.35,.35)}}
 }
 // penalty arcs, subtle goal-mouth grids and tunnel floor emblems
 for(const side of [-1,1])for(let j=0;j<16;j++){const a=Math.PI*(j+.5)/16;const piece=line(Math.cos(a)*3.1,side*(halfL-6-Math.sin(a)*2.3),.38,.08);piece.rotation.y=-side*a-Math.PI/2}
 w.batch();
 // Only a few cheers are animated. The larger crowd stays batched.
 const pennants=[]
 for(const side of [-1,1])for(let j=0;j<6;j++){
   const node=group(side*(halfW+3.38),2.1,(j-2.5)*7.3)
   box('#ffe8aa',0,.55,0,.055,1.1,.055,node)
   box(palette[+(j<3)],0,1,.38,.13,.56,.87,node)
   box('#fff9dc',0,1,.34,.15,.13,.85,node)
   pennants.push(node)
 }
 const factory=createAvatarFactory(T,{lod:'low',merge:w.webgl}),models=new Map(),ball=group(),ballResources=[];
 orb('#252f3c',0,0,0,.44,.44,.44,ball);
 const panelData=w.webgl?FOOTBALL_BALL_MODEL:FOOTBALL_BALL_LOW;
 panelData.forEach((panel,i)=>{const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(panel.position,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(panel.normal,3));geometry.setIndex(panel.index);geometry.computeBoundingSphere();const material=new T.MeshStandardMaterial({color:i===0?'#17243c':'#fff9e8',roughness:.55,metalness:0});const mesh=new T.Mesh(geometry,material);ball.add(mesh);ballResources.push(geometry,material)});
 ball.position.y=.62;
 const ballShadow=disc('#167347',0,.18,0,.51,.02,.51,group());
 const aim=group();box('#ffe27e',0,.025,1.25,.085,.035,2.5,aim);const a1=box('#ffe27e',-.20,.025,2.3,.09,.04,.60,aim),a2=box('#ffe27e',.20,.025,2.3,.09,.04,.60,aim);a1.rotation.y=-.72;a2.rotation.y=.72;
 const passGeo=new T.TorusGeometry(.96,.037,6,24),passMat=new T.MeshStandardMaterial({color:'#5df2d5',emissive:'#125047',roughness:.6}),passMarker=new T.Mesh(passGeo,passMat);passMarker.rotation.x=-Math.PI/2;scene.add(passMarker);

 const position=new T.Vector3();let cameraMode='tv',reverse=false,lastAspect=0,camX=0,camZ=0,quality=1,costAverage=0,slow=0,fast=0,renderCount=0;
 if(w.webgl&&((navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2))){quality=.78;w.setQuality(quality);}
 function setCamera(mode,flip){cameraMode=mode;reverse=!!flip;lastAspect=0;}
 function resize(aspect){const wide=aspect>1.28,sign=reverse?-1:1;
  const vw=wide?FOOTBALL_L+10:FOOTBALL_W+10,vh=wide?FOOTBALL_W+13:FOOTBALL_L+9;
  const height=Math.max(vh*.86,vw/aspect)*(cameraMode==='close'?.83:cameraMode==='top'?.93:1);
  const side=cameraMode==='top'?1.6:cameraMode==='close'?40:47,y=cameraMode==='top'?96:cameraMode==='close'?49:65;
  camera.position.set(camX+(wide?side*sign:0),y,camZ+(wide?0:side*sign));camera.lookAt(camX,0,camZ);camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();lastAspect=aspect;
 }
 function remove(id){const m=models.get(id);if(!m)return;scene.remove(m.root);m.avatar.dispose?.();m.label.remove();models.delete(id);}
 function ensure(s){
  if(models.has(s.id))return models.get(s.id);
  const root=group(),avatar=factory.build(s.look,{lod:'low'});root.add(avatar.root);avatar.root.scale.setScalar(1.68);
  disc('#167a50',0,.18,0,1,.035,.95,root);
  disc(palette[s.team],0,.22,0,.91,.04,.91,root);
  // Bright jersey band on the front and back, retaining character identity.
  box(palette[s.team],0,1.20,-.44,.68,.29,.12,root);
  const label=document.createElement('div');label.className='football-label';label.textContent=s.name;label.style.setProperty('--team',palette[s.team]);labels.append(label);
  const m={root,avatar,label,x:s.x,z:s.z,angle:Math.atan2(s.fx,s.fz)};models.set(s.id,m);return m;
 }
 function draw(g,me,predict,dt,time,age,serverNow){
  if(!reduced)for(const [i,flag] of pennants.entries()){
   flag.rotation.x=Math.sin(time*(g.phase==='goal'?.014:.004)+i*1.65)*.34
   flag.rotation.y=Math.cos(time*.006+i)*.24
  }
  const ids=new Set(g.seats.map(s=>s.id));for(const id of models.keys())if(!ids.has(id))remove(id);
  for(const s of g.seats){
   const m=ensure(s),local=s.id===me&&predict&&g.phase==='playing',blend=clamp(dt*(local?16:12),0,1);
   const target=footballRenderTarget(s,{phase:g.phase,own:local,input:local?{...predict,hasBall:g.ball.owner===s.id,rules:g.rules}:null,age}),px=target.x,pz=target.z;
   m.x+=(px-m.x)*blend;m.z+=(pz-m.z)*blend;
   const face=local&&Math.hypot(predict.dx,predict.dz)>.15?Math.atan2(predict.dx,predict.dz):Math.atan2(s.fx,s.fz);
   const delta=Math.atan2(Math.sin(face-m.angle),Math.cos(face-m.angle));m.angle+=delta*blend;
   m.root.position.set(m.x,.15,m.z);m.root.rotation.y=m.angle;
   const moving=Math.hypot(s.vx,s.vz)>.5||local&&Math.hypot(predict.dx,predict.dz)>.15;
   const pace=Math.min(1,Math.hypot(s.vx,s.vz)/8)
   m.step=(m.step||0)+dt*(8+pace*8)
   const stride=reduced?0:moving?Math.sin(m.step)*(.40+pace*.34):Math.sin(time*.003+s.slot)*.05
   m.avatar.body.rotation.x=moving&&!reduced?.09+pace*.13:0
   m.avatar.body.rotation.z=stride*.062
   m.avatar.head.rotation.y=reduced?0:clamp(Math.sin(Math.atan2(g.ball.x-m.x,g.ball.z-m.z)-m.angle)*.46,-.46,.46)
   const strikeAge=serverNow-(g.event?.at||0),strike= ['shoot','pass','tackle','lob'].includes(g.event?.kind)&&g.event.player===s.name&&g.event.team===s.team&&strikeAge>=0&&strikeAge<600?strikeAge<95?-.40*(1-strikeAge/95):strikeAge<220?Math.sin((strikeAge-95)/125*Math.PI*.5)*1.25:1.25*(1-(strikeAge-220)/380):0;
   m.avatar.legs?.forEach((o,i)=>o.rotation.x=stride*(i?1:-1)+(i===0&&!reduced?strike*.88:0));m.avatar.arms?.forEach((o,i)=>o.rotation.x=-stride*(i?1:-1)*.75+(!reduced?strike*(i?.27:-.31):0));m.avatar.root.position.y=moving?Math.abs(stride)*.12:0;
   const celebrating=g.phase==='goal'&&s.team===g.event?.team,save=g.event?.kind==='save'&&g.event.player===s.name&&strikeAge<650&&strikeAge>=0;
   if(!reduced&&celebrating){m.avatar.root.position.y=.28*Math.abs(Math.sin(time*.013+s.slot));m.avatar.arms?.forEach((o,i)=>{o.rotation.x=-1.65+.30*Math.sin(time*.009+i*2);o.rotation.z=(i?1:-1)*.28});m.avatar.body.rotation.x=.06;}
   else if(!reduced&&save){m.avatar.arms?.forEach((o,i)=>{o.rotation.x=-1.25*Math.sin(strikeAge/650*Math.PI);o.rotation.z=(i?1:-1)*.65*Math.sin(strikeAge/650*Math.PI)});}
   else m.avatar.arms?.forEach(o=>o.rotation.z=0);
   m.label.classList.toggle('football-me',s.id===me);m.label.classList.toggle('football-owner',g.ball.owner===s.id);
  }
  const ownSeat=g.seats.find(s=>s.id===me),myBall=g.phase==='playing'&&g.ball.owner===me&&ownSeat,ownModel=models.get(me);
  aim.visible=!!myBall&&!!ownModel;passMarker.visible=false;
  if(aim.visible){aim.position.set(ownModel.x,.18,ownModel.z);aim.rotation.y=ownModel.angle;aim.scale.z=1+clamp(predict?.charge||0,0,1)*.58;const recipient=g.rules===2?footballPassTarget(g.seats,ownSeat):null,target=recipient&&models.get(recipient.id);if(target){passMarker.visible=true;passMarker.position.set(target.x,.192,target.z)}}
  const owned=models.get(g.ball.owner);
  const targetX=owned?owned.x+Math.sin(owned.angle)*.92:g.ball.x,targetZ=owned?owned.z+Math.cos(owned.angle)*.92:g.ball.z;
  ball.position.x+=(targetX-ball.position.x)*clamp(dt*17,0,1);ball.position.z+=(targetZ-ball.position.z)*clamp(dt*17,0,1);
  ball.position.y+=(Math.max(.62,g.ball.y||.62)+(owned&&!reduced?.075*Math.abs(Math.sin(owned.step)):0)-ball.position.y)*clamp(dt*20,0,1)
  const travelX=ball.position.x-(ball.userData.x??ball.position.x),travelZ=ball.position.z-(ball.userData.z??ball.position.z)
  ball.userData.x=ball.position.x;ball.userData.z=ball.position.z
  if(!reduced){ball.rotation.x+=travelZ/.46;ball.rotation.z-=travelX/.46}
  ballShadow.position.x=ball.position.x;ballShadow.position.z=ball.position.z;const shadowScale=clamp(1-(ball.position.y-.62)*.20,.56,1);ballShadow.scale.set(.51*shadowScale,.02,.51*shadowScale);
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),cx=cameraMode==='close'?g.ball.x*.18:0,cz=cameraMode==='close'?g.ball.z*.18:0;
  camX+=(cx-camX)*(reduced?1:clamp(dt*4,0,1));camZ+=(cz-camZ)*(reduced?1:clamp(dt*4,0,1));if(aspect>0&&(cameraMode==='close'||aspect!==lastAspect))resize(aspect);
  const drawStart=performance.now();w.draw(resize);const cost=performance.now()-drawStart;costAverage=costAverage?costAverage*.9+cost*.1:cost;
  if(++renderCount%25===0)canvas.dataset.renderMs=costAverage.toFixed(2);
  if(w.webgl){slow=costAverage>24?slow+1:0;fast=costAverage<11?fast+1:0;const next=slow>=18?Math.max(.58,quality-.13):fast>=120?Math.min(1,quality+.08):quality;if(next!==quality){quality=next;slow=fast=0;w.setQuality(quality)}}
  const small=canvas.clientWidth<550,placed=[],cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
  const list=[...models.entries()].sort(([a],[b])=>(a===me?-2:a===g.ball.owner?-1:0)-(b===me?-2:b===g.ball.owner?-1:0));
  for(const [id,m] of list){position.set(m.x,3.93,m.z).project(camera);let x=(position.x+1)*cw/2,y=(1-position.y)*ch/2;const priority=id===me||id===g.ball.owner;
   const width=Math.min(small?61:84,12+m.label.textContent.length*(small?4.8:5.8)),height=small?15:19;
   const overlap=()=>placed.some(a=>Math.abs(a.x-x)<(a.w+width)/2+2&&Math.abs(a.y-y)<height+1);
   if(priority&&overlap())y=Math.max(height,y-height-3);
   const visible=x>=-width/2&&x<=cw+width/2&&y>=0&&y<=ch+height&&(!small||priority||!overlap());
   m.label.hidden=!visible;if(visible){placed.push({x,y,w:width});m.label.style.left=(x/cw*100)+'%';m.label.style.top=(y/ch*100)+'%';}
  }
 }
 return {draw,setCamera,framePeriod:()=>w.webgl?16:costAverage>45?80:costAverage>28?60:45,destroy(){for(const id of [...models.keys()])remove(id);factory.dispose();passGeo.dispose();passMat.dispose();for(const r of [...ballResources,...turfResources])r.dispose();w.destroy();},webgl:w.webgl}
}
export function footballView(root,state,{send,onExit,now=Date.now,reduced=false}={}){
 let current=state,g=state.football,seq=Math.max(g.inputSeq+1,1),kick=null,sprint=false,dx=0,dz=0,busy=false,dead=false,lastSent=0,lastControl='',lastFrame=0,frameId,eventSeen=0,keys=new Set(),pointer=null,rosterKey='',receivedAt=performance.now(),chargeStart=0,chargePointer=null,retryPacket=null,cameraMode=storage.get('gq-foot-camera','tv'),reverse=!!storage.get('gq-foot-flip',false);
 if(!['tv','top','close'].includes(cameraMode))cameraMode='tv';
 const cameraLabels={tv:'TV',top:'Cenital',close:'Cerca'};
 root.innerHTML=`<section class="football-screen"><header class="football-hud"><button type="button" class="football-exit" aria-label="Salir de la partida">×</button><div class="football-score"><span class="football-blue">AZUL <b id="fb-blue">0</b></span><strong id="fb-clock">3:00</strong><span class="football-coral"><b id="fb-coral">0</b> CORAL</span></div><span class="football-half" id="fb-half">1T</span></header><div class="football-title"><div><span id="fb-format"></span><span id="fb-role"></span></div><div class="football-camera-actions"><button id="fb-camera" aria-label="Cambiar cámara">📷 TV</button><button id="fb-flip" aria-label="Girar vista" aria-pressed="false">↻</button></div></div><div class="football-pitch"><canvas id="football-canvas" aria-label="Cancha de fútbol 3D"></canvas><div class="football-labels"></div><div class="football-event" id="fb-event" role="status"></div><svg id="fb-radar" viewBox="0 0 68 98" aria-label="Radar táctico de jugadores, norte fijo" role="img" hidden><rect x="2" y="2" width="64" height="94" rx="4" fill="#092e2855" stroke="#e5fff4"/><path d="M2 49H66 M20 2V16H48V2 M20 96V82H48V96" fill="none" stroke="#b8d8cf" stroke-width=".8"/><circle cx="34" cy="49" r="8" stroke="#b8d8cf" fill="none"/><g id="fb-radar-players"></g></svg></div><div id="fb-controls" class="football-controls"><div class="football-steer"><div id="fb-joystick" class="football-joystick" role="group" aria-label="Palanca de movimiento"><div id="fb-stick"></div><span>✦</span></div><small>Mover · WASD / flechas</small></div><div class="football-buttons"><button class="football-sprint" id="fb-sprint">⚡ Correr <small>Shift</small></button><button id="fb-pass">Pase <small>E</small></button><button id="fb-shoot">Disparar <small>Mantén · Espacio</small><i class="football-charge"><i id="fb-charge"></i></i></button><button id="fb-tackle">Quitar <small>Q</small></button><button id="fb-lob">Globito <small>R</small></button></div></div><div class="football-energy" id="fb-energy"><span>ENERGÍA</span><div><i></i></div><span id="fb-energy-value">100%</span></div><div id="fb-possession" class="football-possession" role="status"></div><div id="fb-live-stats" class="football-live-stats" hidden></div><div class="football-spectator" id="fb-spectator" hidden></div><div class="football-summary" id="fb-summary" hidden></div><section class="football-rosters" id="fb-rosters"></section><p class="football-tip">Acércate al balón para controlarlo. Mantén Disparar para cargar; Globito eleva el balón. Pase busca un compañero. Quitar recupera la pelota cerca del rival. Las bandas tienen rebote arcade.</p></section>`;
 const find=id=>root.querySelector('#'+id),canvas=find('football-canvas'),labels=root.querySelector('.football-labels'),scene=fieldScene(canvas,labels,reduced,state.football.pitch||'copa');
 const mySeat=()=>g.seats.find(s=>s.id===current.me);
 const worldDirection=()=>({...footballCameraInput(dx,dz,canvas.clientWidth/Math.max(1,canvas.clientHeight)>1.28,reverse),sprint});
 function applyCamera(){scene.setCamera(cameraMode,reverse);find('fb-camera').textContent='📷 '+cameraLabels[cameraMode];find('fb-flip').setAttribute('aria-pressed',String(reverse));storage.set('gq-foot-camera',cameraMode);storage.set('gq-foot-flip',reverse);find('fb-radar').toggleAttribute('hidden',cameraMode!=='close')}
 applyCamera();find('fb-camera').onclick=()=>{const values=Object.keys(cameraLabels);cameraMode=values[(values.indexOf(cameraMode)+1)%values.length];applyCamera()};find('fb-flip').onclick=()=>{reverse=!reverse;applyCamera()};
 function pad(){const stick=find('fb-stick');stick.style.transform=`translate(${dx*32}px,${dz*32}px)`;}
 function keyMove(){const h=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0),v=(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0),n=Math.hypot(h,v)||1;if(pointer===null){dx=h/n;dz=v/n;pad()}sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')||find('fb-sprint').classList.contains('held');}
 function command(k,charge=.45){if(g.role!=='player'||g.phase!=='playing'||k==='lob'&&g.rules!==2)return;kick={kind:k,charge};Audio.unlock?.();Audio.sfx('tap');transmit(true);}
 function beginCharge(){if(g.role!=='player'||g.phase!=='playing'||chargeStart)return;chargeStart=performance.now();find('fb-shoot').classList.add('held');Audio.unlock?.();}
 function endCharge(cancel=false){if(!chargeStart)return;const charge=clamp((performance.now()-chargeStart)/720,.25,1);chargeStart=0;chargePointer=null;find('fb-shoot').classList.remove('held');find('fb-charge').style.width='0%';if(!cancel)command('shoot',charge)}

 const keydown=e=>{if(document.querySelector('dialog[open]')||g.role!=='player'||current.phase!=='football'||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable)return;if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space','KeyE','KeyQ','KeyR'].includes(e.code)){e.preventDefault();keys.add(e.code);keyMove();if(!e.repeat){if(e.code==='Space')beginCharge();if(e.code==='KeyE')command('pass');if(e.code==='KeyQ')command('tackle');if(e.code==='KeyR')command('lob');}transmit(false);}};
 const keyup=e=>{keys.delete(e.code);if(e.code==='Space'&&chargeStart){e.preventDefault();endCharge(false)}keyMove();transmit(true);};
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
 const reset=()=>{keys.clear();dx=dz=0;sprint=false;pointer=null;kick=null;retryPacket=null;endCharge(true);find('fb-sprint').classList.remove('held');pad();transmit(true);};window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
 const joy=find('fb-joystick');
 const track=e=>{const r=joy.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.37),z=(e.clientY-r.top-r.height/2)/(r.height*.37),n=Math.max(1,Math.hypot(x,z));dx=x/n;dz=z/n;pad();};
 joy.onpointerdown=e=>{e.preventDefault();Audio.unlock?.();pointer=e.pointerId;joy.setPointerCapture(e.pointerId);track(e);transmit(false);};joy.onpointermove=e=>{if(pointer===e.pointerId){track(e);transmit(false)}};joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;dx=dz=0;keyMove();pad();transmit(true)}};
 for(const [id,k] of [['fb-pass','pass'],['fb-tackle','tackle'],['fb-lob','lob']])find(id).onclick=()=>command(k);
 const shoot=find('fb-shoot');shoot.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();chargePointer=e.pointerId;shoot.setPointerCapture(e.pointerId);beginCharge()};shoot.onpointerup=e=>{if(chargePointer===e.pointerId)endCharge(false)};shoot.onpointercancel=shoot.onlostpointercapture=e=>{if(chargePointer===e.pointerId)endCharge(true)};shoot.onclick=e=>{if(e.detail===0&&!chargeStart)command('shoot',.45)};

 const run=find('fb-sprint');run.onpointerdown=e=>{e.preventDefault();run.setPointerCapture(e.pointerId);run.classList.add('held');sprint=true;transmit(true);};run.onpointerup=run.onpointercancel=run.onlostpointercapture=()=>{run.classList.remove('held');keyMove();transmit(true)};
 root.querySelector('.football-exit').onclick=onExit;
 async function transmit(force){
  if(dead||busy||document.hidden||g.role!=='player'||g.phase!=='playing'||current.phase!=='football')return;
  const t=performance.now(),period=current.code==='SOLO'?65:force||kick?265:310,control=[dx.toFixed(2),dz.toFixed(2),sprint].join(':');
  if(t-lastSent<period)return;
  if(retryPacket&&g.inputSeq>=retryPacket.inputSeq)retryPacket=null;
  if(!retryPacket&&!kick&&control===lastControl&&Math.hypot(dx,dz)<.05&&t-lastSent<1300)return;
  let packet=retryPacket;retryPacket=null;
  if(!packet){const queued=kick;kick=null;packet={type:'football',matchId:g.matchId,inputSeq:seq++,...worldDirection(),sprint,kick:queued?.kind??null,charge:queued?.charge??.45};lastControl=control;}
  lastSent=t;busy=true;
  try{await send(packet);}
  catch(e){if(packet.kick&&g.inputSeq<packet.inputSeq&&current.phase==='football'&&!dead&&(!e.status||e.status===409||e.status===429||e.status>=500))retryPacket=packet;if(current.phase==='football'&&!dead&&e.status&&![400,429,409].includes(e.status))toast(e.message)}
  finally{busy=false}
 }
 const inputTimer=setInterval(()=>transmit(false),current.code==='SOLO'?70:100);
 function formatClock(){const sec=Math.max(0,Math.ceil(g.duration-g.playMs/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
 function render(){
  find('fb-blue').textContent=g.score[0];find('fb-coral').textContent=g.score[1];find('fb-clock').textContent=formatClock();find('fb-half').textContent=g.half+'T';find('fb-format').textContent=g.size+' vs '+g.size+' · '+FOOTBALL_ARENAS[footballArena(g.pitch)].name;
  const seat=mySeat(),role=g.role==='player'?'Equipo '+teamNames[g.team]:g.role==='reserve'?'Suplente · '+teamNames[g.team]:'Observador';find('fb-role').textContent=role;
  find('fb-role').style.setProperty('--team',g.team===null?'#475a7c':palette[g.team]);
  const playable=g.role==='player'&&g.phase!=='finished';if(!playable||g.phase!=='playing')endCharge(true);find('fb-lob').hidden=g.rules!==2;find('fb-shoot').classList.toggle('has-ball',g.ball.owner===current.me);find('fb-pass').classList.toggle('has-ball',g.ball.owner===current.me);find('fb-controls').hidden=!playable;find('fb-energy').hidden=!playable;find('fb-energy').querySelector('i').style.width=Math.round((seat?.stamina||0)*100)+'%';find('fb-energy-value').textContent=Math.round((seat?.stamina||0)*100)+'%';const own=g.ball.owner===current.me,carrier=g.seats.find(p=>p.id===g.ball.owner);const recipient=own&&seat&&g.rules===2?footballPassTarget(g.seats,seat):null;const possession=own?'⚽ Tienes el balón'+(recipient?' · Pase: '+recipient.name:''):carrier?'⚽ '+carrier.name+' · '+teamNames[carrier.team]:g.ball.y>1.2?'⚽ Balón aéreo':'⚽ Balón libre';if(find('fb-possession').textContent!==possession)find('fb-possession').textContent=possession;find('fb-possession').classList.toggle('mine',own);
  find('fb-spectator').hidden=playable||g.phase==='finished';find('fb-spectator').textContent=g.role==='reserve'?'¡Estás en la banca! Puedes entrar por un compañero que salga o en el entretiempo.':'Estás observando el partido en directo.';
  const st=g.stats,live=find('fb-live-stats');live.hidden=!playable||!st||g.rules!==2;if(!live.hidden){const v='⚽ '+st.goals+' · 🎯 '+st.shots+' tiros · 🤝 '+st.passesCompleted+'/'+st.passes+' pases · 🛡 '+st.tackles;if(live.textContent!==v)live.textContent=v;}
  const summary=find('fb-summary');summary.hidden=g.phase!=='finished';root.querySelector('.football-screen').classList.toggle('football-finished',!summary.hidden);find('fb-possession').hidden=!summary.hidden;
  if(!summary.hidden&&summary.dataset.seq!==String(g.seq)){
   summary.dataset.seq=g.seq;const participated=!!st&&(g.rules!==2||footballParticipated(st)),win=participated?footballWin(g.score,st.team):null;
   const title=g.winner===null?'¡Empate!':participated&&win?'¡Ganaste!':'Ganó el equipo '+teamNames[g.winner],points=participated?footballPoints(st,win):0;
   const details=g.rules===2&&participated?`<div class="football-final-stats"><span><b>${st.goals}</b>Goles</span><span><b>${st.assists}</b>Asistencias</span><span><b>${st.shots}</b>Tiros / globitos</span><span><b>${st.passesCompleted}/${st.passes}</b>Pases completos</span><span><b>${st.tackles}</b>Robos</span><span><b>${st.saves}</b>Atajadas</span><span><b>${Math.round(st.possessionMs/1000)} s</b>Posesión</span><span><b>${Math.round(st.distance)} m</b>Recorrido en cancha</span></div>`:'';
   summary.innerHTML=`<h2 id="fb-result-title" tabindex="-1">${title} · ${g.score.join('–')}</h2><p>${participated?(g.rules===2?points+' puntos · '+Math.round(st.playMs/1000)+' s jugados':st.goals+' goles · '+st.assists+' asistencias · '+points+' puntos'):st?'Sin participación registrada · 0 puntos':'Gracias por acompañar al equipo.'}</p>${details}<div class="football-result-actions"><button class="btn btn-primary" id="fb-again">${current.code==='SOLO'?'Jugar de nuevo':current.hostId===current.me?'Volver a la sala':'Salir'}</button><button type="button" class="btn btn-outline" data-dare="football">Compartir juego</button></div>`;
   find('fb-again').onclick=()=>{if(current.code==='SOLO'||current.hostId===current.me)send({type:'replay'}).catch(e=>toast(e.message));else onExit()};find('fb-result-title').focus({preventScroll:true});window.scrollTo(0,0)
  }
  const sig=JSON.stringify([g.seats.map(s=>[s.id,s.team]),g.reserves,g.observers]);
  if(sig!==rosterKey){rosterKey=sig;find('fb-rosters').innerHTML=`<div class="fb-roster-teams">${[0,1].map(t=>`<div class="fb-roster-team" style="--team:${palette[t]}"><b>Equipo ${teamNames[t]}</b><div>${g.seats.filter(s=>s.team===t).map(s=>`<span>${avatarBadge(s.look)} ${esc(s.name)}${s.id===current.me?' (tú)':s.bot?' · Bot':''}</span>`).join('')}</div></div>`).join('')}</div><div class="fb-bench"><b>Suplentes (${g.reserves.length})</b> ${g.reserves.map(r=>esc(r.name)).join(' · ')||'Sin suplentes'}<br><b>Observadores (${g.observers.length})</b> ${g.observers.map(r=>esc(r.name)).join(' · ')||'Sin observadores'}</div>`}
  if(g.event?.seq!==eventSeen){eventSeen=g.event?.seq;if(g.event.kind==='goal')Audio.sfx('football-goal');else if(g.event.kind==='play')Audio.sfx('football-whistle');else if(['shoot','pass','tackle','lob','save','sub'].includes(g.event.kind))Audio.sfx('football-'+g.event.kind);else if(g.event.kind==='end')Audio.sfx('finish');}
 }
 function animate(t){
  if(dead)return;frameId=requestAnimationFrame(animate);const gap=t-lastFrame;if(gap<scene.framePeriod())return;lastFrame=t;
  const label=find('fb-event');let msg='';if(g.phase==='kickoff')msg=Math.max(1,Math.ceil((g.until-now())/1000));else if(g.phase==='goal')msg='¡GOOOL! '+teamNames[g.event.team??0]+(g.event.scorer?' · '+g.event.scorer:'');else if(g.phase==='halftime')msg='ENTRETIEMPO';else if(g.phase==='finished')msg='FINAL';else if(g.event?.kind==='sub'&&now()-g.event.at<2000)msg='Cambio · '+g.event.in;else if(g.event?.kind==='save'&&now()-g.event.at<1200)msg='¡Atajada! '+g.event.player;
  if(label.textContent!==msg)label.textContent=msg;label.hidden=!msg;
  if(chargeStart)find('fb-charge').style.width=Math.round(clamp((performance.now()-chargeStart)/720,0,1)*100)+'%';
  if(cameraMode==='close'){const svg=find('fb-radar-players'),dot=(x,z,color,r=2.4)=>'<circle cx="'+(34+x*1.94).toFixed(1)+'" cy="'+(49+z*1.92).toFixed(1)+'" r="'+r+'" fill="'+color+'"/>';svg.innerHTML=g.seats.map(p=>dot(p.x,p.z,p.id===current.me?'#ffe16a':palette[p.team])).join('')+dot(g.ball.x,g.ball.z,'#fff',2);}
  scene.draw(g,current.me,{...worldDirection(),charge:chargeStart?clamp((performance.now()-chargeStart)/720,0,1):0},Math.min(.1,gap/1000),t,(t-receivedAt)/1000,now());
 }
 render();window.scrollTo(0,0);frameId=requestAnimationFrame(animate);
 return {update(next){if(next.football.seq<g.seq&&next.football.matchId===g.matchId)return;current=next;g=next.football;receivedAt=performance.now();seq=Math.max(seq,g.inputSeq+1);if(g.inputSeq>=retryPacket?.inputSeq||g.phase!=='playing')retryPacket=null;render()},destroy(){dead=true;clearInterval(inputTimer);cancelAnimationFrame(frameId);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);scene.destroy();}};
}
