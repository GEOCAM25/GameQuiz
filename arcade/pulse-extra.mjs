import {Audio} from './audio.mjs';
import {storage,esc} from './ui.mjs';
import {pulseShuffle} from './pulse-quick.mjs';
const puzzleGoal=[1,2,3,4,5,6,7,8,0];
export function slideNeighbors(i){if(!Number.isInteger(i)||i<0||i>8)return [];const x=i%3,y=Math.floor(i/3),out=[];if(x>0)out.push(i-1);if(x<2)out.push(i+1);if(y>0)out.push(i-3);if(y<2)out.push(i+3);return out}
export function slideMove(board,i){const zero=board.indexOf(0);if(!slideNeighbors(zero).includes(i))return false;[board[zero],board[i]]=[board[i],board[zero]];return true}
export function slideSolved(board){return puzzleGoal.every((v,i)=>board[i]===v)}
export function slideBoard(steps=22,rng=Math.random){const b=puzzleGoal.slice();let old=-1;for(let k=0;k<steps;k++){const zero=b.indexOf(0),options=slideNeighbors(zero).filter(i=>i!==old),i=options[Math.floor(rng()*options.length)];slideMove(b,i);old=zero}if(slideSolved(b))slideMove(b,slideNeighbors(b.indexOf(0))[0]);return b}
export function pulseSlide(root,ctx){
 let board=slideBoard(),moves=0,won=false;const key='pulso-slide-best';
 function reset(){board=slideBoard();moves=0;won=false;paint()}
 function paint(){const zero=board.indexOf(0),best=storage.get(key,null);root.innerHTML='<section class="p-sliding p-scroll"><header><small>ROMPECABEZAS · LÓGICA</small><h2>Ordena los números</h2><p>1 a 8, deja el espacio vacío al final. '+moves+' movimientos.</p></header><div class="p-sliding-grid">'+board.map((v,i)=>'<button data-slide="'+i+'" aria-label="'+(v?'Ficha '+v:'Espacio vacío')+'" '+(!v||won||!slideNeighbors(zero).includes(i)?'disabled':'')+' class="'+(!v?'empty':v===puzzleGoal[i]?'aligned':'')+'">'+(v||'')+'</button>').join('')+'</div><p role="status">'+(won?'¡Resuelto en '+moves+' movimientos!':'Toca una ficha contigua al espacio vacío.')+(best?' · Récord '+best:'')+'</p><button class="pulse-btn" data-slide-new>Mezclar</button></section>';root.querySelectorAll('[data-slide]').forEach(b=>b.onclick=()=>move(+b.dataset.slide));root.querySelector('[data-slide-new]').onclick=reset}
 function move(i){if(won||!slideMove(board,i))return;Audio.unlock();moves++;Audio.sfx('tap');if(slideSolved(board)){won=true;Audio.sfx('win');const best=storage.get(key,null);if(!best||moves<best)storage.set(key,moves)}paint()}
 const press=e=>{if(ctx.paused()||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;const z=board.indexOf(0),i=z+({ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key]);if(slideNeighbors(z).includes(i)){e.preventDefault();move(i)}};
 window.addEventListener('keydown',press,{signal:ctx.signal});paint();return()=>{}
}
export const recycleCards=[
 ['📰','Periódico limpio','Papel y cartón'],['📦','Caja de cartón limpia','Papel y cartón'],['📄','Hoja de papel','Papel y cartón'],['🍌','Cáscara de plátano','Orgánico'],['🍎','Corazón de manzana','Orgánico'],['🥕','Restos de zanahoria','Orgánico'],['🍃','Hojas secas','Orgánico'],['🍾','Botella de vidrio vacía','Vidrio'],['🫙','Frasco de vidrio limpio','Vidrio'],['🥫','Lata de bebida vacía','Metal'],['🥫','Lata de conserva limpia','Metal'],['🍊','Cáscara de naranja','Orgánico']
];
export function pulseRecycle(root,ctx){
 let cards=pulseShuffle(recycleCards).slice(0,8),index=0,points=0,feedback='',locked=false;
 function reset(){cards=pulseShuffle(recycleCards).slice(0,8);index=points=0;locked=false;feedback='';paint()}
 function paint(){const card=cards[index],done=!card;root.innerHTML='<section class="p-recycle p-scroll"><header><small>APRENDE JUGANDO · MATERIALES</small><h2>Clasifica y recicla</h2><p>'+Math.min(index+1,8)+'/8 · '+points+' aciertos</p></header>'+(done?'<div class="p-eco-card"><span>🌎</span><strong>¡'+points+'/8 correctas!</strong></div><button class="pulse-btn" data-eco-next>Jugar otra vez</button>':'<div class="p-eco-card"><span>'+card[0]+'</span><strong>'+esc(card[1])+'</strong></div><div class="p-eco-options">'+['Papel y cartón','Orgánico','Vidrio','Metal'].map((k,i)=>'<button data-eco="'+k+'" '+(locked?'disabled':'')+' class="'+(locked&&k===card[2]?'right':'')+'">'+['📄','🍃','🍾','🥫'][i]+' '+k+'</button>').join('')+'</div><p role="status">'+esc(feedback||'¿A qué tipo de material corresponde?')+'</p>'+(locked?'<button class="pulse-btn" data-eco-next>Continuar</button>':''))+'<small>Clasificación educativa; consulta las reglas de recolección de tu comuna.</small></section>';
  root.querySelectorAll('[data-eco]').forEach(b=>b.onclick=()=>{if(locked)return;Audio.unlock();locked=true;const ok=b.dataset.eco===card[2];points+=Number(ok);feedback=ok?'¡Muy bien!':'Corresponde a: '+card[2];Audio.sfx(ok?'correct':'wrong');paint()});root.querySelector('[data-eco-next]')?.addEventListener('click',()=>{if(done){reset();return}index++;locked=false;feedback='';paint()})}
 paint();return()=>{}
}
export function snakeMiniState(rng=Math.random){const body=[54,53,52];return {body,dir:1,next:1,food:foodCell(body,rng),points:0,finished:false}}
export function foodCell(body,rng=Math.random){const open=Array.from({length:100},(_,i)=>i).filter(i=>!body.includes(i));return open.length?open[Math.floor(rng()*open.length)]:null}
export function snakeMiniTurn(s,dir){if(![-10,10,-1,1].includes(dir)||s.dir===-dir)return false;s.next=dir;return true}
export function snakeMiniStep(s,rng=Math.random){if(s.finished)return s;const head=s.body[0],dir=s.next;s.dir=dir;const next=head+dir,wall=next<0||next>=100||(dir===1&&head%10===9)||(dir===-1&&head%10===0),grow=next===s.food;
 if(wall||s.body.slice(0,grow?undefined:-1).includes(next)){s.finished=true;return s}
 s.body.unshift(next);if(grow){s.points++;s.food=foodCell(s.body,rng);if(s.food===null)s.finished=true}else s.body.pop();return s}
export function pulseSnake(root,ctx){
 let state=snakeMiniState(),started=false,start=0,last=0,timer,gesture=null;
 function begin(){Audio.unlock();state=snakeMiniState();started=true;start=last=ctx.now();paint()}
 function paint(){
  if(!root.querySelector('.p-snake-board')){
   root.innerHTML='<section class="p-snake-mini p-scroll"><header><small>ARCADE · 45 SEGUNDOS</small><h2>Serpiente mini</h2><p class="p-snake-score"></p></header><div class="p-snake-board" role="img" aria-label="Tablero de serpiente">'+Array.from({length:100},()=>'<span></span>').join('')+'</div><div class="p-snake-pad"><button data-snake-dir="-10" aria-label="Arriba">↑</button><button data-snake-dir="-1" aria-label="Izquierda">←</button><button data-snake-dir="10" aria-label="Abajo">↓</button><button data-snake-dir="1" aria-label="Derecha">→</button></div><p class="p-snake-msg"></p><button class="pulse-btn" data-snake-start>Empezar</button></section>';
   root.querySelector('[data-snake-start]').onclick=begin;root.querySelectorAll('[data-snake-dir]').forEach(b=>b.onclick=()=>snakeMiniTurn(state,+b.dataset.snakeDir));
   const board=root.querySelector('.p-snake-board');board.onpointerdown=e=>{gesture={id:e.pointerId,x:e.clientX,y:e.clientY};try{board.setPointerCapture(e.pointerId)}catch{}};
   board.onpointermove=e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>19){snakeMiniTurn(state,Math.abs(dx)>Math.abs(dy)?dx>0?1:-1:dy>0?10:-10);gesture.x=e.clientX;gesture.y=e.clientY}};
   board.onpointerup=board.onpointercancel=()=>{gesture=null};
  }
  root.querySelector('.p-snake-score').textContent='🍎 '+state.points+' frutas · '+(started?Math.max(0,Math.ceil((45000-(ctx.now()-start))/1000))+' s':'45 s');
  root.querySelectorAll('.p-snake-board span').forEach((e,i)=>{const cls=state.body[0]===i?'head':state.body.includes(i)?'body':state.food===i?'food':'';if(e.className!==cls)e.className=cls;const val=cls==='food'?'🍎':'';if(e.textContent!==val)e.textContent=val});
  root.querySelector('.p-snake-msg').textContent=!started?(state.finished?'¡Ronda terminada! Frutas: '+state.points:'Come frutas sin chocar. Usa flechas o desliza en el tablero.'):'Evita las paredes y tu propia cola.';
  root.querySelector('[data-snake-start]').textContent=started?'Reiniciar':state.finished?'Otra partida':'Empezar';
 }

 function step(){if(!started||ctx.paused())return;const now=ctx.now();if(now-start>=45000){state.finished=true;started=false;Audio.sfx('win');paint();return}if(now-last<230)return;last=now;const old=state.points;snakeMiniStep(state);if(state.points>old)Audio.sfx('bite');if(state.finished){started=false;Audio.sfx('wrong')}paint()}
 window.addEventListener('keydown',e=>{const d={ArrowUp:-10,ArrowDown:10,ArrowLeft:-1,ArrowRight:1}[e.key];if(d&&started&&!ctx.paused()){e.preventDefault();snakeMiniTurn(state,d)}},{signal:ctx.signal});timer=setInterval(step,65);paint();return()=>clearInterval(timer)
}
