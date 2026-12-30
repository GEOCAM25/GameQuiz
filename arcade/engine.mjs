import {motorRaceOf} from './motor-progress.mjs'
import {MOTOR_RULES,motorWeather,motorDifficulty} from './motor-modern.mjs'
import {CROSS_ROUTES,CROSS_PACES} from './cross-modern.mjs'
import {SERPENT_MAPS,SERPENT_SPEEDS} from './serpent-modern.mjs'
import {VOTE_PACKS,VOTE_ROUNDS} from './vote-prompts.mjs'
import {startRush,tickRush,rushAction,rushPublic,leaveRush} from './rush.mjs'
import {isRush,rushLimit} from './rush-meta.mjs'
import {startDomino,tickDomino,dominoAction,dominoPublic,leaveDomino} from './domino.mjs'
import {startGallery,tickGallery,galleryAction,galleryPublic,galleryLeft} from './art-game.mjs'
import {startBlind,tickBlind,blindAction,blindPublic} from './blind.mjs'
import {startFootball,tickFootball,footballAction,footballRole,footballTeamAction,footballPublic,footballLeft} from './football.mjs'
import {triviaVisual} from './trivia-images.mjs'
import {EXTRA} from './trivia-extra.mjs'
import {startBowling,tickBowling,bowlAction,bowlingPublic} from './bowling.mjs'
import {startPool,tickPool,poolAction,leavePool} from './pool.mjs'
import {startOnlineDuel,tickOnlineDuel,answerOnlineDuel,onlineDuelPublic,leaveOnlineDuel} from './duel-online.mjs'
import {startLudo,tickLudo,leftLudo,ludoAction} from './ludo.mjs'
import {circuits,model,resolvePulses,motorSoloRank} from './motor.mjs'
import {tracks,verifyRun,raceDuration,raceBots,botFinish,raceQuota} from './race.mjs'
import {EASY} from './easy.mjs'
import {AVATARS,MODES,CATEGORIES,LEARN,ENGLISH,SENTENCES} from './catalog.mjs';
import {reserveLook,characterFor,sanitizeLook,EMOTES} from './characters.mjs';
import {courseFor,golfShot,settleGolf} from './golf.mjs';
import {startImpostor,spyPublic,spyAction,tickSpy} from './impostor.mjs';
import {startBingo,bingoPublic,bingoAction,startBach,bachPublic,bachAction,tickBach,calculateBach,LETTERS} from './party-games.mjs';
export const MAX_PLAYERS=30;
export const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
export function seeded(seed){let s=seed>>>0;return()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
export function shuffle(arr,rng=Math.random){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function choices(answer,rng){const a=new Set([answer]);for(let n=1;a.size<4;n++)a.add(answer+(rng()>.5?n:-n));return shuffle([...a],rng).map(String);}
// A stable question identity survives shuffling, rematches and server-generated round IDs.
export function triviaKey(prompt){let h=2166136261;for(const c of normalize(prompt).replace(/[^a-z0-9 ]/g,'')){h=Math.imul(h^c.charCodeAt(0),16777619)}return (h>>>0).toString(36)}
export function cleanTriviaRecent(values){return Array.isArray(values)?[...new Set(values.filter(x=>typeof x==='string'&&/^[a-z0-9]{1,7}$/.test(x)))].slice(-600):[]}
export function mergeTriviaRecent(...groups){const seen=new Set();for(const values of groups)for(const id of cleanTriviaRecent(values)){seen.delete(id);seen.add(id)}return [...seen].slice(-600)}
export function makeRounds({mode='party',count=8,difficulty='normal',category='learn',seed=1,bank=[],mixEasy=true,recent=[],motorStart=0,motorRules=MOTOR_RULES,motorWeather:weather='clear'}={}){
 const rng=seeded(seed),hard=difficulty==='hard',easy=difficulty==='easy';
 const baseBank=category==='english'?ENGLISH:category==='learn'?LEARN:bank;
 const raw=mode==='trivia'?[...baseBank,...(EXTRA[category]||[])]:baseBank;
 const pool=shuffle(raw.filter(q=>q&&typeof q.q==='string'&&Array.isArray(q.o)&&q.o.length===4&&q.o.every(o=>typeof o==='string')&&Number.isInteger(q.c)&&q.c>=0&&q.c<4),rng);
 if(!pool.length&&['trivia','party'].includes(mode))throw new Error('La categoría no contiene preguntas válidas.');
 // Prioritize unseen questions over difficulty quotas. Once exhausted, recycle oldest first.
 const dedupe=new Set();const unique=q=>{const id=triviaKey(q.q);if(dedupe.has(id))return false;dedupe.add(id);return true};
 if(mode==='trivia'&&mixEasy){
  const light=shuffle(EASY[category]||[],rng).filter(unique),deep=pool.filter(unique);
  pool.length=0;
  while(light.length||deep.length){
    const block=hard?[0,0,0,1]:easy?[1,1,1,1,0]:[1,1,0];
    for(const soft of shuffle(block,rng)){const q=soft?light.pop()||deep.pop():deep.pop()||light.pop();if(q)pool.push(q)}
  }
 }else {const uniquePool=pool.filter(unique);pool.splice(0,pool.length,...uniquePool)}
 if(['trivia','party'].includes(mode)&&recent.length){
  const order=new Map(cleanTriviaRecent(recent).map((k,i)=>[k,i]));
  const fresh=pool.filter(q=>!order.has(triviaKey(q.q)));
  const old=pool.filter(q=>order.has(triviaKey(q.q))).sort((a,b)=>order.get(triviaKey(a.q))-order.get(triviaKey(b.q)));
  pool.splice(0,pool.length,...fresh,...old);
 }
 let lastRule,streak=0
 const sentences=shuffle(SENTENCES,rng);let qi=0,wi=0;
 const kinds=shuffle(['trivia','numbers','memory','words','sequence','reaction'],rng);
 return Array.from({length:Math.max(1,Math.min(mode==='trivia'?pool.length:30,count))},(_,i)=>{
  const kind=mode==='party'?kinds[i%kinds.length]:mode;
  const base={id:`${seed}-${i}`,kind,emoji:'✦',explanation:'',study:null};
  if(kind==='trivia'){
   const q=pool[qi++%pool.length],order=shuffle([0,1,2,3],rng);
   const visual=mode==='trivia'?triviaVisual(category,q,seed+qi):null;
   return {...base,triviaKey:triviaKey(q.q),prompt:q.q,options:order.map(k=>q.o[k]),answer:order.indexOf(q.c),emoji:q.e||'🧠',img:visual?.src||(qi%3===1?'arcade/reference/'+category+'.svg':null),imgAlt:visual?.alt||'Ilustración temática',imgCredit:visual?.credit||'',imgSource:visual?.source||'',imgLicense:visual?.license||'',imgLicenseUrl:visual?.licenseUrl||'',explanation:q.explanation||`La respuesta del banco es «${q.o[q.c]}». Puedes repasarla al terminar.`};
  }
  if(kind==='bingo'||kind==='bachillerato')return {...base,prompt:kind==='bingo'?'Bingo del club':'Bachillerato · ronda '+(i+1),answer:null,explanation:'Completa el reto con tu grupo.'};
  if(kind==='ludo')return {...base,prompt:'Ludo'};
  if(kind==='motor')return {...base,motorRules,motorWeather:motorWeather(weather),track:(i+motorStart)%circuits.length,prompt:circuits[(i+motorStart)%circuits.length].name,explanation:'Elige un cristal por carril. Pulso suma 1 s al rival más cercano hasta 65 m por delante. Escudo bloquea el ataque. Derrapa para recargar nitro.'};
  if(kind==='race')return {...base,track:i%tracks.length,prompt:tracks[i%tracks.length].name,explanation:'Completa el circuito lo más rápido posible. Los controles se verifican al cruzar la meta.'};
  if(kind==='golf')return {...base,prompt:'Hoyo '+(i+1)+' · '+courseFor(i).name,course:courseFor(i),answer:'hole',explanation:'Controla la potencia. Aprovecha los rebotes: cada golpe extra reduce 120 puntos. Máximo: 8 golpes por hoyo.'};
  if(kind==='impostor')return {...base,prompt:'Impostor · ronda '+(i+1),answer:'team',explanation:'Observa las pistas y busca contradicciones. Las pistas y los votos se revelan al cerrar cada fase.'};
  if(kind==='stroop'){const colors=[['Verde','#218759'],['Azul','#3864c0'],['Rojo','#c7364b'],['Morado','#8750a9']],ink=Math.floor(rng()*4),word=(ink+1+Math.floor(rng()*3))%4;const rule=streak>=2?!lastRule:rng()<.5;streak=rule===lastRule?streak+1:1;lastRule=rule;return {...base,readWord:rule,prompt:rule?'¿Qué palabra está escrita?':'¿De qué color es la tinta?',word:colors[word][0],ink:colors[ink][1],options:colors.map(c=>c[0]),answer:rule?word:ink,emoji:'🎨',explanation:'Decía «'+colors[word][0]+'» en tinta '+colors[ink][0].toLowerCase()+'. Se pedía '+(rule?'la palabra.':'el color de la tinta.')};}
  if(kind==='balance'){const a=2+Math.floor(rng()*20),b=2+Math.floor(rng()*12),target=a+b,answerText=a+' + '+b,o=shuffle([answerText,(a+1)+' + '+b,a+' + '+(b+3),(a+4)+' + '+b],rng);return {...base,prompt:'Equilibra la balanza: '+target,options:o,answer:o.indexOf(answerText),emoji:'⚖️',explanation:answerText+' = '+target+'. Las otras expresiones suman '+(target+1)+', '+(target+3)+' y '+(target+4)+'.'};}
  if(kind==='numbers'){
   const a=1+Math.floor(rng()*(hard?40:easy?9:15)),b=1+Math.floor(rng()*(hard?12:easy?9:12));
   const op=easy?'+':['+','−','×'][Math.floor(rng()*3)];
   const answer=op==='+'?a+b:op==='−'?Math.max(a,b)-Math.min(a,b):a*b;
   const x=op==='−'?Math.max(a,b):a,y=op==='−'?Math.min(a,b):b,o=choices(answer,rng);
   return {...base,prompt:`${x} ${op} ${y}`,subtitle:'Encuentra el resultado en órbita.',options:o,answer:o.indexOf(String(answer)),emoji:'🪐',explanation:`${x} ${op} ${y} = ${answer}.${op==='×'?` Multiplicar es sumar ${x}, ${y} veces.`:op==='+'?' Para sumar mentalmente, puedes completar primero la decena más cercana.':' Para restar, puedes contar cuánto falta desde el número menor hasta el mayor.'}`};
  }
  if(kind==='memory'){
   const icons=shuffle(['🚀','🌵','🍉','🐙','🍄','⭐','🦊','🎈','🍋','🐸','🎸','🪐'],rng).slice(0,hard?6:easy?3:4);
   const target=Math.floor(rng()*icons.length),o=shuffle([...new Set([icons[target],...shuffle(['🚀','🌵','🍉','🐙','🍄','⭐','🦊','🎈','🍋','🐸','🎸','🪐'],rng)])].slice(0,4),rng);
   return {...base,prompt:`¿Qué había en la posición ${target+1}?`,options:o,answer:o.indexOf(icons[target]),study:icons,studyMs:easy?5000:hard?3000:4000,emoji:'🧩',explanation:`En la posición ${target+1} estaba ${icons[target]}. Agrupar las imágenes en una historia ayuda a recordar el orden.`};
  }
  if(kind==='words'){
   const [sentence,translation,explanation]=sentences[wi++%sentences.length];
   return {...base,prompt:translation,subtitle:'Toca las palabras para construir la frase en inglés.',tokens:shuffle(sentence.split(' '),rng),answer:sentence,emoji:'💬',explanation:`${sentence}. ${explanation}`};
  }
  if(kind==='sequence'){
   const start=1+Math.floor(rng()*10),step=1+Math.floor(rng()*(hard?8:4)),geometric=hard&&rng()>.5;
   const seq=Array.from({length:4},(_,j)=>geometric?start*2**j:start+j*step),answer=geometric?start*16:start+4*step,o=choices(answer,rng);
   return {...base,prompt:seq.join('  ·  ')+'  ·  ?',options:o,answer:o.indexOf(String(answer)),emoji:'🔮',explanation:geometric?`Cada número se multiplica por 2. Después de ${seq[3]} viene ${answer}.`:`Suma ${step} en cada paso: ${seq[3]} + ${step} = ${answer}.`};
  }
  if(kind==='reaction')return {...base,prompt:'Espera la señal verde',waitMs:1800+Math.floor(rng()*2600),answer:'go',emoji:'⚡',explanation:'Controlar el impulso de tocar antes de la señal también es parte de la atención.'};
  throw new Error('Modo de juego desconocido.');
 });
}
export function createMatch({code,seed=1,settings={}}={}){
 return {code,seed,settings:{mode:'party',count:8,time:25,difficulty:'normal',category:'learn',study:true,...settings},phase:'lobby',players:[],hostId:null,rounds:[],index:-1,startedAt:0,deadline:0,answers:{},history:[],messages:[],version:0,createdAt:Date.now(),updatedAt:Date.now(),locked:false,karaoke:{queue:[],now:null,playing:false,revision:0}};
}
export function addPlayer(room,{id,name,avatar,look,vehicle,profilePublic=null},now=Date.now()){
 if(profilePublic){name=profilePublic.name;look=profilePublic.look;}
 name=String(name||'').replace(/[\x00-\x1f]/g,'').trim().slice(0,20);
 if(!name)throw new Error('Escribe tu nombre para entrar.');
 if(isRush(room.settings.mode)&&room.players.length>=rushLimit(room.settings.mode))throw Error('Este minijuego admite hasta '+rushLimit(room.settings.mode)+' jugadores.');
 if(room.settings.mode==='domino'&&room.players.length>=4)throw Error('Dominó admite hasta cuatro jugadores.');
 if(room.settings.mode==='pool'&&room.players.length>=2)throw Error('Pool admite dos jugadores.');
 if(room.settings.mode==='duel-online'&&room.players.length>=2)throw Error('El duelo online admite solo dos jugadores.');
 if(room.settings.mode==='ludo'&&room.players.length>=4)throw Error('La mesa de Ludo ya tiene 4 jugadores.');
 if(room.players.length>=MAX_PLAYERS)throw new Error('La sala ya tiene 30 jugadores.');
 if(room.phase!=='lobby'&&room.phase!=='karaoke'&&!(room.settings.mode==='football'&&room.phase==='football'))throw new Error('La partida ya empezó. Espera a la siguiente.');
 if(room.locked)throw new Error('El anfitrión cerró el ingreso a la sala.');
 if(room.players.some(p=>normalize(p.name)===normalize(name)))throw new Error('Ese nombre ya está en uso.');
 const chosen=profilePublic?sanitizeLook(look):reserveLook(room.players,look),a=characterFor(chosen).emoji;
 const p={id,name,avatar:a,look:chosen,...(profilePublic?{profileId:profilePublic.id,profileSummary:profilePublic.summary??null}:{}),vehicle:model(vehicle).id,emote:null,chatMuted:false,score:0,correct:0,streak:0,bestStreak:0,ready:false,connected:true,lastSeen:now,joinedAt:now};
 if(room.settings.mode==='football'&&room.phase==='football')p.footballRole='watch';room.players.push(p);if(!room.hostId)room.hostId=id;return p;
}
export function begin(room,now=Date.now(),bank=[],recent=[]){
 if(!['lobby','results'].includes(room.phase))throw new Error('Ya hay una partida en curso.');
 room.introUntil=0
 if(room.settings.countIn&&['bowling','pool','domino','ludo','bingo','galeria','impostor'].includes(room.settings.mode)){
  now+=3000;room.introUntil=now
 }
 if(isRush(room.settings.mode))return startRush(room,now);
 if(room.settings.mode==='galeria')return startGallery(room,now)
 if(room.settings.mode==='blind'){startBlind(room,now,seeded(room.seed));return;}
 if(room.settings.mode==='football'){startFootball(room,now);return;}
 if(room.settings.mode==='bowling'){startBowling(room,now);return;}
 if(room.settings.mode==='pool'){startPool(room,now);return;}
 if(room.settings.mode==='domino'){startDomino(room,now);return;}
 if(room.settings.mode==='duel-online'){startOnlineDuel(room,now);return;}
 if(room.settings.mode==='karaoke'){room.phase='karaoke';return;}
 if(room.settings.mode==='impostor'&&room.players.filter(p=>p.connected).length<3)throw new Error('Impostor necesita al menos 3 personas.');
 if(room.settings.mode==='ludo'&&(room.players.length>4||room.players.filter(p=>p.connected).length<2))throw Error('Ludo necesita de 2 a 4 personas.');
 room.pause=null;room.triviaSeen??={};
 const category=room.settings.category,availableRecent=room.settings.day||room.settings.practice?[]:mergeTriviaRecent(cleanTriviaRecent(recent),room.triviaSeen[category]);
 if(room.settings.mode==='motor'){room.settings.motorRules=room.settings.motorRules===1?1:MOTOR_RULES;room.settings.motorSeries=[1,3,5].includes(+room.settings.motorSeries)?+room.settings.motorSeries:5;room.settings.motorDifficulty=motorDifficulty(room.settings.motorDifficulty);room.settings.motorWeather=motorWeather(room.settings.motorWeather);}
 room.bachUsedLetters=[];room.rounds=makeRounds({...room.settings,count:room.settings.mode==='ludo'?1:room.settings.mode==='motor'?([1,3,5].includes(+room.settings.motorSeries)?+room.settings.motorSeries:circuits.length):room.settings.mode==='golf'?8:['race','bachillerato'].includes(room.settings.mode)?5:room.settings.mode==='bingo'?1:room.settings.count,seed:room.seed,bank,recent:availableRecent});
 if(['trivia','party'].includes(room.settings.mode)&&!room.settings.day&&!room.settings.practice)room.triviaSeen[category]=mergeTriviaRecent(availableRecent,room.rounds.filter(q=>q.triviaKey).map(q=>q.triviaKey));
 room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0;});
 room.history=[];room.index=-1;room.raceTourney=room.settings.mode==='race'?{active:[...room.players.map(p=>p.id),...(room.code==='SOLO'?raceBots:[])],finished:[],eliminated:{},closed:false,champion:null,seq:0}:null;nextRound(room,now);
}
export function nextRound(room,now=Date.now()){
 if(room.settings.mode==='race'&&room.raceTourney&&room.index>=0){
   const r=room.raceTourney
   const available=r.finished.map(f=>f.id).filter(id=>raceBots.includes(id)||room.players.some(p=>p.id===id))
   if(room.index===room.rounds.length-1||!available.some(id=>room.players.some(p=>p.id===id))){room.phase='results';room.deadline=0;return}
   r.active=available
 }

 if(room.settings.mode==='impostor'&&room.players.filter(p=>p.connected).length<3){room.phase='results';room.deadline=0;return;}
 room.pause=null;room.pauseUsed=[];room.index++;room.answers={};
 if(room.index>=room.rounds.length){room.phase='results';room.deadline=0;return;}
 if(room.settings.mode==='ludo'){startLudo(room,now);return;}
 if(room.settings.mode==='bingo'){startBingo(room,now,seeded(room.seed));return;}
 if(room.settings.mode==='bachillerato'){room.bach=null;room.phase='bach-ready';room.startedAt=room.deadline=0;return;}
 if(room.settings.mode==='impostor'){startImpostor(room,now,seeded(room.seed+room.index*17));return;}
 room.phase='countdown';room.startedAt=now+(room.settings.mode==='motor'?6000:room.settings.mode==='race'?3000:room.code==='SOLO'?(room.index===0?(room.settings.countIn?3000:1800):0):3000);
 if(room.startedAt===now)room.phase='playing';
 const q=room.rounds[room.index];
 if(q.kind==='race'&&room.raceTourney){
   const r=room.raceTourney;
   r.finished=[];r.closed=false;r.quota=raceQuota(r.active.length,room.index,room.rounds.length);
   r.botTimes=Object.fromEntries(r.active.filter(id=>raceBots.includes(id)).map(id=>[id,botFinish(tracks[q.track],id)]));r.seq++;
 }
 if(q.kind==='golf')room.golf=Object.fromEntries(room.players.map(p=>[p.id,{x:q.course.start[0],y:q.course.start[1],strokes:0,sunk:false,readyAt:0,path:[],at:0}]));
 room.deadline=room.startedAt+(['race','motor'].includes(q.kind)?raceDuration:q.kind==='golf'?90000:(q.studyMs||0)+(q.waitMs||0)+room.settings.time*1000);
}
export function evaluate(q,value){
 if(q.kind==='words')return typeof value==='string'&&normalize(value)===normalize(q.answer);
 return value===q.answer;
}
export function answer(room,playerId,value,roundId,now=Date.now()){
 if(room.pause){tickPause(room,now);if(room.pause)throw new Error('La partida está en pausa.');}
 if(room.phase==='countdown'&&now>=room.startedAt&&now<room.deadline)room.phase='playing';
 if(now>=room.deadline&&room.phase==='playing')throw new Error('El tiempo para responder terminó.');
 if(room.phase!=='playing')throw new Error('Esta ronda no está recibiendo respuestas.');
 const q=room.rounds[room.index],p=room.players.find(p=>p.id===playerId);
 if(!p)throw new Error('Jugador no encontrado.');
 if(roundId!==q.id)throw new Error('La ronda cambió. Vuelve a intentarlo.');
 if(room.answers[playerId])return room.answers[playerId];
 if(q.studyMs&&now<room.startedAt+q.studyMs)throw new Error('Primero observa las fichas.');
 if((q.options&&(!Number.isInteger(value)||value<0||value>=q.options.length))||(q.kind==='words'&&(typeof value!=='string'||value.length>200))||(q.kind==='reaction'&&value!=='go'))throw new Error('Respuesta no válida.');
 if(['race','motor','golf','impostor'].includes(q.kind))throw new Error('Usa los controles de este minijuego.');
 const early=q.kind==='reaction'&&now<room.startedAt+q.waitMs;
 const correct=!early&&evaluate(q,value);
 const elapsed=Math.max(0,now-room.startedAt-(q.studyMs||q.waitMs||0));
 const bonus=Math.round(150*Math.max(0,1-elapsed/(room.settings.time*1000)));
 const streakBonus=correct?Math.min(150,p.streak*30):0;
 const result=award(room,p,{playerId,value,correct,points:correct?800+bonus+streakBonus:0,basePoints:correct?800:0,speedBonus:correct?bonus:0,streakBonus,elapsed,early});
 if(room.players.filter(p=>p.connected).every(p=>room.answers[p.id]))reveal(room,now);
 return result;
}
export function reveal(room,now=Date.now()){
 if(room.phase!=='playing')return;
 room.phase='reveal';const q=room.rounds[room.index];
 if(q.kind==='motor')resolvePulses(room,circuits[q.track])
 let motorRank;
 if(q.kind==='motor'&&q.motorRules===MOTOR_RULES){
  motorRank=room.players.map(p=>{const a=room.answers[p.id];return {id:p.id,name:p.name,finished:!!a?.correct,elapsed:a?.correct?a.elapsed:null,penalty:a?.penalty||0,points:a?.points||0}});
  if(room.code==='SOLO')motorRank.push(...(room.answers[room.players[0]?.id]?.motorBots||[]));
  motorRank.sort((a,b)=>Number(b.finished)-Number(a.finished)||(a.elapsed??Infinity)-(b.elapsed??Infinity)||a.id.localeCompare(b.id));
  for(const a of Object.values(room.answers))delete a.motorBots;
 }
 for(const p of room.players)if(!room.answers[p.id])p.streak=0;
 room.history.push({id:q.id,prompt:q.prompt,kind:q.kind,answer:q.kind==='words'?q.answer:q.kind==='reaction'?'Tocar después de la señal':q.kind==='golf'?'Embocar con el menor número de golpes':q.options?.[q.answer]||'Ronda completada',explanation:q.explanation,answers:structuredClone(room.answers),...(motorRank?{motorRank}: {})});
 room.deadline=q.kind==='race'?now+5500:room.settings.study?0:now+6500;
}
// Pauses are authoritative and use wall-clock deadlines even if everyone backgrounds the app.
export function pauseAction(room,p,a,now=Date.now()){
 const blind=room.settings.mode==='blind'&&room.blind?.rules===2&&room.phase==='blind'&&room.code!=='SOLO';
 const gallery=room.settings.mode==='galeria'&&room.gallery?.rules===2&&['art-draw','art-vote'].includes(room.phase)&&room.code!=='SOLO';
 if(!gallery&&!blind&&(!['trivia','party'].includes(room.settings.mode)||!['playing','countdown'].includes(room.phase)))throw Error('La pausa no está disponible en este momento.');
 if(blind&&a.type!=='resume'&&(!room.blind.lanes[p.id]||room.blind.lanes[p.id].done))throw Error('Solo un jugador activo puede pausar.');
 if(gallery&&a.type!=='resume'){
  const g=room.gallery,eligible=room.phase==='art-draw'?g.active.includes(p.id)&&!g.drawings[p.id]:g.order.includes(p.id)&&!g.votes[p.id];
  if(!eligible)throw Error('Solo un artista que aún está participando puede pausar.')
 }
 if(!room.players.some(x=>x.id===p.id))throw Error('Jugador no encontrado.');
 if(room.pause)tickPause(room,now);
 if(a.type==='resume'){
  if(!room.pause||room.pause.resumeAt)throw Error('La cuenta regresiva ya comenzó.');
  if(p.id!==room.pause.by&&p.id!==room.hostId)throw Error('Solo quien pausó o el anfitrión puede continuar.');
  room.pause.resumeAt=now+3000;return;
 }
 if(room.pause)throw Error('La partida ya está pausada.');
 if(now>=room.deadline)throw Error('La ronda ya terminó.');
 room.pauseUsed??=[];
 if(room.pauseUsed.includes(p.id))throw Error('Ya usaste una pausa en esta ronda.');
 room.pauseUsed.push(p.id);
 room.pause={by:p.id,name:p.name,at:now,until:now+90000,resumeAt:0};
}
export function tickPause(room,now){
 const pause=room.pause;
 if(!pause)return false;
 if(!pause.resumeAt&&now>=pause.until)pause.resumeAt=pause.until+3000;
 if(!pause.resumeAt||now<pause.resumeAt)return true;
 const shift=pause.resumeAt-pause.at;
 room.startedAt+=shift;if(room.deadline)room.deadline+=shift;
 if(room.settings.mode==='blind'&&room.blind?.rules===2){const b=room.blind;b.startAt+=shift;b.roundAt+=shift;for(const lane of Object.values(b.lanes)){lane.wordAt+=shift;if(lane.finishedAt!==null)lane.finishedAt+=shift;if(lane.lastTry!==null)lane.lastTry+=shift;}}
 room.pause=null;return false;
}
export function tick(room,now=Date.now()){
 if(room.introUntil>now)return
 if(room.phase==='rush')return tickRush(room,now);
 if(room.phase.startsWith('art-')){if(room.gallery?.rules===2&&tickPause(room,now))return;return tickGallery(room,now)}
 if(room.phase==='blind'){if(room.blind?.rules===2&&tickPause(room,now))return;tickBlind(room,now);return;}
 if(room.phase==='football'){tickFootball(room,now);return;}
 if(tickPause(room,now))return;
 if(room.phase==='bowling'){tickBowling(room,now);return;}
 if(room.phase==='pool'){tickPool(room,now);return;}
 if(room.phase==='domino'){tickDomino(room,now);return;}
 if(room.phase.startsWith('duel-')){tickOnlineDuel(room,now);return;}
 if(room.phase==='ludo'){tickLudo(room,now);return;}
 if(room.phase.startsWith('bach-')){tickBach(room,now,(...a)=>scoreBach(room,...a));return;}
 if(room.phase.startsWith('spy-')){tickSpy(room,now,(...a)=>finishSpy(room,...a));return;}
 if(room.settings.mode==='race'&&room.raceTourney){
   if(room.phase==='countdown'&&now>=room.startedAt)room.phase='playing';
   if(room.phase==='playing')settleRace(room,now);
   if(room.phase==='reveal'&&room.deadline&&now>=room.deadline)nextRound(room,now);
   return;
 }
 if(room.phase==='playing'&&room.settings.mode==='golf')settleGolf(room,now,award,reveal);
 // A driver can still be sending telemetry when the presence check is delayed.
 const racing=['motor','race'].includes(room.settings.mode)
 if(room.phase==='playing'&&room.players.some(p=>p.connected)&&room.players.every(p=>room.answers[p.id]||(!racing&&!p.connected)))reveal(room,now);
 if(room.phase==='countdown'&&now>=room.startedAt)room.phase='playing';
 if(room.phase==='playing'&&now>=room.deadline)reveal(room,now);
 if(room.phase==='reveal'&&room.deadline&&now>=room.deadline)nextRound(room,now);
}
export function snapshot(room,playerId,now=Date.now()){
 const q=room.rounds[room.index];let question=null;
 if(q&&(['playing','reveal'].includes(room.phase)||['motor','race'].includes(q.kind)&&room.phase==='countdown')){
  const {answer,explanation,study,...safe}=q;
  question={...safe,study:study&& ((room.pause?.at??now)<room.startedAt+q.studyMs||room.phase==='reveal')?study:null};
  if(room.phase==='reveal')Object.assign(question,{answer,explanation,study});
 }
 return {introUntil:room.introUntil||0,rush:isRush(room.settings.mode)?rushPublic(room,playerId,now):null,gallery:room.settings.mode==='galeria'?galleryPublic(room,playerId):null,blind:room.settings.mode==='blind'?blindPublic(room,playerId,now):null,football:room.settings.mode==='football'?footballPublic(room,playerId):null,race:room.settings.mode==='race'&&room.raceTourney?racePublic(room,playerId):null,matchId:[room.code,room.createdAt,room.rounds[0]?.id||room.seed,room.settings.mode].join(':'),pause:room.pause||null,canPause:!room.pause&&!(room.pauseUsed||[]).includes(playerId),code:room.code,settings:room.settings,phase:room.phase,hostId:room.hostId,players:room.players.map(({lastSeen,...p})=>{if(room.rush?.mode==='vote'&&room.rush?.socialVersion===3&&p.id!==playerId){p.score=0;p.correct=0;}const a=room.answers[p.id];if(a&&['playing','countdown'].includes(room.phase)){p.score-=a.points;p.correct-=a.correct?1:0;p.streak=a.priorStreak;p.bestStreak=a.priorBestStreak;}return p;}),index:room.index,total:room.rounds.length,startedAt:room.startedAt,deadline:room.deadline,question,me:playerId,answeredIds:Object.keys(room.answers),myAnswer:room.answers[playerId]?room.phase==='reveal'||room.phase==='results'?room.answers[playerId]:{submitted:true,value:room.answers[playerId].value}:null,history:room.history.map(h=>({...h,answers:undefined,mine:h.answers[playerId]||null})),messages:room.messages.filter(m=>!m.to||m.to===playerId||m.playerId===playerId),ludo:room.settings.mode==='ludo'&&room.ludo?{...room.ludo,roundId:room.rounds[0]?.id}:null,bingo:room.settings.mode==='bingo'?bingoPublic(room,playerId):null,bach:room.settings.mode==='bachillerato'?bachPublic(room,playerId):null,impostor:room.settings.mode==='impostor'?spyPublic(room,playerId):null,golf:room.settings.mode==='golf'?room.golf:null,duel:room.settings.mode==='duel-online'?onlineDuelPublic(room,playerId):null,pool:room.settings.mode==='pool'?room.pool:null,domino:room.settings.mode==='domino'?dominoPublic(room,playerId):null,bowling:room.settings.mode==='bowling'?bowlingPublic(room,playerId):null,locked:room.locked,karaoke:room.karaoke,serverNow:now,version:room.version};
}
export function validSettings(input={}){
 const s={};if(input.crossRoute==='random'||Object.hasOwn(CROSS_ROUTES,input.crossRoute))s.crossRoute=input.crossRoute;if(Object.hasOwn(CROSS_PACES,input.crossPace))s.crossPace=input.crossPace;if(Object.hasOwn(SERPENT_MAPS,input.snakeMap))s.snakeMap=input.snakeMap;if(Object.hasOwn(SERPENT_SPEEDS,input.snakeSpeed))s.snakeSpeed=input.snakeSpeed;if(Object.hasOwn(VOTE_PACKS,input.votePack))s.votePack=input.votePack;if(VOTE_ROUNDS.includes(+input.voteRounds))s.voteRounds=+input.voteRounds;if(['random','urban','sunset','orbital'].includes(input.towerStyle))s.towerStyle=input.towerStyle;if(['random','glacier','lava','galaxy'].includes(input.floorMap))s.floorMap=input.floorMap;if(['random','palace','garden','moon'].includes(input.crownMap))s.crownMap=input.crownMap;if(input.countIn===true)s.countIn=true;if(input.mode==='motor'&&circuits[+input.motorStart])s.motorStart=+input.motorStart;if([1,3,5].includes(+input.motorSeries))s.motorSeries=+input.motorSeries;if(['easy','normal','hard'].includes(input.motorDifficulty))s.motorDifficulty=input.motorDifficulty;if(['clear','rain','sunset'].includes(input.motorWeather))s.motorWeather=input.motorWeather;if([1,2].includes(+input.motorRules))s.motorRules=+input.motorRules;if(typeof input.motorVehicle==='string'&&model(input.motorVehicle).id===input.motorVehicle)s.motorVehicle=input.motorVehicle;if([6,9,10].includes(+input.dominoMax))s.dominoMax=+input.dominoMax;if([2,3,4].includes(+input.dominoSeats))s.dominoSeats=+input.dominoSeats;if(['rounds','race'].includes(input.blindVariant))s.blindVariant=input.blindVariant;if(['easy','normal','hard'].includes(input.blindDifficulty))s.blindDifficulty=input.blindDifficulty;if([1,2].includes(+input.blindVersion))s.blindVersion=+input.blindVersion;if([0,1,2,3,4,5].includes(+input.footballSize))s.footballSize=+input.footballSize;if([90,180,300].includes(+input.footballTime))s.footballTime=+input.footballTime;if(['copa','night','coast'].includes(input.footballPitch))s.footballPitch=input.footballPitch;if(['easy','normal','hard'].includes(input.footballDifficulty))s.footballDifficulty=input.footballDifficulty;if(['normal','quick'].includes(input.bowlingVariant))s.bowlingVariant=input.bowlingVariant;if(['normal','quick'].includes(input.poolVariant))s.poolVariant=input.poolVariant;if([3,5,7].includes(+input.duelGoal))s.duelGoal=+input.duelGoal;if(['mix','numbers','sequence','stroop','trivia'].includes(input.duelTheme))s.duelTheme=input.duelTheme;if(['quick','classic'].includes(input.variant))s.variant=input.variant;if(MODES.some(m=>m.id===input.mode&&!m.soloOnly))s.mode=input.mode;
 if([6,8,10,15,20,30].includes(+input.count))s.count=+input.count;
 if([15,25,40,60].includes(+input.time))s.time=+input.time;
 if(['easy','normal','hard'].includes(input.difficulty))s.difficulty=input.difficulty;
 if(CATEGORIES.some(([key])=>key===input.category))s.category=input.category;
 if(Array.isArray(input.omitLetters)){const omitted=[...new Set(input.omitLetters.filter(x=>LETTERS.includes(x)))];if(omitted.length<LETTERS.length)s.omitLetters=omitted;}
 if(typeof input.study==='boolean')s.study=input.study;return s;
}

