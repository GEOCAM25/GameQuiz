import {avatarThumbnail,characterFor} from './characters.mjs'
import {HOCKEY_DT,HOCKEY_ARENAS,HOCKEY_SKILLS,HOCKEY_MODES,hockeyOptions,createHockey,stepHockey,hockeyTarget,hockeyResult,hockeyProjection,hockeyQualityCeiling,hockeyGuide} from './hockey-core.mjs'
import {Audio} from './audio.mjs'
import {esc,storage} from './ui.mjs'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const teams=[{name:'Azul',light:'#b8f3ff',main:'#3a9eff',dark:'#153b86'},{name:'Rojo',light:'#ffddd4',main:'#f25566',dark:'#9b244c'}]
function path(c,points,fill,stroke,width=1){c.beginPath();for(const [i,p] of points.entries()){if(i)c.lineTo(...p);else c.moveTo(...p)}c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function round(c,x,y,w,h,r,fill){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);c.fillStyle=fill;c.fill()}
function circle(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
function line(c,a,b,col,width=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function worldRect(c,P,a,b,x,y,color,stroke=null,sw=1){path(c,[P.point(a,b),P.point(x,b),P.point(x,y),P.point(a,y)],color,stroke,sw)}
function worldRing(c,P,x,y,r,col,width=1,fill=null){const ps=[];for(let i=0;i<56;i++){const a=i*Math.PI/28;ps.push(P.point(x+r*Math.cos(a),y+r*Math.sin(a)))}path(c,ps,fill,col,width)}
function paintBoard(c,w,h,P,arena){
 const theme=HOCKEY_ARENAS[arena],pal=theme.palette,neon=arena==='neon',wood=arena==='wood',s=P.scale;
 const bg=c.createRadialGradient(w*.5,h*.5,10,w*.5,h*.5,Math.max(w,h)*.72);bg.addColorStop(0,pal[2]);bg.addColorStop(1,pal[3]);c.fillStyle=bg;c.fillRect(0,0,w,h);
 // Room lighting, arcade flooring and small LED beacons.
 c.save();c.globalAlpha=.18;for(let i=0;i<w;i+=30)line(c,[i,0],[i,h],pal[4],1);for(let j=0;j<h;j+=30)line(c,[0,j],[w,j],pal[4],1);c.restore();
 // Different surroundings per club: subtle parquet, luminous arcade rails or frosted facets.
 c.save();c.globalAlpha=.23;
 if(wood){for(let y=0;y<h;y+=26){line(c,[0,y],[w,y],'#f7be7640',2);for(let x=(Math.round(y/26)%2)*27;x<w;x+=54)line(c,[x,y],[x,y+26],'#321c295e',1.3)}}
 else if(neon){for(let i=0;i<5;i++){const x=w*(i+.5)/5;const grad=c.createLinearGradient(x,0,x+42,0);grad.addColorStop(0,'#a46cff00');grad.addColorStop(.5,'#a46cff42');grad.addColorStop(1,'#a46cff00');c.fillStyle=grad;c.fillRect(x,0,42,h)}}
 else {for(let i=0;i<7;i++){const x=w*i/6;path(c,[[x-25,0],[x+8,0],[x+h*.21,h],[x+h*.18,h]],'#96ecff35')}}
 c.restore();
 const corners=[P.point(-56,-81),P.point(56,-81),P.point(56,81),P.point(-56,81)];
 const depth=P.angle?s*2.8:s*1.35;const bottom=corners.map(([x,y])=>[x+s*.55,y+depth]);
 path(c,bottom,pal[3]);for(let i=0;i<4;i++){const j=(i+1)%4;path(c,[corners[i],corners[j],bottom[j],bottom[i]],i%2?pal[2]:pal[3]);}
 c.save();c.shadowBlur=22;c.shadowColor='#0009';c.shadowOffsetY=7;path(c,corners,pal[3],pal[4],s*.7);c.restore();
 worldRect(c,P,-55,-80,55,80,pal[2],pal[4],s*.65);
 worldRect(c,P,-52.4,-77.5,52.4,77.5,pal[3],neon?'#b29aff':'#fff2',s*.45);
 const boardGrad=c.createLinearGradient(0,0,w,h);boardGrad.addColorStop(0,pal[0]);boardGrad.addColorStop(.55,pal[1]);boardGrad.addColorStop(1,pal[0]);
 worldRect(c,P,-50,-75,50,75,boardGrad,neon?'#ac9aff':'#fff8',s*.28);
 c.save();path(c,[P.point(-50,-75),P.point(50,-75),P.point(50,75),P.point(-50,75)],null);c.clip();
 if(wood){for(let x=-45;x<50;x+=6.2){line(c,P.point(x,-75),P.point(x,75),'#8a4e2929',Math.max(.5,s*.13));for(let y=-68;y<73;y+=21)line(c,P.point(x+.4,y),P.point(x+3.8,y+1),'#8a4e2930',.8)}}
 else {for(let x=-45;x<=45;x+=7)for(let y=-70;y<=70;y+=7){const p=P.point(x,y);circle(c,...p,Math.max(.45,s*.09),neon?'#b4a3ff38':'#14466b30')}}
 const ink=neon?'#ad93ff':wood?'#a45c43':'#277ba9',mark=neon?'#f3d0ff':wood?'#b35341':'#4188b1';
 for(const d of [-1,1]){
  worldRect(c,P,-50,d*5,50,d*75,d<0?(neon?'#168bff0a':'#56aeef13'):(neon?'#ff396718':'#fb75861a'));
  worldRing(c,P,0,d*59,22,ink,s*.34,neon?'#c48bff19':'#ffffff27');
  for(const xx of [-26,26]){worldRing(c,P,xx,d*38,9.7,ink,s*.26);worldRing(c,P,xx,d*38,1.3,mark,s*.12,mark);}
  worldRect(c,P,-22,d*75,22,d*80,'#091829',pal[4],s*.28);
  for(let x=-19;x<=19;x+=4)line(c,P.point(x,d*75),P.point(x,d*80),d<0?'#69d6ff88':'#ff849188',Math.max(1,s*.2));
  for(const xx of [-22,22]){const p=P.point(xx,d*75);circle(c,...p,s*2.1,pal[3]);circle(c,...p,s*1.55,d<0?'#68e7ff':'#ff7990');}
  for(let i=-59;i<=59;i+=16){const l=P.point(-52,i),r=P.point(52,i);circle(c,...l,s*.6,pal[4]);circle(c,...r,s*.6,pal[4])}
 }
 line(c,P.point(-50,0),P.point(50,0),ink,s*.55);worldRing(c,P,0,0,15,ink,s*.42);worldRing(c,P,0,0,10,mark,s*.22);worldRing(c,P,0,0,1.5,mark,s*.12,mark);
 c.restore();
 // Decorative rail lights are outside the playable clipping rectangle.
 for(const d of [-1,1])for(let y=-63;y<=63;y+=14){const q=P.point(d*53.2,y);circle(c,...q,Math.max(1,s*.63),pal[3]);circle(c,...q,Math.max(.6,s*.34),neon?'#ddd4ff':wood?'#ffdc89':'#a9f5ff');}
 for(const x of [-53,53])for(const y of [-78,78]){const q=P.point(x,y);circle(c,...q,s*1.25,pal[3]);circle(c,...q,s*.76,pal[4]);line(c,[q[0]-s*.4,q[1]],[q[0]+s*.4,q[1]],'#243153',Math.max(.7,s*.15))}
 // Real goal openings interrupt the rail; net and rounded posts match the physics.
 for(const d of [-1,1]){
  worldRect(c,P,-22,d*73,22,d*81,'#061426',d<0?'#5fc4fa':'#ff6b84',s*.36);
  worldRect(c,P,-19.8,d*75.2,19.8,d*81,'#0a2035');
  for(let xx=-18;xx<=18;xx+=4)line(c,P.point(xx,d*75.3),P.point(xx,d*80.8),d<0?'#67dfff9f':'#ff9cad9f',Math.max(.7,s*.16));
  for(let yy=77;yy<=80;yy+=1.5)line(c,P.point(-19.5,d*yy),P.point(19.5,d*yy),'#b8d6e366',Math.max(.55,s*.12));
  for(const xx of [-22,22]){const p=P.point(xx,d*75);circle(c,...p,s*2.2,pal[3]);circle(c,...p,s*1.55,d<0?'#7fe6ff':'#ff8fa2');circle(c,p[0]-s*.3,p[1]-s*.4,s*.46,'#ffffdd')}
  const [gx,gy]=P.point(0,d*78.4);c.save();c.translate(gx,gy);c.rotate(P.land?(d===1?Math.PI/2:-Math.PI/2):(d===1?0:Math.PI));c.font='900 '+Math.max(6,s*1.7)+'px system-ui';c.textAlign='center';c.fillStyle='#eaf8ff';c.fillText('GOL',0,s*.57);c.restore();
 }
 // Brand plate(s) on the rail.
 for(const side of [-1,1]){const p=P.point(side===1?37:-37,side*80),a=P.land?side===1?Math.PI/2:-Math.PI/2:side===1?0:Math.PI;c.save();c.translate(...p);c.rotate(a);c.fillStyle='#fffaf0cc';c.font='900 '+Math.max(7,s*2.2)+'px system-ui';c.textAlign='center';c.fillText('GAMEQUIZ  •  AIR CLUB',0,-s*.5);c.restore()}
}
function arenaPreview(v){return `<svg class="hockey-arena-preview" viewBox="0 0 96 52" aria-hidden="true"><rect x="1" y="1" width="94" height="50" rx="7" fill="${v.palette[2]}" stroke="${v.palette[4]}"/><rect x="5" y="5" width="86" height="42" rx="4" fill="${v.palette[0]}" stroke="${v.palette[3]}"/><path d="M48 5V47" stroke="${v.palette[2]}" stroke-width="2"/><circle cx="48" cy="26" r="9" fill="none" stroke="${v.palette[2]}"/><path d="M5 16H9V36H5ZM91 16H87V36H91Z" fill="${v.palette[3]}"/><circle cx="22" cy="26" r="8" fill="#288df7" stroke="#8fe8ff" stroke-width="2"/><circle cx="74" cy="26" r="8" fill="#ee5575" stroke="#ffb8ca" stroke-width="2"/><circle cx="51" cy="31" r="3.4" fill="#152945" stroke="#b0e9ff"/></svg>`}
function paintPiece(c,P,x,y,i){
 const [X,Y]=P.point(x,y),s=P.scale*(P.angle?1+.18*y/83:1),disc=i<0,r=s*(disc?4:9),color=disc?{light:'#aafaff',main:'#21305b',dark:'#09132b'}:teams[i];
 c.save();c.translate(X,Y);
 c.fillStyle='#04102764';c.beginPath();c.ellipse(s*.9,s*1.1,r*1.05,r*.85,0,0,Math.PI*2);c.fill();
 const depth=s*(disc?.9:1.7);circle(c,0,depth,r,color.dark);
 const ring=c.createRadialGradient(-r*.25,-r*.4,r*.05,0,0,r);ring.addColorStop(0,color.light);ring.addColorStop(.44,color.main);ring.addColorStop(1,color.dark);circle(c,0,0,r,ring);
 c.beginPath();c.arc(0,0,r*.84,0,Math.PI*2);c.lineWidth=Math.max(1,s*.3);c.strokeStyle=disc?'#a2d9f1':'#ffffff8e';c.stroke();
 if(!disc){circle(c,0,-s*.5,r*.58,color.dark);const top=c.createRadialGradient(-r*.16,-r*.23,0,0,-s*.8,r*.48);top.addColorStop(0,color.light);top.addColorStop(.57,color.main);top.addColorStop(1,color.dark);circle(c,0,-s*1.15,r*.46,top);circle(c,-r*.12,-r*.25,r*.12,'#fff7');}
 else {circle(c,0,0,r*.36,'#70e0ff');circle(c,0,0,r*.21,'#152342')}
 c.restore();
}
export function hockeyModernView(root,{exit,record,reduced=false,profile={}}){
 const saved=hockeyOptions(storage.get('hockey-options-v2',{}));
 let options={...saved},g=createHockey(options,Date.now()),phase='setup',gameId=0,finishedId=-1,celebrateUntil=0,now=0,last=0,acc=0,frame=0,lastPaint=0,lastEvent=-1,trail=[],bursts=[],lastWall=0,lastHit=0,rallyCue=0,noticeUntil=0,keys=new Set(),touches=new Map(),w=0,h=0,dpr=1,P=null,dirty=true,dead=false,qualityCap=hockeyQualityCeiling({cores:navigator.hardwareConcurrency||4,memory:navigator.deviceMemory||4,reduced}),slowFrames=0;
 const ctrl=new AbortController(),opts={signal:ctrl.signal};
 root.innerHTML=`<section class="hockey-screen"><div class="hockey-shell">
 <header class="hockey-header"><button type="button" data-hk="exit" aria-label="Salir del hockey">×</button><div><small>AIR CLUB · GAMEQUIZ</small><h1>Hockey de mesa</h1></div><button type="button" data-hk="pause" aria-label="Pausar">Ⅱ</button><button type="button" data-hk="camera" aria-label="Cambiar vista">◉</button></header>
 <div class="hockey-score"><div class="hockey-team blue"><img class="hockey-avatar" data-hk-avatar="blue" alt="" src="${avatarThumbnail({character:'c9'})}"><span>AZUL</span><b data-hk-blue>0</b><small data-hk-opponent>Máquina</small></div><div class="hockey-score-mid"><strong data-hk-time role="timer" aria-live="off">5 goles</strong><small data-hk-mode>Clásico</small></div><div class="hockey-team red"><img class="hockey-avatar" data-hk-avatar="red" alt="" src="${avatarThumbnail(profile.look)}"><span>ROJO</span><b data-hk-red>0</b><small data-hk-name>${esc(profile.name||"Tú / perfil")}</small></div></div>
 <div class="hockey-stage"><canvas tabindex="0" aria-label="Mesa compartida de hockey: desliza sobre tu mitad para mover el mazo. Teclado: WASD azul y flechas rojo."></canvas><div class="hockey-side blue">AZUL</div><div class="hockey-side red">ROJO</div><div data-hk-event class="hockey-event" role="status" hidden></div><div class="hockey-guide-label">Guía aproximada de defensa</div></div>
 <div class="hockey-footer"><span data-hk-tip>Desliza en tu mitad</span><small>WASD azul · Flechas rojo · P pausa · V vista</small><span data-hk-rally>Rally 0</span><span data-hk-live>Tiros 0 · Atajadas 0</span></div>
 <div class="hockey-overlay" role="dialog" aria-modal="true" aria-label="Menú de hockey" tabindex="-1"></div></div></section>`;
 const $=s=>root.querySelector(s),shell=$('.hockey-shell'),stage=$('.hockey-stage'),canvas=$('canvas'),ctx=canvas.getContext('2d'),overlay=$('.hockey-overlay'),event=$('[data-hk-event]'),bg=document.createElement('canvas');
 function setOptions(next){options=hockeyOptions({...options,...next});storage.set('hockey-options-v2',options)}
 function resize(){if(dead)return;const nw=stage.clientWidth,nh=stage.clientHeight;if(nw<30||nh<30)return;w=nw;h=nh;dpr=Math.min(devicePixelRatio||1,qualityCap);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);bg.width=canvas.width;bg.height=canvas.height;P=hockeyProjection(w,h,w>h*1.15,options.view==='angle');shell.classList.toggle('hockey-land',P.land);const b=bg.getContext('2d');b.setTransform(dpr,0,0,dpr,0,0);paintBoard(b,w,h,P,options.arena);dirty=true;haltInputs()}
 function hud(){const blue=$('[data-hk-blue]'),red=$('[data-hk-red]'),timer=$('[data-hk-time]'),mode=$('[data-hk-mode]'),rally=$('[data-hk-rally]');const text=(el,v)=>{v=String(v);if(el.textContent!==v)el.textContent=v};
  text(blue,g.score[0]);text(red,g.score[1]);text(timer,g.options.mode==='goals'?'A '+g.options.goal+' goles':Math.ceil(g.remaining)+' s');text(mode,HOCKEY_MODES[g.options.mode].name);text(rally,'Rally '+g.rally);rally.classList.toggle('hockey-rally-hot',g.rally>=10);text($('[data-hk-live]'),'Tiros '+g.stats[1].shots+' · Atajadas '+g.stats[1].saves);shell.classList.toggle('hockey-urgent',g.options.mode!=='goals'&&g.remaining<=10&&g.phase!=='done');text($('[data-hk-opponent]'),options.solo?'Máquina':'Amigo');shell.classList.toggle('hockey-guide-on',options.solo&&options.skill==='easy');const avatar=$('[data-hk-avatar=blue]'),av=avatarThumbnail({character:options.solo?'c9':'c1'});if(avatar.getAttribute('src')!==av)avatar.src=av;const cam=$('[data-hk=camera]');cam.setAttribute('aria-pressed',String(options.view==='angle'));cam.title=options.view==='angle'?'Vista inclinada · V cambia a cenital':'Vista cenital · V cambia a inclinada';text($('[data-hk-tip]'),options.solo?(options.skill==='easy'?'Guía de defensa · mazo rojo':'Desliza el mazo rojo'):'Cada uno en su mitad');shell.classList.toggle('hockey-local',!options.solo);shell.dataset.quality=qualityCap<=1.25?'ligera':'alta'
 }
 function draw(){if(!P||!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(bg,0,0,w,h);
  if(!reduced&&phase==='play'){for(const [i,p] of trail.entries()){const [x,y]=P.point(p.x,p.y);circle(ctx,x,y,P.scale*(1.4+2.3*i/Math.max(1,trail.length)),`rgba(112,216,255,${.03+i*.022})`)}}
  if(options.solo&&options.skill==='easy'&&g.phase==='play'&&phase==='play'){const points=hockeyGuide(g.puck);if(points.length>1){ctx.save();ctx.strokeStyle=options.arena==='neon'?'#a8f4ffcc':'#206d9dcc';ctx.lineWidth=Math.max(1.5,P.scale*.36);ctx.setLineDash([4,6]);ctx.beginPath();points.forEach((p,i)=>{const q=P.point(p.x,p.y);if(i)ctx.lineTo(...q);else ctx.moveTo(...q)});ctx.stroke();ctx.setLineDash([]);const dest=P.point(points.at(-1).x,points.at(-1).y);ctx.beginPath();ctx.arc(...dest,P.scale*2.2,0,Math.PI*2);ctx.stroke();ctx.restore()}}
  for(let i=0;i<2;i++){const m=g.paddles[i];paintPiece(ctx,P,m.x,m.y,i)}paintPiece(ctx,P,g.puck.x,g.puck.y,-1);
  if(!reduced){for(const f of bursts){const k=clamp((now-f.at)/500,0,1),[x,y]=P.point(f.x,f.y);ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=f.kind==='goal'?'#ffde72':f.kind==='wall'?'#8feaff':'#ecfbff';ctx.lineWidth=Math.max(1,P.scale*(.55-.3*k));ctx.beginPath();ctx.arc(x,y,P.scale*(4+11*k),0,Math.PI*2);ctx.stroke();if(f.kind==='goal')for(let i=0;i<10;i++){const a=i*Math.PI/5;circle(ctx,x+Math.cos(a)*P.scale*(5+22*k),y+Math.sin(a)*P.scale*(5+22*k),P.scale*(1.2-.6*k),i%2?'#6fe9ff':'#ffd466')}ctx.restore()}}
 }
 function haltInputs(){keys.clear();touches.clear();for(let i=0;i<2;i++){if(i===0&&options.solo)continue;const m=g.paddles[i];hockeyTarget(g,i,m.x,m.y,false)}}
 function setUnderlay(inert){for(const e of shell.children)if(e!==overlay)e.inert=inert;}
 function showOverlay(title,body,cls=''){haltInputs();setUnderlay(true);overlay.className='hockey-overlay '+cls;overlay.hidden=false;overlay.innerHTML=`<div class="hockey-card"><small>GAMEQUIZ · AIR CLUB</small><h2>${title}</h2>${body}</div>`;event.hidden=true;overlay.focus({preventScroll:true})}
 function setup(){phase='setup';$('[data-hk=pause]').disabled=true;$('[data-hk=camera]').disabled=true;g=createHockey(options,Date.now());hud();resize();showOverlay('Hockey de mesa',`<img class="hockey-cover" src="arcade/media/hockey.webp" alt="Mesa de hockey con mazos azul y rojo"><p>Un solo disco y una sola pista. Dos amigos en lados opuestos o contra la máquina.</p>
 <div class="hockey-arenas" role="group" aria-label="Elegir pista">${Object.entries(HOCKEY_ARENAS).map(([k,v])=>`<button type="button" data-arena="${k}" aria-pressed="${options.arena===k}" style="--arena:${v.palette[2]};--accent:${v.palette[4]}"><span class="hockey-arena-art">${arenaPreview(v)}</span><b>${v.icon} ${v.name}</b></button>`).join('')}</div><small data-hk-arena-desc>${esc(HOCKEY_ARENAS[options.arena].desc)}</small>
 <div class="hockey-form"><label>Modo<select data-field="mode">${Object.entries(HOCKEY_MODES).map(([k,v])=>`<option value="${k}" ${options.mode===k?'selected':''}>${v.name}</option>`).join('')}</select></label><label data-goals>Goles para ganar<select data-field="goal">${[3,5,7].map(n=>`<option ${options.goal===n?'selected':''}>${n}</option>`).join('')}</select></label><label>Máquina<select data-field="skill">${Object.entries(HOCKEY_SKILLS).map(([k,v])=>`<option value="${k}" ${options.skill===k?'selected':''}>${v.name}</option>`).join('')}</select></label><label>Vista<select data-field="view"><option value="top" ${options.view==='top'?'selected':''}>Cenital</option><option value="angle" ${options.view==='angle'?'selected':''}>Inclinada 2.5D</option></select></label></div>
 <div class="hockey-actions"><button data-hk="one" class="btn btn-primary">🤖 Contra la máquina</button><button data-hk="two" class="btn btn-outline">👥 Dos en este teléfono</button></div><button data-hk="exit" class="btn-text">Volver a juegos</button><small class="hockey-keys">PC: WASD azul · Flechas rojo · P para pausa.</small>`,'hockey-setup');$('[data-goals]').hidden=options.mode!=='goals';}
 function start(solo=options.solo){Audio.unlock();setOptions({solo});g=createHockey(options,Math.floor(Date.now()+Math.random()*2147483647));gameId++;celebrateUntil=0;lastEvent=-1;trail=[];bursts=[];rallyCue=0;noticeUntil=0;acc=0;last=performance.now();phase='play';overlay.hidden=true;setUnderlay(false);$('[data-hk=pause]').disabled=false;$('[data-hk=camera]').disabled=false;resize();hud();dirty=true;canvas.focus({preventScroll:true})}
 function pause(reason=''){if(phase!=='play')return;phase='pause';showOverlay('Partida pausada',`<div class="hockey-pause-score">🔵 ${g.score[0]} : ${g.score[1]} 🔴</div><p>${reason||'El reloj y el disco se han detenido.'}</p><button class="btn btn-primary" data-hk="resume">Continuar</button><button class="btn btn-outline" data-hk="setup">Nueva partida</button><button class="btn-text" data-hk="exit">Salir</button>`)}
 function resume(){if(phase!=='pause')return;phase='play';overlay.hidden=true;setUnderlay(false);last=performance.now();acc=0;dirty=true;canvas.focus({preventScroll:true})}
 function exitAsk(){if(phase==='play'||phase==='pause'){phase='pause';showOverlay('¿Salir del hockey?',`<p>La partida no se guardará como completada.</p><button class="btn btn-primary" data-hk="resume">Seguir jugando</button><button class="btn btn-outline" data-hk="leave">Salir al menú</button>`)}else exit()}
 function commitFinish(){const result=hockeyResult(g,1);if(finishedId!==gameId){finishedId=gameId;if(result.participated)record(result.score,g.score[0]+g.score[1],`Rojo ${g.score[1]} · ${g.score[0]} Azul · ${HOCKEY_ARENAS[options.arena].name}`,options.solo?'solo':'shared',result.win,result);}return result;}
 function finish(){if(phase==='done')return;phase='done';$('[data-hk=pause]').disabled=true;$('[data-hk=camera]').disabled=true;const result=commitFinish(),won=result.win===true,draw=result.win==null;hud();
  showOverlay(draw?'¡Empate!':options.solo?(won?'¡Ganaste!':'Ganó la máquina'):(won?'¡Gana Rojo!':'¡Gana Azul!'),`<div class="hockey-finale"><div class="hockey-final-avatars"><img src="${avatarThumbnail({character:options.solo?'c9':'c1'})}" alt="${options.solo?'Robot rival':'Avatar amigo'}"><span>${draw?'🤝':won?'🏆':'⭐'}</span><img src="${avatarThumbnail(profile.look)}" alt="${esc(characterFor(profile.look).name)}"></div><strong>${g.score[0]} : ${g.score[1]}</strong><small>Azul · Rojo · ${g.reason==='time'?'Tiempo cumplido':g.reason==='limit'?'Límite de partida':'Meta de goles'}</small><b>${result.score.toLocaleString('es-CL')} pts · perfil rojo</b>${result.participated?'':'<small>Sin movimientos registrados · no suma XP</small>'}</div><div class="hockey-stats">${[[result.goals,'Goles'],[result.saves,'Atajadas'],[result.shots,'Tiros'],[result.bankGoals,'De rebote'],[result.longestRally,'Rally máximo'],[result.maxSpeed,'Vel. disco']].map(([v,k])=>`<div><strong>${v}</strong><small>${k}</small></div>`).join('')}</div><button data-hk="again" class="btn btn-primary">Revancha</button><button data-hk="setup" class="btn btn-outline">Cambiar pista o modo</button><button data-dare="hockey" class="btn-text">Compartir juego</button><button data-hk="leave" class="btn-text">Volver a juegos</button>`,'hockey-result');dirty=true}
 function processEvents(){for(const e of g.events){if(e.seq<=lastEvent)continue;lastEvent=e.seq;
  if((e.kind==='hit'||e.kind==='clash')&&now-lastHit>50){lastHit=now;Audio.sfx('hockey-hit');if(!reduced)bursts.push({...e,at:now});}
  if(e.kind==='wall'&&now-lastWall>65){lastWall=now;Audio.sfx('hockey-wall');if(!reduced)bursts.push({...e,at:now});}
  if(e.kind==='goal'){shell.classList.add('hockey-goal-flash');Audio.sfx(e.bank?'hockey-bank':'hockey-goal');noticeUntil=now+1500;event.textContent='¡Gol '+teams[e.i].name+(e.bank?' de rebote':'')+'!';event.hidden=false;if(!reduced)bursts.push({...e,kind:'goal',at:now});}
  if(e.kind==='faceoff'){rallyCue=0;haltInputs();}if(e.kind==='hit'||e.kind==='clash'){const milestone=[10,20,40].filter(n=>g.rally>=n).at(-1)||0;if(milestone>rallyCue){rallyCue=milestone;Audio.sfx('hockey-rally');}}if(e.kind==='count')Audio.sfx('hockey-count');if(e.kind==='serve'){Audio.sfx('hockey-serve');event.textContent='¡YA!';noticeUntil=now+480;event.hidden=false}
  if(e.kind==='stall'){noticeUntil=now+1050;event.textContent='Disco detenido · nuevo saque';event.hidden=false}
  if(e.kind==='finish')Audio.sfx(g.winner===1?'hockey-win':'hockey-end');
 }}
 function step(dt){if(g.phase==='play'&&P){
  const move=(i,l,r,u,d)=>{const dx=Number(keys.has(r))-Number(keys.has(l)),dy=Number(keys.has(d))-Number(keys.has(u));if(!dx&&!dy)return;const a=P.vector(dx,dy),m=g.paddles[i],len=Math.hypot(a.x,a.y)||1;hockeyTarget(g,i,m.x+a.x/len*178*dt,m.y+a.y/len*178*dt)};
  if(!options.solo)move(0,'a','d','w','s');move(1,'arrowleft','arrowright','arrowup','arrowdown')
 }
 stepHockey(g,dt);processEvents();if(g.phase==='faceoff'&&now>=noticeUntil){const text=String(Math.max(1,Math.ceil(g.countdown)));if(event.textContent!==text)event.textContent=text;event.hidden=false}else if(g.phase==='play'&&now>=noticeUntil)event.hidden=true;if(now>=noticeUntil)shell.classList.remove('hockey-goal-flash');
 if(g.phase==='done'){if(!reduced&&g.events.at(-2)?.kind==='goal'){commitFinish();phase='celebrate';celebrateUntil=now+650;$('[data-hk=pause]').disabled=true;$('[data-hk=camera]').disabled=true;event.hidden=false;dirty=true;return}finish();return}}
 function loop(t){if(dead)return;now=t;if(phase==='play'){if(!document.hidden&&last){slowFrames=t-last>32?Math.min(120,slowFrames+1):Math.max(0,slowFrames-2);if(slowFrames>=60&&qualityCap>1.15&&devicePixelRatio>1.15&&!touches.size&&!keys.size){qualityCap=1.15;slowFrames=0;resize()}}acc+=Math.min(.075,Math.max(0,(t-(last||t))/1000));while(acc>=HOCKEY_DT&&phase==='play'){step(HOCKEY_DT);acc-=HOCKEY_DT}if(t-lastPaint>=16){if(!reduced&&g.phase==='play'){trail.push({x:g.puck.x,y:g.puck.y});if(trail.length>10)trail.shift()}else trail=[];bursts=bursts.filter(f=>t-f.at<500).slice(-10);dirty=true;lastPaint=t}}if(phase==='celebrate'){bursts=bursts.filter(f=>t-f.at<500);dirty=true;if(t>=celebrateUntil)finish()}if(dirty){hud();draw();dirty=false}last=t;frame=requestAnimationFrame(loop)}
 function localPoint(e){const r=canvas.getBoundingClientRect();return P.world((e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height)}
 function pointer(e){if(phase!=='play'||!P||g.phase==='done')return;e.preventDefault();const v=localPoint(e),i=options.solo?1:v.y>=0?1:0;if(options.solo&&v.y< -5||touches.has(e.pointerId)||[...touches.values()].some(t=>t.i===i))return;const m=g.paddles[i];try{canvas.focus({preventScroll:true})}catch{}touches.set(e.pointerId,{i,x:v.x,y:v.y,mx:m.x,my:m.y});try{canvas.setPointerCapture(e.pointerId)}catch{}}
 canvas.addEventListener('pointerdown',pointer,opts);
 canvas.addEventListener('pointermove',e=>{const t=touches.get(e.pointerId);if(!t||phase!=='play'||!P)return;e.preventDefault();const v=localPoint(e);hockeyTarget(g,t.i,t.mx+(v.x-t.x),t.my+(v.y-t.y))},opts);
 const release=e=>{const t=touches.get(e.pointerId);if(t){const m=g.paddles[t.i];hockeyTarget(g,t.i,m.x,m.y,false)}touches.delete(e.pointerId)};for(const a of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(a,release,opts);
 root.addEventListener('click',e=>{const arena=e.target.closest('[data-arena]')?.dataset.arena;if(arena){setOptions({arena});for(const b of root.querySelectorAll('[data-arena]'))b.setAttribute('aria-pressed',String(b.dataset.arena===options.arena));$('[data-hk-arena-desc]').textContent=HOCKEY_ARENAS[options.arena].desc;resize();return}const a=e.target.closest('[data-hk]')?.dataset.hk;if(!a)return;if(a==='one'||a==='two')start(a==='one');else if(a==='again')start();else if(a==='pause')pause();else if(a==='resume')resume();else if(a==='setup')setup();else if(a==='exit')exitAsk();else if(a==='leave')exit();else if(a==='camera'&&phase==='play'){setOptions({view:options.view==='top'?'angle':'top'});resize();hud();}},opts);
 root.addEventListener('change',e=>{const field=e.target.dataset.field;if(!field)return;setOptions({[field]:e.target.value});if(field==='mode')$('[data-goals]').hidden=options.mode!=='goals';if(field==='view')resize()},opts);
 window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||e.target?.isContentEditable)return;if(key==='v'&&!e.repeat&&phase==='play'){e.preventDefault();setOptions({view:options.view==='top'?'angle':'top'});resize();hud();return}if(key==='escape'&&!e.repeat){if(phase==='play'||phase==='pause'){e.preventDefault();if(phase==='pause')resume();else pause()}return}if(key==='p'&&!e.repeat){e.preventDefault();if(phase==='pause')resume();else pause();return}if(phase==='play'&&['a','d','s','w','arrowleft','arrowright','arrowup','arrowdown'].includes(key)){e.preventDefault();if(!keys.has(key)&&g.phase==='play'&&P){const i=key.startsWith('arrow')?1:0;if(i===1||!options.solo){const vector={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[key],v=P.vector(...vector),m=g.paddles[i];hockeyTarget(g,i,m.x+v.x*2.7,m.y+v.y*2.7)}}keys.add(key)}},opts);
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),opts);window.addEventListener('blur',haltInputs,opts);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('Pausado al ocultar la aplicación.')},opts);
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;if(observer)observer.observe(stage);else window.addEventListener('resize',resize,opts);setup();frame=requestAnimationFrame(loop);
 return {destroy(){dead=true;cancelAnimationFrame(frame);observer?.disconnect();ctrl.abort();keys.clear();touches.clear();root.replaceChildren()}};
}
