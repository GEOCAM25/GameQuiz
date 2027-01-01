import {Audio} from './audio.mjs'
import {dayKey} from './penalty-cup-core.mjs'
import {storage} from './ui.mjs'
import {cleanShareURL,sharePayload} from './share.mjs'
import {orchardMaps,orchardSkins,orchardFruits,orchardSpeeds,orchardDailySeed,orchardDailyMap,orchardCreate,orchardEnqueue,orchardStep,orchardTarget,orchardReplay,orchardProgressRow} from './snake-orchard-core.mjs'
const asset=n=>'arcade/media/snake-orchard-'+n+'.webp'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0],token=()=>[rand(),rand(),rand()].map(n=>n.toString(36)).join('-'),fmt=n=>n.toLocaleString('es-CL')
const modes={expres:'Exprés',recetas:'Recetas',diario:'Diario',escuela:'Escuela'},speeds={tranquilo:'Tranquilo',normal:'Normal',rapido:'Turbo'}
const directions=[['↑','Arriba'],['→','Derecha'],['↓','Abajo'],['←','Izquierda']],rotation=[-90,0,90,180]
export function playSnakeOrchard(root,ctx,classic){
 const q=s=>root.querySelector(s),owner=()=>ctx.profileScope?.()||'guest',opts={signal:ctx.signal},reduced=ctx.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
 let recipeCache='',phase='intro',mode='expres',map=0,skin=0,difficulty='tranquilo',profile=owner(),day='',seed=0,state=null,queue=[],steps='',deadline=0,lastClock=0,gesture=null,cellCache=[],resultStats=null,best=0,dead=false,legacyAbort=null,legacyStop=null,overlay='',feedback='',lastFeedbackTick=-1
 const scene=()=>new URL(asset('scene-'+map),document.baseURI).href
 function wrap(body){const m=orchardMaps[map],s=orchardSkins[skin];return '<section class="so-game" data-orchard-phase="'+phase+'" data-reduced="'+reduced+'" style="--so-scene:url('+scene()+');--so-field:'+m.color+';--so-edge:'+m.accent+';--so-skin:'+s.color+';--so-stripe:'+s.stripe+'">'+body+'</section>'}
 const bestKey=(m=mode,i=map,d=difficulty)=>'orchard-best-v1:'+encodeURIComponent(profile)+':'+m+':'+(m==='diario'?(phase==='intro'?dayKey():day):i+':'+d)
 const bestRecord=(m=mode,i=map,d=difficulty)=>Math.max(0,Math.min(1000000,Math.floor(Number(storage.get(bestKey(m,i,d),0))||0)))
 function closeClassic(){legacyAbort?.abort();legacyStop?.();legacyAbort=null;legacyStop=null}
 function menu(){closeClassic();phase='intro';profile=owner();gesture=null;queue=[];state=null
  if(mode==='diario'){map=orchardDailyMap(dayKey());difficulty='normal'}if(mode==='escuela')difficulty='tranquilo'
  root.innerHTML=wrap('<div class="so-menu p-scroll"><div class="so-hero"><div><small>HUERTO TURBO</small><h1>Serpiente<br>mini</h1><p>¡Escapa y cosecha!</p></div><img src="'+asset(orchardSkins[skin].asset)+'" alt="Serpiente '+orchardSkins[skin].name+'"></div><div class="so-menu-body"><div class="so-modes">'+Object.entries(modes).map(([k,v])=>'<button data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+v+'</button>').join('')+'</div><div class="so-maps">'+orchardMaps.map((m,i)=>'<button data-map="'+i+'" aria-pressed="'+(map===i)+'" '+(mode==='diario'?'disabled':'')+'><img src="'+asset('scene-'+i)+'" alt=""><b>'+esc(m.name)+'</b></button>').join('')+'</div><div class="so-select"><small>PERSONAJE</small><div class="so-skins">'+orchardSkins.map((s,i)=>'<button data-skin="'+i+'" aria-pressed="'+(skin===i)+'"><img src="'+asset(s.asset)+'" alt=""><b>'+esc(s.name)+'</b></button>').join('')+'</div><small>VELOCIDAD</small><div class="so-speeds">'+Object.entries(speeds).map(([k,v])=>'<button data-speed="'+k+'" aria-pressed="'+(difficulty===k)+'" '+(['diario','escuela'].includes(mode)?'disabled':'')+'>'+v+'</button>').join('')+'</div></div><p class="so-best">'+(mode==='escuela'?'Sin reloj · vidas ilimitadas':mode==='diario'?'Mejor marca de hoy: '+fmt(bestRecord())+' pts':'Récord: '+fmt(bestRecord())+' pts')+'</p><button class="so-primary" data-so-action="brief">🐍 ¡Jugar!</button><div class="so-actions"><button data-so-action="help">Cómo jugar</button><button data-so-action="classic">Clásico 45 s</button></div></div></div>')
 }
 function help(){phase='help';root.innerHTML=wrap('<div class="so-help p-scroll"><header class="so-top"><button data-so-action="menu" aria-label="Volver">✕</button><b>GUÍA DEL HUERTO</b></header><h2>¡Cosecha sin chocar!</h2><p>Usa las flechas, desliza dentro del tablero o toca una zona para orientar la serpiente. En PC: flechas o WASD. No puedes invertir de dirección de golpe.</p><div class="so-guide">'+orchardFruits.map(f=>'<span><img src="'+asset(f.asset)+'" alt=""><b>'+esc(f.name)+'</b><strong>'+f.points+' pts</strong></span>').join('')+'</div><p><b>Exprés:</b> 45 segundos, tres vidas. <b>Recetas:</b> consigue tres pedidos en 60 segundos. La fruta marcada con una estrella es la que toca. Cada ingrediente correcto da 80 extra y cada receta completa 250. Las otras frutas también suman.</p><p><b>Escuela:</b> sin reloj, velocidad tranquila y vidas ilimitadas. <b>Diario:</b> el mismo pedido y huerto para todos. La mejor marca se conserva. Pausa con P o Espacio.</p><button class="so-primary" data-so-action="menu">¡Entendido!</button></div>')}
 function brief(){phase='brief';root.innerHTML=wrap('<div class="so-brief p-scroll"><header class="so-top"><button data-so-action="menu" aria-label="Volver">✕</button><b>NUEVA COSECHA</b></header><div class="so-brief-art"><img src="'+asset(orchardSkins[skin].asset)+'" alt="'+esc(orchardSkins[skin].name)+'"><img src="'+asset('apple')+'" alt="Manzana"><img src="'+asset('banana')+'" alt="Plátano"></div><article><small>'+orchardMaps[map].icon+' '+modes[mode]+' · '+speeds[difficulty]+'</small><h2>'+esc(orchardMaps[map].name)+'</h2><p>'+(mode==='expres'?'Come todas las frutas que puedas. Sobrevive 45 segundos.':mode==='escuela'?'Sigue las recetas a tu ritmo; no pierdes vidas.':'Completa tres recetas antes de que acabe el tiempo.')+'</p><b>Desliza, toca o usa flechas.</b></article><button class="so-primary" data-so-action="start">¡A cosechar!</button></div>')}
 function settings(){return {rules:1,mode,map,skin,difficulty,seed,day}}
 function start(){if(dead||ctx.paused())return;profile=owner();day=dayKey();seed=mode==='diario'?orchardDailySeed(day):rand();if(mode==='diario'){map=orchardDailyMap(day);difficulty='normal'}if(mode==='escuela')difficulty='tranquilo';state=orchardCreate(settings());if(!state)return menu();queue=[];steps='';feedback='';lastFeedbackTick=-1;phase='countdown';deadline=ctx.now()+3000;lastClock=ctx.now();Audio.sfx('orchard-start');renderPlay();update()}
 function setPhase(p){phase=p;const g=q('.so-game');if(g)g.dataset.orchardPhase=p}
 function renderPlay(){
  root.innerHTML=wrap('<div class="so-play"><header class="so-top"><button data-so-action="menu" aria-label="Volver al menú">✕</button><b>'+esc(orchardMaps[map].name)+'</b><button data-so-action="pause" aria-label="Pausar partida">Ⅱ</button></header><div class="so-hud"><span><small>PUNTOS</small><strong class="so-points">0</strong></span><span><small>VIDAS</small><strong class="so-lives">♥♥♥</strong></span><span><small>'+ (mode==='escuela'?'PRÁCTICA':'TIEMPO') +'</small><strong class="so-time">—</strong></span></div><div class="so-play-body p-scroll"><div class="so-board-wrap"><div class="so-board" role="img" aria-label="Tablero de serpiente" data-gesture="orchard">'+Array.from({length:100},(_,i)=>'<div class="so-cell" data-cell="'+i+'" aria-hidden="true"></div>').join('')+'<div class="so-overlay" aria-live="polite"></div></div></div><div class="so-side"><div class="so-recipe"></div><div class="so-feedback" role="status"></div><div class="so-dpad" data-gesture="orchard" aria-label="Direcciones">'+directions.map(([icon,label],i)=>'<button data-dir="'+i+'" aria-label="'+label+'">'+icon+'</button>').join('')+'</div><div class="so-pause-actions"><button data-so-action="resume" class="so-primary" hidden>Continuar</button><button data-so-action="practice-end" hidden>Terminar práctica</button></div><small class="so-controls-note">Desliza el tablero o usa las flechas.</small></div></div></div>')
  cellCache=Array(100).fill('');recipeCache='';const board=q('.so-board')
  board.addEventListener('pointerdown',e=>{if(!e.isPrimary||phase!=='playing'||ctx.paused())return;Audio.unlock();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};try{board.setPointerCapture(e.pointerId)}catch{}},opts)
  board.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId||phase!=='playing')return;const dx=e.clientX-gesture.lastX,dy=e.clientY-gesture.lastY;if(Math.hypot(dx,dy)>=17){gesture.moved=true;turn(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0));gesture.lastX=e.clientX;gesture.lastY=e.clientY}},opts)
  board.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const moved=gesture.moved||Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>17;gesture=null;if(moved||phase!=='playing'||ctx.paused())return;const b=board.getBoundingClientRect(),headRect=board.querySelector('.so-cell.head').getBoundingClientRect(),dx=e.clientX-(headRect.left+headRect.width/2),dy=e.clientY-(headRect.top+headRect.height/2);if(Math.hypot(dx,dy)>b.width/18)turn(Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0))},opts)
  board.addEventListener('pointercancel',()=>gesture=null,opts)
 }
 function update(){
  if(!state||!q('.so-board'))return
  const now=ctx.now();q('.so-game').dataset.tick=String(state.tick);q('.so-game').dataset.direction=String(state.dir);const body=new Map(state.body.map((p,i)=>[p,i])),fruits=new Map(state.food.map(f=>[f.cell,f.type])),walls=new Set(state.walls),target=orchardTarget(state),length=state.body.length
  q('.so-points').textContent=fmt(state.points);q('.so-lives').textContent=mode==='escuela'?'∞':'♥'.repeat(state.lives)+'♡'.repeat(3-state.lives);q('.so-time').textContent=mode==='escuela'?'∞':Math.max(0,Math.ceil((state.limit-state.tick)*orchardSpeeds[difficulty]/1000))+' s'
  const cells=q('.so-board').querySelectorAll('.so-cell')
  for(let i=0;i<100;i++){let sign='',html='',cls=''
   if(body.has(i)){const order=body.get(i);if(order===0){sign='head-'+state.dir;cls='head';html='<img style="--so-rot:'+rotation[state.dir]+'deg;--so-dx:'+([0,-36,0,36][state.dir])+'%;--so-dy:'+([36,0,-36,0][state.dir])+'%" src="'+asset(orchardSkins[skin].asset)+'" alt="">'}else{const tail=order===length-1;sign=tail?'tail':'body';cls=tail?'tail':'body';html='<i></i>'}}
   else if(walls.has(i)){sign='wall';cls='wall';html='<img src="'+asset(orchardMaps[map].obstacle)+'" alt="">'}
   else if(fruits.has(i)){const f=fruits.get(i),mark=f===target;sign='fruit-'+f+'-'+mark;cls='fruit fruit-type-'+f+(mark?' target':'')+(f===4?' gold':'');html='<img src="'+asset(orchardFruits[f].asset)+'" alt="">'+(mark?'<b aria-hidden="true">★</b>':'')}
   if(sign!==cellCache[i]){cells[i].className='so-cell '+cls;cells[i].innerHTML=html;cellCache[i]=sign}
  }
  const board=q('.so-board'),head=state.body[0];board.setAttribute('aria-label','Tablero de serpiente: fila '+(Math.floor(head/10)+1)+', columna '+(head%10+1)+'. '+state.fruits+(state.fruits===1?' fruta, ':' frutas, ')+(mode==='escuela'?'vidas ilimitadas':state.lives+' vidas'))
  const recipe=q('.so-recipe')
  let recipeHTML
  if(mode==='expres')recipeHTML='<div class="so-recipe-top"><b>COSECHA</b><span>'+state.fruits+(state.fruits===1?' fruta':' frutas')+'</span></div><small>Longitud '+state.body.length+' · Racha '+state.combo+'</small>'
  else {
   const list=state.recipes[Math.min(state.recipeIndex,2)],completed=state.recipeIndex>=3
   recipeHTML='<div class="so-recipe-top"><b>RECETA '+Math.min(3,state.recipeIndex+1)+'/3</b><span>'+state.recipeIndex+' listas</span></div><div class="so-recipe-icons">'+list.map((f,i)=>'<span data-done="'+(completed||i<state.ingredientIndex)+'" data-current="'+(!completed&&i===state.ingredientIndex)+'"><img src="'+asset(orchardFruits[f].asset)+'" alt="'+fruitSafeName(f)+'"><i>'+(completed||i<state.ingredientIndex?'✓':i===state.ingredientIndex?'★':'')+'</i></span>').join('')+'</div><small>'+(completed?'¡Todas listas!':'Busca '+esc(orchardFruits[target].name.toLowerCase())+' ★')+'</small>'
  }
  if(recipeCache!==recipeHTML){recipe.innerHTML=recipeHTML;recipeCache=recipeHTML}
  if(phase==='countdown'||phase==='recover'){
   const count=Math.max(1,Math.ceil((deadline-now)/1000));overlay=phase==='recover'?'¡Otra oportunidad!':String(count);q('.so-overlay').innerHTML='<span>'+esc(overlay)+'</span>';q('.so-overlay').hidden=false
  }else if(phase==='paused'){q('.so-overlay').innerHTML='<span>PAUSA</span>';q('.so-overlay').hidden=false}
  else q('.so-overlay').hidden=true
  const note=q('.so-feedback');note.textContent=feedback||'¡Busca frutas y evita los obstáculos!'
  const can=phase==='playing'&&!ctx.paused();root.querySelectorAll('[data-dir]').forEach(b=>{b.disabled=!can;b.setAttribute('aria-pressed',String(queue.at(-1)===+b.dataset.dir||!queue.length&&state.dir===+b.dataset.dir))})
  q('[data-so-action=pause]').disabled=!['playing','paused','countdown','recover'].includes(phase);q('[data-so-action=pause]').textContent=phase==='paused'?'▶':'Ⅱ';q('[data-so-action=pause]').setAttribute('aria-label',phase==='paused'?'Reanudar partida':'Pausar partida')
  q('[data-so-action=resume]').hidden=phase!=='paused';q('[data-so-action=practice-end]').hidden=phase!=='paused'||mode!=='escuela'
 }
 function fruitSafeName(f){return esc(orchardFruits[f].name)}
 function turn(d){if(dead||phase!=='playing'||ctx.paused()||!state)return false;const accepted=orchardEnqueue(queue,state.dir,d);if(accepted){Audio.sfx('orchard-turn');root.querySelectorAll('[data-dir]').forEach(b=>b.setAttribute('aria-pressed',String(queue.at(-1)===+b.dataset.dir)))}return accepted}
 function tick(){
  if(dead||!state||!['playing','countdown','recover','paused'].includes(phase))return
  const now=ctx.now();if(ctx.paused()){lastClock=now;return}if(phase==='paused')return
  if(phase==='countdown'||phase==='recover'){
   if(now<deadline){const label=phase==='recover'?'¡Otra oportunidad!':String(Math.max(1,Math.ceil((deadline-now)/1000)));if(overlay!==label)update();return}
   setPhase('playing');queue=[];lastClock=now;feedback='¡Vamos!';Audio.sfx('orchard-go');update();return
  }
  const interval=orchardSpeeds[difficulty];if(now-lastClock<interval)return
  let count=Math.min(2,Math.floor((now-lastClock)/interval));lastClock=now-lastClock>=interval*3?now:lastClock+count*interval
  while(count--&&phase==='playing'&&!state.finished){
   const dir=queue.length?queue.shift():state.dir,priorCrashes=state.crashes,priorFruits=state.fruits,priorRecipes=state.recipeIndex,priorGold=state.gold
   const actual=dir===(state.dir+2)%4?state.dir:dir
   if(!orchardStep(state,actual)){setPhase('paused');feedback='Movimiento no válido. Reanuda para continuar.';update();return}
   steps+=actual
   if(state.crashes>priorCrashes){queue=[];feedback=mode==='escuela'?'¡Inténtalo otra vez!':'¡Cuidado! Te queda'+(state.lives===1?' ':'n ')+state.lives+(state.lives===1?' vida.':' vidas.');Audio.sfx('orchard-crash');if(!state.finished){setPhase('recover');deadline=now+900;lastFeedbackTick=state.tick;update();return}}
   else if(state.fruits>priorFruits){lastFeedbackTick=state.tick;feedback=state.recipeIndex>priorRecipes?'¡Receta lista! +250':state.gold>priorGold?'¡Fruta dorada! +250':state.event==='target'?'¡Ingrediente correcto!':state.event==='wrong'?'Cosecha buena; sigue buscando la fruta marcada.':'¡Fruta recogida!';Audio.sfx(state.recipeIndex>priorRecipes?'orchard-recipe':state.gold>priorGold?'orchard-gold':'orchard-eat')}
   else if(lastFeedbackTick>=0&&state.tick-lastFeedbackTick>4)feedback=''
   if(state.finished){finish();return}
  }
  update()
 }
 function pause(){if(!state||ctx.paused())return;if(phase==='paused'){setPhase('countdown');deadline=ctx.now()+2000;lastClock=ctx.now();feedback='Reanudando…';Audio.sfx('orchard-start');update()}else if(['playing','countdown','recover'].includes(phase)){setPhase('paused');queue=[];gesture=null;Audio.sfx('orchard-turn');update()}}
 function practiceStats(){const s=state;return {mode:s.mode,map:s.map,skin:s.skin,difficulty:s.difficulty,points:s.points,fruits:s.fruits,gold:s.gold,crashes:s.crashes,maxLength:s.maxLength,recipes:s.recipeIndex,reason:s.reason||'practice',win:s.recipeIndex===3,medals:s.recipeIndex}}
 function finish(){if(!state)return;phase='done';queue=[];gesture=null;const s=mode==='escuela'?practiceStats():orchardReplay({...settings(),steps});if(!s){resultStats=practiceStats();best=resultStats.points;result(resultStats,false);return}resultStats=s;best=s.points
  if(mode!=='escuela'&&profile===owner()){best=Math.max(bestRecord(),s.points);storage.set(bestKey(),best);const row=orchardProgressRow({...settings(),steps},'orchard:'+token(),Date.now());if(row)try{ctx.recordResult?.(row)}catch{}}
  Audio.sfx(s.win?'orchard-finish':'orchard-crash');result(s,true)
 }
 function result(s,valid=true){phase='done';const m=orchardMaps[map];root.innerHTML=wrap('<div class="so-result p-scroll" data-win="'+s.win+'"><img src="'+asset(orchardSkins[skin].asset)+'" alt="'+esc(orchardSkins[skin].name)+'"><small>COSECHA TERMINADA</small><h2>'+esc(m.name)+'</h2><strong>'+fmt(s.points)+' pts</strong><b>'+('★'.repeat(Math.max(0,Math.min(3,s.medals)))+'☆'.repeat(3-Math.max(0,Math.min(3,s.medals))))+'</b><p>'+(s.win?'¡Excelente cosecha!':'¡Otra vuelta y mejoras tu cosecha!')+'</p><div class="so-result-stats"><span>🍎 '+s.fruits+(s.fruits===1?' fruta':' frutas')+'</span><span>🐍 '+s.maxLength+' de largo</span><span>⭐ '+s.gold+(s.gold===1?' dorada':' doradas')+'</span><span>🥗 '+s.recipes+(s.recipes===1?' receta':' recetas')+'</span><span>💥 '+s.crashes+(s.crashes===1?' choque':' choques')+'</span></div><small>'+(mode==='escuela'?'Escuela · no registra':!valid?'Partida incompleta · no registra':'Mejor marca '+fmt(best)+' pts')+'</small><div class="so-actions"><button data-so-action="share">Compartir</button><button data-so-action="menu">Otro huerto</button></div><button class="so-primary" data-so-action="again">Otra partida</button></div>')}
 function share(){const s=resultStats;if(!s)return;const u=cleanShareURL(location.href);u.hash='pulso/snake';sharePayload({title:'Serpiente mini · Huerto turbo',text:'🐍 '+orchardMaps[map].name+' · '+fmt(s.points)+' puntos, '+s.fruits+' frutas. ¿Puedes superar mi cosecha?',url:u.href},'Compartir cosecha').catch(()=>{})}
 function openClassic(){phase='classic';legacyAbort=new AbortController();const inner=document.createElement('div');inner.className='so-legacy';inner.dataset.orchardPhase='classic';root.replaceChildren(inner);legacyStop=classic(inner,{...ctx,signal:legacyAbort.signal});const b=document.createElement('button');b.className='so-classic-back';b.textContent='Volver al huerto';b.onclick=menu;root.append(b)}
 root.addEventListener('click',e=>{if(dead||ctx.paused()||phase==='classic')return;const b=e.target.closest('button');if(!b||b.disabled)return;Audio.unlock();const d=b.dataset
  if(phase==='intro'){if(d.mode){mode=d.mode;menu();return}if(d.map!==undefined){map=+d.map;menu();return}if(d.skin!==undefined){skin=+d.skin;menu();return}if(d.speed){difficulty=d.speed;menu();return}}
  if(d.dir!==undefined){turn(+d.dir);return}
  switch(d.soAction){case'menu':menu();break;case'brief':brief();break;case'help':help();break;case'start':case'again':start();break;case'classic':openClassic();break;case'pause':case'resume':pause();break;case'practice-end':if(phase==='paused'&&mode==='escuela')finish();break;case'share':if(phase==='done')share();break}
 },opts)
 window.addEventListener('keydown',e=>{if(dead||ctx.paused()||!['playing','paused','recover','countdown'].includes(phase)||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;const key=e.key.toLowerCase(),d={arrowup:0,w:0,arrowright:1,d:1,arrowdown:2,s:2,arrowleft:3,a:3}[key];if(d!==undefined){e.preventDefault();turn(d)}else if(key==='p'||key===' '&&!e.target.closest?.('button')){e.preventDefault();pause()}},opts)
 window.addEventListener('gamequiz:profile-changed',()=>{if(profile!==owner())menu()},opts)
 const timer=setInterval(tick,25);menu();return()=>{dead=true;clearInterval(timer);closeClassic()}
}