function racePublic(room,playerId){
 const r=room.raceTourney;
 return {active:[...r.active],quota:r.quota,finished:r.finished.map(x=>({...x})),closed:r.closed,eliminated:{...r.eliminated},champion:r.champion,seq:r.seq,
   status:r.eliminated[playerId]!==undefined?'eliminated':r.finished.some(x=>x.id===playerId)?'qualified':r.active.includes(playerId)?'racing':'eliminated'}
}
function addRaceFinish(room,id,frame){
 const r=room.raceTourney;
 if(r.closed||r.finished.length>=r.quota||r.finished.some(x=>x.id===id)||!r.active.includes(id))return;
 const place=r.finished.length+1;
 r.finished.push({id,frame,place});r.seq++;
 const player=room.players.find(p=>p.id===id);
 if(player){
   const elapsed=Math.round(frame*1000/30),points=(room.index+1)*1000+Math.max(100,900-place*20);
   award(room,player,{value:(elapsed/1000).toFixed(2)+' s · '+place+'º clasificado',elapsed,place,points,basePoints:points,speedBonus:0,streakBonus:0,correct:true,qualified:true})
 }
}
function settleRace(room,now,beforeFrame=null){
 const r=room.raceTourney;if(room.phase!=='playing'||r.closed)return;
 const elapsed=Math.floor((now-room.startedAt)*30/1000);
 const due=Object.entries(r.botTimes||{}).filter(([id,f])=>f&&f<=elapsed&&(beforeFrame!==null?f<beforeFrame:f<=elapsed-5)).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0]));
 for(const [id,frame] of due)addRaceFinish(room,id,frame);
 const pool=r.active.filter(id=>raceBots.includes(id)||room.players.some(p=>p.id===id));
 const enough=r.finished.length>=r.quota,noneLeft=pool.every(id=>r.finished.some(x=>x.id===id));
 if(!enough&&!noneLeft&&now<room.deadline)return;
 r.closed=true;r.seq++;
 const finished=new Set(r.finished.map(x=>x.id));
 for(const id of r.active)if(!finished.has(id)){
   r.eliminated[id]=room.index;
   const p=room.players.find(x=>x.id===id);
   if(p&&!room.answers[id])award(room,p,{value:'Eliminado · sin clasificar',points:0,basePoints:0,speedBonus:0,streakBonus:0,correct:false,qualified:false})
 }
 if(room.index===room.rounds.length-1)r.champion=r.finished[0]?.id??null;
 reveal(room,now);
}
function award(room,p,result){const priorStreak=p.streak,priorBestStreak=p.bestStreak;p.streak=result.correct?p.streak+1:0;p.bestStreak=Math.max(p.bestStreak,p.streak);if(result.correct)p.correct++;p.score+=result.points;room.answers[p.id]={...result,playerId:p.id,priorStreak,priorBestStreak};return room.answers[p.id];}
function finishSpy(room,winner,now,reason){const s=room.impostor;s.outcome={winner,reason};for(const p of room.players){const spy=s.impostors.includes(p.id),won=spy?winner==='impostors':winner==='detectives',voteRight=!spy&&s.impostors.includes(s.votes[p.id]),bonus=voteRight&&winner!=='cancelled'?200:0;award(room,p,{value:s.votes[p.id]||'Sin voto',correct:won,points:(won?800:0)+bonus,basePoints:won?800:0,speedBonus:0,streakBonus:bonus,elapsed:now-room.startedAt});}room.phase='reveal';room.history.push({id:room.rounds[room.index].id,prompt:room.rounds[room.index].prompt,kind:'impostor',answer:s.word,explanation:reason,answers:structuredClone(room.answers)});room.deadline=room.settings.study?0:now+12000;}
export function gameAction(room,p,a,now=Date.now()){
 if(room.introUntil>now)throw Error('Espera la cuenta regresiva.')
 if(a.type==='rush')return rushAction(room,p,a,now);
 if(['pause','resume'].includes(a.type))return pauseAction(room,p,a,now);
 if(a.type==='art')return galleryAction(room,p,a,now)
 if(a.type==='blind')return blindAction(room,p,a,now);
 if(a.type==='football')return footballAction(room,p,a,now);
 if(a.type==='footballRole')return footballRole(room,p,a);
 if(a.type==='footballTeam')return footballTeamAction(room,p,a);
 if(a.type==='bowling')return bowlAction(room,p,a,now);
 if(a.type==='pool')return poolAction(room,p,a,now);
 if(a.type==='domino')return dominoAction(room,p,a,now);
 if(a.type==='duelAnswer')return answerOnlineDuel(room,p,a,now);
 if(a.type==='ludo')return ludoAction(room,p,a,now);
 if(a.type==='bingo')return bingoAction(room,p,a,now,n=>finishBingo(room,n));
 if(a.type==='bach'&&a.kind==='draw'){
   if(room.phase!=='bach-ready'||room.settings.mode!=='bachillerato'||p.id!==room.hostId||a.roundId!==room.rounds[room.index].id)throw Error('Solo el anfitrión puede sortear la letra al inicio de la ronda.')
   startBach(room,now,seeded(room.seed+room.index*197));return
 }
 if(a.type==='bach')return bachAction(room,p,a,now,n=>scoreBach(room,n));
 if(a.type==='bachExtend'){if(p.id!==room.hostId||room.phase!=='results'||room.settings.mode!=='bachillerato')throw new Error('La ampliación se elige al terminar la partida.');for(let i=0;i<3;i++)room.rounds.push({id:room.code+'-extra-'+room.rounds.length,kind:'bachillerato',prompt:'Bachillerato · ronda '+(room.rounds.length+1)});room.index=room.rounds.length-4;nextRound(room,now);return;}
 if(a.type==='race'){
   if(room.settings.mode==='race'&&room.raceTourney){
     if(room.phase==='countdown'&&now>=room.startedAt)room.phase='playing';
     const r=room.raceTourney;
     if(r.finished.some(x=>x.id===p.id)&&a.roundId===room.rounds[room.index]?.id)return;
     const run=verifyRun(room,p,a,now);
     if(!run.finish)throw Error('Aún no cruzas la meta.');
     // NPC arrivals are resolved first if strictly earlier; allow a short
     // presentation margin for the local client to submit its same-frame finish.
     settleRace(room,now,run.finish);
     if(r.closed)throw Error('Se llenaron los cupos de clasificación.');
     addRaceFinish(room,p.id,run.finish);
     settleRace(room,now);return;
   }
   const run=verifyRun(room,p,a,now)
   if(!run.finish)throw Error('Aún no cruzas la meta.')
   if(room.answers[p.id])return
   const elapsed=Math.round(run.finish*1000/30)
   const points=room.settings.mode==='motor'?Math.max(100,3200-Math.round(elapsed/20)):Math.max(100,1800-Math.round(elapsed/40))
   award(room,p,{value:(elapsed/1000).toFixed(2)+' s',elapsed,points,basePoints:points,speedBonus:0,streakBonus:0,correct:true})
   if(room.settings.mode==='motor'&&room.rounds[room.index].motorRules===MOTOR_RULES){
     room.answers[p.id].motorStats=motorRaceOf(run,room.rounds[room.index]);
     if(room.code==='SOLO')room.answers[p.id].motorBots=motorSoloRank(a.keys,room.rounds[room.index],p.vehicle,motorDifficulty(room.settings.motorDifficulty));
   }
   if(room.settings.mode==='motor'&&room.players.length>1)Object.assign(room.answers[p.id],{controls:a.keys,shots:run.shots})
   if(room.players.every(x=>room.answers[x.id]))reveal(room,now)
   return
 }
 if(a.type==='golf')return golfShot(room,p.id,a,now,award,reveal);
 if(a.type==='impostor')return spyAction(room,p,a,now,(...v)=>finishSpy(room,...v));
 if(a.type==='emote'){if(!['lobby','reveal','results'].includes(room.phase))throw new Error('Baila al terminar la ronda o en la sala.');if(!EMOTES.includes(a.kind))throw new Error('Emote inválido.');if(p.emote&&now-p.emote.at<3000)throw new Error('Espera un momento antes de otro emote.');p.emote={kind:a.kind,at:now};return;}
 throw new Error('Acción desconocida.');
}

