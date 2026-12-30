import {makeModernStroop,stroopRandom} from './stroop-modern.mjs';
import {Audio} from './audio.mjs';
import {storage,esc} from './ui.mjs';
import {deckFor} from './duel-engine.mjs';
import {curatedDuelBank} from './duel-questions.mjs';
const rngSeed=()=>Math.floor(Math.random()*2147483647);
export function pulseShuffle(a,rng=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const lexicon=[
 ['¿Sinónimo de feliz?','Contento','Enojado','Cansado','Ruidoso'],
 ['¿Opuesto de alto?','Bajo','Largo','Lejano','Ancho'],
 ['¿Sinónimo de rápido?','Veloz','Quieto','Tranquilo','Pesado'],
 ['¿Opuesto de encender?','Apagar','Abrir','Girar','Pintar'],
 ['¿Qué significa «hogar»?','Casa','Bosque','Escuela','Puente'],
 ['¿Sinónimo de comenzar?','Iniciar','Terminar','Doblar','Cerrar'],
 ['¿Opuesto de claro?','Oscuro','Caliente','Limpio','Cercano'],
 ['¿Qué palabra nombra una emoción?','Alegría','Ventana','Zapato','Plato'],
 ['¿Sinónimo de pequeño?','Chico','Gigante','Alto','Grande'],
 ['¿Opuesto de temprano?','Tarde','Pronto','Ahora','Antes'],
 ['¿Qué palabra es un verbo?','Correr','Mesa','Lápiz','Azul'],
 ['¿Qué palabra es un adjetivo?','Suave','Guitarra','Saltar','Zorro'],
 ['¿Qué palabra está en plural?','Casas','Perro','Mano','Mesa'],
 ['¿Sinónimo de conversar?','Hablar','Dormir','Correr','Mirar'],
 ['¿Opuesto de abierto?','Cerrado','Amplio','Feliz','Lejos'],
 ['¿Qué palabra significa trabajo en Chile?','Pega','Bencina','Micro','Once'],
 ['¿Sinónimo de valiente?','Audaz','Tímido','Lento','Frío'],
 ['¿Opuesto de juntar?','Separar','Unir','Sumar','Armar'],
 ['¿Qué palabra rima con «ratón»?','Camión','Camisa','Ratito','Zapato'],
 ['¿Qué palabra tiene tres sílabas?','Pelota','Sol','Pan','Flor'],
 ['¿Sinónimo de tranquilo?','Calmado','Urgente','Furioso','Ruidoso'],
 ['¿Opuesto de arriba?','Abajo','Alto','Lejos','Detrás'],
 ['¿Qué palabra es un animal?','Cóndor','Arena','Cobre','Bicicleta'],
 ['¿Sinónimo de mirar?','Observar','Comer','Bailar','Esconder'],
 ['¿La palabra «biblioteca» se relaciona con…?','Libros','Zapatos','Cucharas','Pelotas'],
 ['¿Opuesto de entrar?','Salir','Llegar','Pasar','Cruzar'],
 ['¿Qué palabra es un lugar?','Plaza','Dulce','Feliz','Nadar'],
 ['¿Sinónimo de sencillo?','Fácil','Duro','Imposible','Extraño'],
 ['¿Opuesto de seco?','Mojado','Vacío','Frío','Lento'],
 ['¿Qué palabra tiene tilde?','Árbol','Mesa','Libro','Taza'],
 ['¿Prefijo que indica repetición en «rehacer»?','Re-','Des-','Pre-','Sub-'],
 ['¿Sinónimo de cuidar?','Proteger','Romper','Perder','Olvidar']
];
export function quickQuestions(game,seed=rngSeed()){
 if(game==='stroop')return makeModernStroop({stroopCount:8,stroopTime:10},stroopRandom(seed));
 const theme=game==='numbers'?'numbers':game==='sequence'?'sequence':game==='stroop'?'stroop':game==='trivia'?'trivia':'mix';
 if(game==='words')return pulseShuffle(lexicon).slice(0,8).map(([prompt,...opts])=>{const options=pulseShuffle(opts);return {prompt,options,answer:options.indexOf(opts[0]),kind:'words'}});
 const educational=new Set(['trivia','chile','animales','gastronomia','deportes','espacio','banderas','cuerpo','tecnologia','historia','naturaleza','curiosos','prehistoria']);const bank=game==='trivia'?curatedDuelBank().filter(q=>educational.has(q.category)):curatedDuelBank();const deck=deckFor(theme,bank,seed);return deck.slice(0,game==='duel-online'?5:8);
}
const labels={'duel-online':['DUELO RELÁMPAGO','Contesta antes que la máquina. Cinco rondas, sin sala.','⚡'],trivia:['TRIVIA RELÁMPAGO','Ocho preguntas rápidas.','💡'],numbers:['MENTE MATEMÁTICA','Resuelve operaciones sencillas.','＋'],sequence:['PATRONES AL VUELO','Descubre el siguiente paso.','▦'],stroop:['COLOR O PALABRA','Lee la instrucción: tinta o palabra.','🎨'],words:['PALABRAS AMIGAS','Sinónimos, antónimos y vocabulario.','Aa']};
const safeNumber=(v,defaultValue=0)=>Number.isFinite(+v)?+v:defaultValue;
function memoryRecord(game,score){const key='pulso-quick-best-'+game,old=safeNumber(storage.get(key,0));if(score>old)storage.set(key,score);return Math.max(old,score)}
export function quickQuiz(root,game,ctx){
 const duel=game==='duel-online',label=labels[game];let deck,round=0,points=0,rival=0,correct=0,started=0,botAt=0,botWrong=false,botDone=false,ended=false,locked=false,advanceAt=0,phase='ready',feedback='',timer;
 const q=s=>root.querySelector(s);
 function newRound(){locked=false;botDone=false;botWrong=duel&&Math.random()<.17;started=ctx.now();botAt=started+2600+Math.random()*1700;phase='play';feedback='';paint()}
 function finish(){phase='done';ended=true;const best=memoryRecord(game,points);paint(best)}
 function begin(){deck=quickQuestions(game);round=points=rival=correct=0;ended=false;newRound()}
 function advance(){round++;if(round>=deck.length)finish();else newRound()}
 function resolve(answer,actor){
  if(phase!=='play'||locked||ended)return;const item=deck[round],ok=answer===item.answer;
  if(actor==='bot'&&!ok){botDone=true;feedback='La máquina falló. ¡Responde tú!';q('.p-quiz-feedback').textContent=feedback;return}
  locked=true;phase='answer';advanceAt=ctx.now()+1150;
  if(actor==='human'){if(ok){points++;correct++;feedback='¡Correcto! '+(duel?'Punto para ti.':'')}else{if(duel)rival++;feedback='No era esa. Correcta: '+item.options[item.answer]}}
  else if(actor==='bot'){rival++;feedback='La máquina se adelantó. Correcta: '+item.options[item.answer]}
  else{feedback='Se acabó el tiempo. Correcta: '+item.options[item.answer]}
  Audio.sfx(actor==='human'&&ok?'correct':'wrong');paint();
 }
 function paint(best=null){
  const item=deck?.[round],done=phase==='done';
  if(phase==='ready'){root.innerHTML='<section class="p-quiz p-scroll" data-pulse-theme="'+game+'"><div class="p-quiz-intro"><span>'+label[2]+'</span><small>JUEGO INSTANTÁNEO</small><h2>'+label[0]+'</h2><p>'+label[1]+'</p><button class="pulse-btn" data-pquiz="start">Jugar ahora</button><small>Sin crear sala ni esperar a nadie.</small></div></section>';q('[data-pquiz]').onclick=()=>{Audio.unlock();begin()};return}
  if(done){root.innerHTML='<section class="p-quiz p-scroll" data-pulse-theme="'+game+'"><div class="p-quiz-intro"><span>'+(duel?(points>rival?'🏆':points===rival?'🤝':'⚡'):'⭐')+'</span><small>RESULTADO</small><h2>'+(duel?(points>rival?'¡Ganaste!':points===rival?'¡Empate!':'La máquina ganó'):'¡Ronda terminada!')+'</h2><strong>'+points+(duel?' – '+rival:' / '+deck.length)+'</strong><p>'+correct+' respuestas correctas · Récord '+(best??points)+'</p><button class="pulse-btn" data-pquiz="again">Jugar otra vez</button></div></section>';q('[data-pquiz]').onclick=begin;return}
  const options=item.options,correctIndex=item.answer,ink=item.ink;
  root.innerHTML='<section class="p-quiz p-scroll" data-pulse-theme="'+game+'"><div class="p-quiz-head"><small>'+label[0]+'</small><b>RONDA '+(round+1)+'/'+deck.length+'</b><div class="p-quiz-score"><span> tú '+points+'</span>'+(duel?'<span>🤖 máquina '+rival+'</span>':'<span>⭐ '+correct+' aciertos</span>')+'</div><div class="p-quiz-clock"><i></i></div><small class="p-quiz-seconds" aria-live="off"></small></div><div class="p-quiz-question"><h2>'+esc(item.prompt)+'</h2>'+(item.word?'<strong class="p-quiz-ink" style="color:'+esc(ink||'#fff')+'">'+esc(item.word)+'</strong>':'')+'</div><div class="p-quiz-options">'+options.map((v,i)=>'<button data-pquiz-option="'+i+'" '+(locked?'disabled':'')+' class="'+(locked&&i===correctIndex?'right':'')+'"><small>'+String.fromCharCode(65+i)+'</small>'+esc(v)+'</button>').join('')+'</div><p class="p-quiz-feedback" role="status">'+esc(feedback)+'</p><small class="p-quiz-guide">'+(duel?'Responde antes que la máquina.':'Una respuesta por pregunta.')+'</small></section>';
  root.querySelectorAll('[data-pquiz-option]').forEach(b=>b.onclick=()=>resolve(+b.dataset.pquizOption,'human'));
  updateClock()
 }
 function updateClock(){if(phase!=='play'&&phase!=='answer')return;const elapsed=Math.max(0,ctx.now()-started),limit=duel?6500:9000,sec=Math.max(0,Math.ceil((limit-elapsed)/1000));const bar=q('.p-quiz-clock i');if(bar)bar.style.width=100*Math.max(0,1-elapsed/limit)+'%';const text=q('.p-quiz-seconds');if(text)text.textContent=sec+' s'}
 function tick(){
  if(ctx.paused())return;
  if(phase==='play'){
   const now=ctx.now();updateClock();
   if(duel&&!botDone&&now>=botAt){botDone=true;const item=deck[round];resolve(botWrong?(item.answer+1)%item.options.length:item.answer,'bot')}
   if(phase==='play'&&now-started>=(duel?6500:9000))resolve(-1,'time')
  }else if(phase==='answer'&&ctx.now()>=advanceAt)advance();
 }
 paint();timer=setInterval(tick,90);
 const key=e=>{if(ctx.paused()||e.repeat||e.target.matches?.('input,textarea,select')||!/^[a-d1-4]$/i.test(e.key))return;const i=/\d/.test(e.key)?+e.key-1:e.key.toLowerCase().charCodeAt(0)-97;if(i>=0&&i<4){e.preventDefault();resolve(i,'human')}};
 window.addEventListener('keydown',key,{signal:ctx.signal});return ()=>clearInterval(timer)
}
export const memoryAnimals=['🦊','🐼','🦉','🐙','🐸','🐯','🐬','🦜','🐢','🦋'];
export function memoryDeck(rng=Math.random){const chosen=pulseShuffle(memoryAnimals,rng).slice(0,6);return pulseShuffle([...chosen,...chosen],rng)}
export function pulseMemory(root,ctx){
 let cards=memoryDeck(),flipped=[],found=new Set(),moves=0,locked=false,timer=null,start=ctx.now(),finished=false;
 function reset(){clearTimeout(timer);cards=memoryDeck();flipped=[];found.clear();moves=0;locked=false;finished=false;start=ctx.now();paint()}
 function paint(){
  root.innerHTML='<section class="p-memory p-scroll"><header><small>MEMORIA FLASH</small><h2>Encuentra las parejas</h2><p>'+found.size/2+'/6 parejas · '+moves+' intentos</p></header><div class="p-memory-grid">'+cards.map((v,i)=>{const show=found.has(i)||flipped.includes(i);return '<button data-pmemory="'+i+'" class="'+(found.has(i)?'matched':show?'flipped':'')+'" aria-label="'+(show?'Carta '+(i+1)+': '+v:'Carta '+(i+1)+' oculta')+'" '+(found.has(i)||locked?'disabled':'')+'>'+ (show?v:'?')+'</button>'}).join('')+'</div><p role="status">'+(finished?'¡Excelente! Todas las parejas en '+moves+' intentos.':'Toca dos cartas y recuerda sus dibujos.')+'</p><button class="pulse-btn" data-pmemory-reset>'+(finished?'Otra partida':'Mezclar')+'</button></section>';
  root.querySelectorAll('[data-pmemory]').forEach(b=>b.onclick=()=>flip(+b.dataset.pmemory));root.querySelector('[data-pmemory-reset]').onclick=reset;
 }
 function flip(i){if(locked||finished||found.has(i)||flipped.includes(i))return;Audio.unlock();Audio.sfx('tap');flipped.push(i);if(flipped.length===2){moves++;const [a,b]=flipped;if(cards[a]===cards[b]){found.add(a);found.add(b);flipped=[];Audio.sfx('correct');if(found.size===12){finished=true;memoryRecord('memory',Math.max(1,100-moves));Audio.sfx('win')}}else{locked=true;timer=setTimeout(()=>{flipped=[];locked=false;paint()},650)}}paint()}
 paint();return()=>clearTimeout(timer)
}
export function pulseReaction(root,ctx){
 let running=false,score=0,misses=0,streak=0,last=-1,target=4,start=0,deadline=0,timer=null,ended=false;
 function newTarget(){let next;do{next=Math.floor(Math.random()*9)}while(next===last);last=target=next;deadline=ctx.now()+1600}
 function begin(){Audio.unlock();running=true;ended=false;score=misses=streak=0;start=ctx.now();newTarget();paint()}
 function finish(){running=false;ended=true;memoryRecord('reaction',score);Audio.sfx('win');paint()}
 function paint(){
  root.innerHTML='<section class="p-reaction p-scroll"><header><small>REFLEJOS · 30 SEGUNDOS</small><h2>Atrapa estrellas</h2><p>'+(running?'⭐ '+score+' · Racha '+streak+' · Fallos '+misses:ended?'⭐ '+score+' estrellas atrapadas':'Toca la estrella dorada antes de que cambie.')+'</p><b class="p-react-time">'+(running?Math.max(0,Math.ceil((30000-(ctx.now()-start))/1000))+' s':'')+'</b></header><div class="p-reaction-grid">'+Array.from({length:9},(_,i)=>'<button data-preact="'+i+'" '+(!running?'disabled':'')+' class="'+(i===target&&running?'target':'')+'" aria-label="'+(i===target&&running?'Estrella':'Señuelo')+'">'+(i===target&&running?'⭐':['◆','●','✦'][i%3])+'</button>').join('')+'</div><p>Las estrellas valen puntos; los señuelos cortan la racha.</p><button class="pulse-btn" data-preact-start>'+ (running?'Reiniciar':ended?'Otra partida':'Empezar')+'</button></section>';
  root.querySelectorAll('[data-preact]').forEach(b=>b.onclick=()=>hit(+b.dataset.preact));root.querySelector('[data-preact-start]').onclick=begin
 }
 function hit(i){if(!running||ctx.paused())return;if(i===target){score++;streak++;Audio.sfx('correct');newTarget()}else{misses++;streak=0;Audio.sfx('wrong')}paint()}
 timer=setInterval(()=>{if(!running||ctx.paused())return;const now=ctx.now();if(now-start>=30000){finish();return}if(now>=deadline){misses++;streak=0;newTarget();paint()}else root.querySelector('.p-react-time').textContent=Math.max(0,Math.ceil((30000-(now-start))/1000))+' s'},130);
 paint();return()=>clearInterval(timer)
}
export const pulseQuizIds=Object.keys(labels);
