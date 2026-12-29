import {esc,toast} from './ui.mjs'
import {dare} from './challenge.mjs'
const dots={
 0:[],1:[[50,50]],2:[[26,26],[74,74]],3:[[26,26],[50,50],[74,74]],
 4:[[26,26],[74,26],[26,74],[74,74]],5:[[26,26],[74,26],[50,50],[26,74],[74,74]],
 6:[[26,23],[74,23],[26,50],[74,50],[26,77],[74,77]],
 7:[[23,22],[77,22],[23,50],[50,50],[77,50],[23,78],[77,78]],
 8:[[23,22],[50,22],[77,22],[23,50],[77,50],[23,78],[50,78],[77,78]],
 9:Array.from({length:9},(_,i)=>[23+(i%3)*27,22+Math.floor(i/3)*28]),
 10:[[23,18],[50,18],[77,18],[23,40],[77,40],[23,62],[77,62],[23,84],[50,84],[77,84]]
};
const colors=['#5b6672','#55433a','#3291c8','#2b9b83','#8562b7','#dfa036','#d65d48','#5b67c3','#187d8f','#bf457b','#404854'];
export function dominoFace(n){
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="2" y="2" width="96" height="96" rx="14" fill="none" stroke="#c9baa0" stroke-width="1.5"/>${(dots[n]||[]).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${n>=7?7.4:9.1}" fill="${colors[n]}" stroke="#322628" stroke-opacity=".18" stroke-width="1.5"/>`).join('')}<text x="87" y="95" font-size="13" text-anchor="end" font-family="Arial" font-weight="700" fill="#736b5d">${n}</text></svg>`
}
const tile=(t,cls='')=>`<span class="d-tile ${cls}" aria-label="${t.a} y ${t.b}">${dominoFace(t.a)}<span class="d-divider"></span>${dominoFace(t.b)}</span>`;
const lastLabel=(g)=>{const p=g.seats.find(s=>s.id===g.last?.by)?.name||'Jugador';switch(g.last?.kind){case 'start':return p+' abre con la ficha más alta.';case 'play':return p+' puso '+g.last.tile.join('–')+' al '+(g.last.side==='left'?'inicio.':'final.');case 'draw':return p+' robó una ficha.';case 'pass':return p+' pasó su turno.';case 'left':return 'Un jugador salió de la mesa.';default:return 'Une los números de los extremos.'}};
export function dominoView(root,initial,{send,onExit,now=Date.now,reduced=false}={}){
 let state=initial,selected=null,busy=false,stamp='',destroyed=false,scrollPos=0;
 root.innerHTML='<section class="domino-game"><div class="d-top"></div><div class="d-players"></div><div class="d-table"><div class="d-stadium"></div><div class="d-board-head"></div><div class="d-chain"></div><div class="d-actions"></div></div><div class="d-hand-panel"><div class="d-hand-head"></div><div class="d-hand"></div><div class="d-tip"></div></div><div class="d-result"></div></section>';
 const q=s=>root.querySelector(s),g=()=>state.domino,isMine=()=>g().turn===state.me&&!g().finished&&!state.pause;
 const remaining=()=>Math.max(0,Math.ceil((state.deadline-now())/1000));
 function clock(){const x=q('.d-clock');if(x)x.textContent=g().finished?'Fin':remaining()+' s'}
 const timer=setInterval(clock,300);
 const sendAction=async a=>{if(busy||!isMine()||destroyed)return;busy=true;draw(true);try{await send({type:'domino',seq:g().seq,...a});selected=null}catch(err){toast(err.message||'No se pudo realizar la jugada.')}finally{busy=false;if(!destroyed)draw(true)}};
 const play=side=>{if(!selected)return;sendAction({kind:'play',tile:selected,side})};
 function draw(force=false){
  if(destroyed||!g())return;
  const d=g(),my=d.seats.find(s=>s.id===state.me),turn=d.seats.find(s=>s.id===d.turn),mine=isMine(),map=new Map(d.legal.map(t=>[t.id,t.sides]));
  if(selected&&!map.has(selected))selected=null;
  const key=JSON.stringify([d.seq,state.phase,d.seats.map(s=>[s.connected,s.left]),state.hostId,busy,selected]);
  if(!force&&key===stamp){clock();return}stamp=key;
  const board=q('.d-chain');scrollPos=board.scrollLeft;
  q('.d-top').innerHTML=`<button class="d-icon" data-d-exit aria-label="Salir">×</button><div><small>MESA DE DOMINÓ</small><h1>Doble ${d.max}</h1></div><span class="d-clock">${remaining()} s</span><button class="d-icon" data-d-help aria-label="Reglas del dominó">?</button>`;
  q('.d-players').innerHTML=d.seats.map((s,i)=>`<article class="d-seat ${s.id===d.turn?'current':''} ${s.left?'departed':''}"><span class="d-avatar ${i===0?'first':''}">${s.bot?'🤖':esc((s.name||'?').slice(0,1).toUpperCase())}</span><div><b>${esc(s.name)}${s.id===state.me?' · tú':''}</b><small>${s.left?'Salió':s.connected?(s.id===d.turn?'En turno':'En mesa'):'Desconectado'}</small></div><div class="d-count"><i></i><b>${s.count}</b></div></article>`).join('');
  const ends=d.chain.length?[d.chain[0].a,d.chain.at(-1).b]:null;
  q('.d-board-head').innerHTML=`<div class="d-turn ${mine?'mine':''}"><i></i><span>${d.finished?'Partida terminada':mine?'¡Es tu turno!':'Juega '+esc(turn?.name||'…')}</span></div><span class="d-stock">🀫 Pozo · <b>${d.stockCount}</b></span>`;
  board.innerHTML=d.chain.length?`<div class="d-chain-inner"><span class="d-end" aria-label="Extremo izquierdo">${ends[0]}</span>${d.chain.map(t=>tile(t,t.by===d.last?.by&&d.last?.kind==='play'&&t.a===d.last.tile?.[0]&&t.b===d.last.tile?.[1]?'d-last':'')).join('')}<span class="d-end" aria-label="Extremo derecho">${ends[1]}</span></div>`:'<div class="d-empty"><div>🀱</div><strong>Abre la mesa</strong><span>Comienza el jugador con la ficha más alta</span></div>';
  if(d.chain.length){board.scrollLeft=scrollPos;if(d.last?.kind==='play'&&d.last.side==='right'&&!selected)board.scrollLeft=board.scrollWidth;else if(d.last?.kind==='play'&&d.last.side==='left'&&!selected)board.scrollLeft=0;}
  const sides=map.get(selected)||[];
  q('.d-actions').innerHTML=`<span class="d-last-msg" role="status">${esc(lastLabel(d))}</span><div class="d-end-actions">${d.chain.length?`<button class="d-play" data-d-side="left" ${!mine||busy||!sides.includes('left')?'disabled':''}><b>← Extremo ${ends[0]}</b></button>`:''}<button class="d-play" data-d-side="right" ${!mine||busy||!sides.includes('right')?'disabled':''}><b>${d.chain.length?'Extremo '+ends[1]+' →':'Abrir con esta ficha'}</b></button></div>`;
  q('.d-hand-head').innerHTML=`<div><small>TUS FICHAS</small><h2>Tu mano <span>${my?.count||0}</span></h2></div><button class="d-draw" data-d-draw ${!mine||busy||d.legal.length?'disabled':''}>${d.stockCount?'Robar ficha':'Pasar turno'}</button>`;
  const sorted=[...d.hand].sort((a,b)=>b.a+b.b-a.a-a.b||b.a-a.a);
  q('.d-hand').innerHTML=sorted.map(t=>`<button data-d-tile="${t.id}" class="d-hand-tile ${map.has(t.id)?'legal':''} ${selected===t.id?'selected':''}" aria-pressed="${selected===t.id}" aria-label="Ficha ${t.a} y ${t.b}" ${!mine||busy||!map.has(t.id)?'disabled':''}>${tile(t)}${map.has(t.id)?'<span class="d-legal-dot"></span>':''}</button>`).join('')||(d.finished?'<p>¡Mano vacía!</p>':'<p>Sin fichas</p>');
  q('.d-tip').textContent=d.finished?'Esta ronda ha terminado.':!mine?'Las manos de tus rivales permanecen ocultas.':!d.legal.length?(d.stockCount?'Ninguna ficha coincide: roba del pozo.':'No hay fichas ni jugadas: pasa el turno.'):'Toca una ficha resaltada y elige el extremo.';
  q('.d-result').innerHTML=d.finished?`<div class="d-result-card"><div class="d-trophy">${d.winner===state.me?'🏆':d.winner?'🎉':'🤝'}</div><h2>${d.winner===state.me?'¡Ganaste!':d.winner?'Ganó '+esc(d.seats.find(s=>s.id===d.winner)?.name||'la partida'):'¡Empate!'}</h2><p>${esc(d.reason)}</p><div class="d-ranks">${d.seats.filter(s=>!s.left).sort((a,b)=>a.id===d.winner?-1:b.id===d.winner?1:a.pips-b.pips).map(s=>`<div><b>${esc(s.name)}</b><span>${s.played} fichas puestas</span><strong>${s.pips} pts restantes</strong></div>`).join('')}</div><div class="d-result-actions">${state.hostId===state.me?'<button class="btn btn-primary" data-d-replay>Revancha</button>':''}<button class="btn btn-outline" data-d-share>Compartir</button><button class="btn btn-outline" data-d-exit>Salir</button></div></div>`:'';
  clock();
 }
 function click(e){
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-d-exit'))return onExit?.();
  if(b.hasAttribute('data-d-help')){const open=q('.d-rules');if(open){open.remove();return}q('.d-top').insertAdjacentHTML('afterend','<div class="d-rules"><b>Cómo jugar</b><p>Une fichas con el mismo número en cualquiera de los extremos. Empieza la ficha doble más alta; si no hay dobles, la que suma más puntos. Sin jugadas posibles, roba hasta encontrar una ficha; si el pozo está vacío, pasa. Gana quien vacía su mano o, si todos pasan, quien tiene menos puntos. Se juega con 7 fichas en doble 6 y 10 en doble 9/10.</p></div>');return}
  if(b.hasAttribute('data-d-tile')){selected=b.dataset.dTile===selected?null:b.dataset.dTile;draw(true);return}
  if(b.hasAttribute('data-d-side'))return play(b.dataset.dSide);
  if(b.hasAttribute('data-d-draw'))return sendAction({kind:g().stockCount?'draw':'pass'});
  if(b.hasAttribute('data-d-replay')){b.disabled=true;Promise.resolve(send({type:'replay'})).catch(err=>{toast(err.message);b.disabled=false});return}
  if(b.hasAttribute('data-d-share'))return dare('domino');
 }
 root.addEventListener('click',click);root.classList.toggle('domino-reduced',!!reduced);draw();
 return {update(next){state=next;draw()},destroy(){destroyed=true;clearInterval(timer);root.removeEventListener('click',click);root.classList.remove('domino-reduced')}};
}
