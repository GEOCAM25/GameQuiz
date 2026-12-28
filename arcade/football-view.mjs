import {footballRenderTarget} from './football-motion.mjs'
import {stage} from './world.mjs'
import {createAvatarFactory} from './avatar-model.mjs'
import {avatarBadge} from './characters.mjs'
import {FOOTBALL_W,FOOTBALL_L,GOAL_W} from './football.mjs'
import {esc,toast} from './ui.mjs'
import {Audio} from './audio.mjs'
const palette=['#426bf0','#ff615b'],teamNames=['Azul','Coral'],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function fieldScene(canvas,labels,reduced){
 const w=stage(canvas,'#b8e8ff',true),{T,camera,scene,box,disc,orb,group}=w;
 canvas.style.background='linear-gradient(#26145440,#19154f80),url(arcade/media/world-arena.webp) center/cover';
 const halfW=FOOTBALL_W/2,halfL=FOOTBALL_L/2;
 // Turf stripes, raised arena, painted field and real goal nets.
 box('#142e5b',0,-1.2,0,FOOTBALL_W+10,2.2,FOOTBALL_L+12);
 box('#d1e8a4',0,-.09,0,FOOTBALL_W+3,.25,FOOTBALL_L+3);
 for(let i=0;i<12;i++){
  const z=-halfL+(i+.5)*FOOTBALL_L/12
  for(let j=0;j<6;j++)box((i+j)%2?'#1f9f60':'#30b567',-halfW+(j+.5)*FOOTBALL_W/6,.06,z,FOOTBALL_W/6+.005,.12,FOOTBALL_L/12+.005)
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
  for(let row=0;row<3;row++){const x=side*(halfW+2.6+row*.94);box(row%2?'#566adb':'#34438f',x,.25+row*.64,0,1.05,.75+row*.45,FOOTBALL_L+4);
   for(let i=0;i<32;i++){
    const z=(i-15.5)*FOOTBALL_L/32,y=.91+row*.78
    const team=palette[+(z<0)]
    orb(i%3?team:'#fff2b7',x,y-.12,z,.44,.5,.46)
    orb(['#fec65e','#f39866','#9bafff','#edfff2'][(i+row*3)%4],x,y+.38,z,.33,.33,.33)
   }}
  box('#f9ca45',side*(halfW+1.8),.6,0,.22,1.2,FOOTBALL_L+3);
  for(const z of [-17,17]){box('#34416d',side*(halfW+4),3,z,.25,6,.25);box('#edf7ff',side*(halfW+4),6.15,z,1.9,.56,1.4);for(let i=-1;i<=1;i++)box('#ffef9b',side*(halfW+4)+i*.54,6.08,z+.71,.4,.3,.04);}
 }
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
 const factory=createAvatarFactory(T,{lod:'low',merge:w.webgl}),models=new Map(),ball=group();orb('#fffff3',0,0,0,.46,.46,.46,ball);
 for(const [x,y,z] of [[0,.43,0],[0,-.43,0],[.43,0,0],[-.43,0,0],[0,0,.43],[0,0,-.43]])orb('#253254',x,y,z,.14,.14,.14,ball);
 const ballShadow=disc('#167347',0,.18,0,.51,.02,.51,group());
 const position=new T.Vector3();
 function resize(aspect){const wide=aspect>1.28;const vw=wide?FOOTBALL_L+9:FOOTBALL_W+10,vh=wide?FOOTBALL_W+14:FOOTBALL_L+9,height=Math.max(vh*.85,vw/aspect);camera.position.set(wide?47:0,65,wide?0:47);camera.lookAt(0,0,0);camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;}
 function remove(id){const m=models.get(id);if(!m)return;scene.remove(m.root);m.avatar.dispose?.();m.label.remove();models.delete(id);}
 function ensure(s){
  if(models.has(s.id))return models.get(s.id);
  const root=group(),avatar=factory.build(s.look,{lod:'low'});root.add(avatar.root);avatar.root.scale.setScalar(1.49);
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
   const target=footballRenderTarget(s,{phase:g.phase,own:local,input:local?{...predict,hasBall:g.ball.owner===s.id}:null,age}),px=target.x,pz=target.z;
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
   const strike=['shoot','pass','tackle'].includes(g.event?.kind)&&g.event.player===s.name&&g.event.team===s.team?Math.max(0,1-(serverNow-g.event.at)/380):0;
   m.avatar.legs?.forEach((o,i)=>o.rotation.x=stride*(i?1:-1)+(i===0&&!reduced?strike*.8:0));m.avatar.arms?.forEach((o,i)=>o.rotation.x=-stride*(i?1:-1)*.75+(!reduced?strike*(i?.27:-.31):0));m.avatar.root.position.y=moving?Math.abs(stride)*.12:0;
   m.label.classList.toggle('football-me',s.id===me);m.label.classList.toggle('football-owner',g.ball.owner===s.id);
  }
  const owned=models.get(g.ball.owner);
  const targetX=owned?owned.x+Math.sin(owned.angle)*.92:g.ball.x,targetZ=owned?owned.z+Math.cos(owned.angle)*.92:g.ball.z;
  ball.position.x+=(targetX-ball.position.x)*clamp(dt*17,0,1);ball.position.z+=(targetZ-ball.position.z)*clamp(dt*17,0,1);
  ball.position.y=.62+(owned&&!reduced?.075*Math.abs(Math.sin(owned.step)):0)
  const travelX=ball.position.x-(ball.userData.x??ball.position.x),travelZ=ball.position.z-(ball.userData.z??ball.position.z)
  ball.userData.x=ball.position.x;ball.userData.z=ball.position.z
  if(!reduced){ball.rotation.x+=travelZ/.46;ball.rotation.z-=travelX/.46}
  ballShadow.position.x=ball.position.x;ballShadow.position.z=ball.position.z;
  w.draw(resize);
  for(const m of models.values()){position.set(m.x,3.52,m.z).project(camera);m.label.style.left=((position.x+1)*50)+'%';m.label.style.top=((1-position.y)*50)+'%';}
 }
 return {draw,destroy(){for(const id of [...models.keys()])remove(id);factory.dispose();w.destroy();},webgl:w.webgl}
}
export function footballView(root,state,{send,onExit,now=Date.now,reduced=false}={}){
 let current=state,g=state.football,seq=Math.max(g.inputSeq+1,1),kick=null,sprint=false,dx=0,dz=0,busy=false,dead=false,lastSent=0,lastControl='',lastFrame=0,frameId,eventSeen=0,keys=new Set(),pointer=null,rosterKey='',receivedAt=performance.now();
 root.innerHTML=`<section class="football-screen"><header class="football-hud"><button type="button" class="football-exit" aria-label="Salir de la partida">×</button><div class="football-score"><span class="football-blue">AZUL <b id="fb-blue">0</b></span><strong id="fb-clock">3:00</strong><span class="football-coral"><b id="fb-coral">0</b> CORAL</span></div><span class="football-half" id="fb-half">1T</span></header><div class="football-title"><span id="fb-format"></span><span id="fb-role"></span></div><div class="football-pitch"><canvas id="football-canvas" aria-label="Cancha de fútbol 3D"></canvas><div class="football-labels"></div><div class="football-event" id="fb-event" role="status"></div></div><div id="fb-controls" class="football-controls"><div class="football-steer"><div id="fb-joystick" class="football-joystick" role="group" aria-label="Palanca de movimiento"><div id="fb-stick"></div><span>✦</span></div><small>Mover · WASD / flechas</small></div><div class="football-buttons"><button class="football-sprint" id="fb-sprint">⚡ Correr <small>Shift</small></button><button id="fb-pass">Pase <small>E</small></button><button id="fb-shoot">Disparar <small>Espacio</small></button><button id="fb-tackle">Quitar <small>Q</small></button></div></div><div class="football-energy" id="fb-energy"><span>ENERGÍA</span><div><i></i></div></div><div class="football-spectator" id="fb-spectator" hidden></div><div class="football-summary" id="fb-summary" hidden></div><section class="football-rosters" id="fb-rosters"></section><p class="football-tip">Acércate al balón para controlarlo. Mantén pulsado Correr para acelerar; apunta con la palanca y dispara. Las bandas tienen rebote arcade.</p></section>`;
 const find=id=>root.querySelector('#'+id),canvas=find('football-canvas'),labels=root.querySelector('.football-labels'),scene=fieldScene(canvas,labels,reduced);
 const mySeat=()=>g.seats.find(s=>s.id===current.me);
 const worldDirection=()=>canvas.clientWidth/Math.max(1,canvas.clientHeight)>1.28?{dx:dz,dz:-dx,sprint}:{dx,dz,sprint};
 function pad(){const stick=find('fb-stick');stick.style.transform=`translate(${dx*32}px,${dz*32}px)`;}
 function keyMove(){const h=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0),v=(keys.has('ArrowDown')||keys.has('KeyS')?1:0)-(keys.has('ArrowUp')||keys.has('KeyW')?1:0),n=Math.hypot(h,v)||1;if(pointer===null){dx=h/n;dz=v/n;pad()}sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')||find('fb-sprint').classList.contains('held');}
 function command(k){if(g.role!=='player'||g.phase!=='playing')return;kick=k;Audio.unlock?.();Audio.sfx('tap');transmit(true);}
 const keydown=e=>{if(document.querySelector('dialog[open]')||g.role!=='player'||current.phase!=='football')return;if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space','KeyE','KeyQ'].includes(e.code)){e.preventDefault();keys.add(e.code);keyMove();if(!e.repeat){if(e.code==='Space')command('shoot');if(e.code==='KeyE')command('pass');if(e.code==='KeyQ')command('tackle');}transmit(false);}};
 const keyup=e=>{keys.delete(e.code);keyMove();};
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
 const reset=()=>{keys.clear();dx=dz=0;sprint=false;pointer=null;find('fb-sprint').classList.remove('held');pad();};window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
 const joy=find('fb-joystick');
 const track=e=>{const r=joy.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.37),z=(e.clientY-r.top-r.height/2)/(r.height*.37),n=Math.max(1,Math.hypot(x,z));dx=x/n;dz=z/n;pad();};
 joy.onpointerdown=e=>{e.preventDefault();Audio.unlock?.();pointer=e.pointerId;joy.setPointerCapture(e.pointerId);track(e);transmit(false);};joy.onpointermove=e=>{if(pointer===e.pointerId)track(e);};joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;dx=dz=0;keyMove();pad()}};
 for(const [id,k] of [['fb-pass','pass'],['fb-shoot','shoot'],['fb-tackle','tackle']])find(id).onclick=()=>command(k);
 const run=find('fb-sprint');run.onpointerdown=e=>{e.preventDefault();run.setPointerCapture(e.pointerId);run.classList.add('held');sprint=true;};run.onpointerup=run.onpointercancel=run.onlostpointercapture=()=>{run.classList.remove('held');keyMove()};
 root.querySelector('.football-exit').onclick=onExit;
 async function transmit(force){
  if(dead||busy||document.hidden||g.role!=='player'||g.phase!=='playing'||current.phase!=='football')return;
  const t=performance.now(),period=current.code==='SOLO'?75:400,control=[dx.toFixed(2),dz.toFixed(2),sprint].join(':');if(t-lastSent<period)return;
  if(!kick&&control===lastControl&&Math.hypot(dx,dz)<.05&&t-lastSent<1500)return;lastControl=control;
  const k=kick;kick=null;lastSent=t;busy=true;
  try{await send({type:'football',matchId:g.matchId,inputSeq:seq++,...worldDirection(),sprint,kick:k});}catch(e){if(current.phase==='football'&&!dead&&e.status&&e.status!==429&&e.status!==409)toast(e.message)}finally{busy=false}
 }
 const inputTimer=setInterval(()=>transmit(false),current.code==='SOLO'?80:410);
 function formatClock(){const sec=Math.max(0,Math.ceil(g.duration-g.playMs/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
 function render(){
  find('fb-blue').textContent=g.score[0];find('fb-coral').textContent=g.score[1];find('fb-clock').textContent=formatClock();find('fb-half').textContent=g.half+'T';find('fb-format').textContent=g.size+' vs '+g.size+' · Estadio Copa';
  const seat=mySeat(),role=g.role==='player'?'Equipo '+teamNames[g.team]:g.role==='reserve'?'Suplente · '+teamNames[g.team]:'Observador';find('fb-role').textContent=role;
  find('fb-role').style.setProperty('--team',g.team===null?'#475a7c':palette[g.team]);
  const playable=g.role==='player'&&g.phase!=='finished';find('fb-shoot').classList.toggle('has-ball',g.ball.owner===current.me);find('fb-pass').classList.toggle('has-ball',g.ball.owner===current.me);find('fb-controls').hidden=!playable;find('fb-energy').hidden=!playable;find('fb-energy').querySelector('i').style.width=Math.round((seat?.stamina||0)*100)+'%';
  find('fb-spectator').hidden=playable||g.phase==='finished';find('fb-spectator').textContent=g.role==='reserve'?'¡Estás en la banca! Puedes entrar por un compañero que salga o en el entretiempo.':'Estás observando el partido en directo.';
  const summary=find('fb-summary');summary.hidden=g.phase!=='finished';if(!summary.hidden&&summary.dataset.seq!==String(g.seq)){summary.dataset.seq=g.seq;const title=g.winner===null?'¡Empate!':g.winner===g.team&&g.stats?'¡Ganaste!':'Ganó el equipo '+teamNames[g.winner];summary.innerHTML=`<h2>${title} · ${g.score.join('–')}</h2><p>${g.stats?g.stats.goals+' goles · '+g.stats.assists+' asistencias · '+(g.stats.goals*200+g.stats.assists*100+(g.winner===null?100:g.winner===g.stats.team?300:0))+' puntos':'Gracias por acompañar al equipo.'}</p><button class="btn btn-primary" id="fb-again">${current.code==='SOLO'?'Jugar de nuevo':current.hostId===current.me?'Volver a la sala':'Salir'}</button><button type="button" class="btn btn-outline" data-dare="football">Compartir juego</button>`;find('fb-again').onclick=()=>{if(current.code==='SOLO'||current.hostId===current.me)send({type:'replay'}).catch(e=>toast(e.message));else onExit()}}
  const sig=JSON.stringify([g.seats.map(s=>[s.id,s.team]),g.reserves,g.observers]);
  if(sig!==rosterKey){rosterKey=sig;find('fb-rosters').innerHTML=`<div class="fb-roster-teams">${[0,1].map(t=>`<div class="fb-roster-team" style="--team:${palette[t]}"><b>Equipo ${teamNames[t]}</b><div>${g.seats.filter(s=>s.team===t).map(s=>`<span>${avatarBadge(s.look)} ${esc(s.name)}${s.id===current.me?' (tú)':s.bot?' · Bot':''}</span>`).join('')}</div></div>`).join('')}</div><div class="fb-bench"><b>Suplentes (${g.reserves.length})</b> ${g.reserves.map(r=>esc(r.name)).join(' · ')||'Sin suplentes'}<br><b>Observadores (${g.observers.length})</b> ${g.observers.map(r=>esc(r.name)).join(' · ')||'Sin observadores'}</div>`}
  if(g.event?.seq!==eventSeen){eventSeen=g.event?.seq;if(g.event.kind==='goal')Audio.sfx('win');else if(g.event.kind==='play')Audio.sfx('go');else if(g.event.kind==='shoot')Audio.sfx('stroke');else if(g.event.kind==='end')Audio.sfx('finish');}
 }
 function animate(t){
  if(dead)return;frameId=requestAnimationFrame(animate);const gap=t-lastFrame;if(gap<(scene.webgl?30:75))return;lastFrame=t;
  const label=find('fb-event');let msg='';if(g.phase==='kickoff')msg=Math.max(1,Math.ceil((g.until-now())/1000));else if(g.phase==='goal')msg='¡GOOOL! '+teamNames[g.event.team??0];else if(g.phase==='halftime')msg='ENTRETIEMPO';else if(g.phase==='finished')msg='FINAL';else if(g.event?.kind==='sub'&&now()-g.event.at<2000)msg='Cambio · '+g.event.in;
  label.textContent=msg;label.hidden=!msg;
  scene.draw(g,current.me,worldDirection(),Math.min(.1,gap/1000),t,(t-receivedAt)/1000,now());
 }
 render();frameId=requestAnimationFrame(animate);
 return {update(next){if(next.football.seq<g.seq&&next.football.matchId===g.matchId)return;current=next;g=next.football;receivedAt=performance.now();seq=Math.max(seq,g.inputSeq+1);render()},destroy(){dead=true;clearInterval(inputTimer);cancelAnimationFrame(frameId);window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);scene.destroy();}};
}