function finishBingo(room,now){room.phase='results';room.deadline=0;room.history=[{id:room.rounds[0].id,prompt:'Bingo del club',kind:'bingo',answer:'Ganador: '+room.players.find(p=>p.id===room.bingo.winner)?.name,explanation:'300 puntos para la primera línea; 1000 para el primer cartón completo. Los números marcados se verifican contra las bolitas sorteadas.',answers:Object.fromEntries(room.players.map(p=>[p.id,{playerId:p.id,points:p.score,correct:p.id===room.bingo.winner}]))}];}
function scoreBach(room,now){if(room.phase!=='bach-review')return;const rows=calculateBach(room);room.bach.scoreRows=rows;for(const row of rows){const p=room.players.find(p=>p.id===row.id);award(room,p,{value:row.cells.map(c=>c.value).join(' · '),correct:row.total>0,points:row.total,basePoints:row.cells.reduce((n,c)=>n+c.base,0),speedBonus:0,streakBonus:row.cells.reduce((n,c)=>n+c.bonus,0),elapsed:now-room.startedAt});}room.phase='bach-score';room.deadline=0;room.history.push({id:room.rounds[room.index].id,prompt:'Bachillerato · letra '+room.bach.letter,kind:'bachillerato',answer:'100 por respuesta válida; 50 repetida; bono único de 10 si alguien no respondió.',explanation:'Puntaje de esta ronda: revisado por el grupo. Las casillas vacías, «No sé», con otra inicial o rechazadas por mayoría suman 0.',answers:structuredClone(room.answers)});}

export function playerLeft(room,now=Date.now()){if(room.phase==='rush')return leaveRush(room,now);if(room.settings.mode==='galeria')return galleryLeft(room,now)
 if(room.phase==='blind')return tickBlind(room,now);if(room.settings.mode==='football')return footballLeft(room,now);if(room.settings.mode==='race'&&room.raceTourney&&room.phase==='playing'){settleRace(room,now);return;}if(room.settings.mode==='bowling')return tickBowling(room,now);if(room.settings.mode==='pool')return leavePool(room);if(room.settings.mode==='domino')return leaveDomino(room,now);if(room.settings.mode==='duel-online')return leaveOnlineDuel(room);if(room.phase==='ludo')return leftLudo(room,now);if(!room.phase.startsWith('spy-'))return;finishSpy(room,'cancelled',now,'Una persona salió. Esta ronda se anula sin sumar puntos; los puntos anteriores se conservan.');if(room.players.length<3)room.phase='results';}
