import {BLIND_RULES,blindDifficulty,blindPromptsV2,blindMetrics,blindNormalize} from './blind-content.mjs'
// Server-authoritative Teclado Ciego. The five prompts are identical for every player;
// only the current one is transmitted. Correct attempts advance immediately in race mode.
export const BLIND_ROUND_MS=60000;
export const BLIND_RACE_MS=180000;
export const BLIND_ROWS=['qwertyuiop','asdfghjklñ','zxcvbnm'];
const WORDS=[
 ['huerto','cereza','bosque','pelota','nube','jirafa','conejo','planeta','volcan','playa','camino','montaña','castillo','guitarra','ventana','jardin','arena','piedra','barco','estrella','avion','tortuga','pinguino','cohete','cometa','linterna','zapato','camisa','canguro','abeja','manzana','sandia','cuchara','tenedor','cuaderno','amigo','llave','mesa','reloj','parque','chile','cafe','helado','mariposa','pueblo','bufanda','naranja','tigre','leon','zorro','delfin','fresa','puente','tren','laguna','luna','aurora','domingo','invierno','verano','tostada'],
 ['buen dia','cielo azul','mar tranquilo','lago verde','pan tostado','luna llena','casa blanca','un gran salto','sol de verano','dulce de leche','copa de agua','paseo al parque','mi mejor amigo','vamos a jugar','noche de estrellas','queso fundido','el gato duerme','perro feliz','vuelo de cometa','bajo la lluvia','una gran idea','la puerta roja','luz del sol','una taza de cafe','frutas del huerto','un viaje corto','cinco minutos','el camino largo','una flor amarilla','ola del mar','pez de colores','la montaña alta','mi equipo gana','la pelota rueda','estamos listos','la plaza llena','un paseo corto','el tren veloz','un dulce abrazo','la tarde fria']
];
export function blindPrompts(rng,seed){
 const choose=(pool,n)=>{const copy=[...pool];for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy.slice(0,n)};
 const prompts=[...choose(WORDS[0],3),...choose(WORDS[1],2)];
 return prompts.map((prompt,i)=>({id:seed+'-blind-'+i,kind:'blind',prompt}));
}
const legacyNorm=s=>String(s).normalize('NFC').toLowerCase().replace(/[áéíóúü]/g,c=>({á:'a',é:'e',í:'i',ó:'o',ú:'u',ü:'u'})[c]).trim().replace(/ +/g,' ');
export function blindPoints(ms){return 500+Math.max(0,500-Math.floor(Math.max(0,ms)/60));}
const active=(room,id)=>room.players.find(p=>p.id===id);
export function startBlind(room,now,rng){
 const variant=room.settings.blindVariant==='race'?'race':'rounds';
 const rules=room.settings.blindVersion===1?1:BLIND_RULES,difficulty=blindDifficulty(room.settings.blindDifficulty||room.settings.difficulty);room.settings.blindVariant=variant;room.settings.blindVersion=rules;room.settings.blindDifficulty=difficulty;room.rounds=rules===1?blindPrompts(rng,room.seed):blindPromptsV2(rng,room.seed,difficulty);
 // Online v2: IDs must not reveal the PRNG seed (the public client has the bank).
 if(rules===BLIND_RULES&&room.code!=='SOLO'){const nonce=Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('');room.rounds=room.rounds.map((q,i)=>({...q,id:'br2-'+nonce+'-'+i}));}
 room.startedAt=now+3000;room.deadline=room.startedAt+(variant==='race'?BLIND_RACE_MS:BLIND_ROUND_MS);
 room.phase='blind';room.index=0;room.answers={};room.history=[];room.pause=null;room.pauseUsed=[];
 room.blind={rules,difficulty,variant,seq:1,openedRound:-1,round:0,startAt:room.startedAt,roundAt:room.startedAt,finish:[],roster:room.players.map(p=>p.id),lanes:Object.fromEntries(room.players.map(p=>[p.id,{step:0,wordAt:room.startedAt,correct:0,mistakes:0,lastTry:null,rows:[],done:false,finishedAt:null,skipped:0}]))};
 for(const p of room.players){p.score=0;p.correct=0;p.streak=0;p.bestStreak=0;}
}
function result(room,now){
 const b=room.blind,lanes=b.lanes;
 if(b.variant==='race'){
  const unfinished=room.players.filter(p=>!lanes[p.id].done).sort((a,c)=>c.correct-a.correct||c.score-a.score||a.joinedAt-c.joinedAt);
  for(const p of unfinished){const l=lanes[p.id];l.done=true;l.timedOut=true;if(b.rules===BLIND_RULES){for(let i=l.step;i<room.rounds.length;i++)l.rows.push({step:i,prompt:room.rounds[i].prompt,points:0,elapsed:i===l.step?Math.max(0,Math.min(now,room.deadline)-l.wordAt):0,correct:false});l.skipped=5-l.correct}}
 }
 room.phase='results';room.deadline=0;room.index=4;b.endedAt=now;b.seq++;
}
function nextRound(room,now){
 const b=room.blind;
 for(const p of room.players){const lane=b.lanes[p.id];if(lane.step===b.round){lane.rows.push({step:b.round,prompt:room.rounds[b.round].prompt,points:0,elapsed:BLIND_ROUND_MS,correct:false});lane.skipped++;p.streak=0;lane.step++;}}
 if(b.round>=4){for(const p of room.players)b.lanes[p.id].done=true;result(room,now);return;}
 b.round++;room.index=b.round;b.roundAt=now+900;room.deadline=b.roundAt+BLIND_ROUND_MS;
 for(const p of room.players){const l=b.lanes[p.id];l.wordAt=b.roundAt;l.lastTry=null;}
 b.seq++;
}
export function tickBlind(room,now){
 const b=room.blind;if(!b||room.phase!=='blind'||room.pause||now<b.startAt)return;
 if(b.rules===BLIND_RULES&&b.openedRound!==(b.variant==='race'?0:b.round)&&now>=(b.variant==='race'?b.startAt:b.roundAt)){b.openedRound=b.variant==='race'?0:b.round;b.seq++;}
 const players=b.rules===BLIND_RULES?room.players:room.players.filter(p=>p.connected);
 if(b.variant==='race'){if(now>=room.deadline||room.players.every(p=>b.lanes[p.id].done))result(room,now);return;}
 if(now>=room.deadline||(players.length&&players.every(p=>b.lanes[p.id].step>b.round)))nextRound(room,now);
}
export function blindAction(room,p,a,now){
 const b=room.blind;if(room.settings.mode!=='blind'||!b||room.phase!=='blind')throw Error('La partida ya terminó.');
 if(room.pause)throw Error('La ronda está pausada.');tickBlind(room,now);
 if(room.phase!=='blind')throw Error('Se acabó el tiempo.');
 const l=b.lanes[p.id];if(!l)throw Error('No participas en esta partida.');
 const step=b.variant==='race'?l.step:b.round;
 if(!l||l.done||l.step!==step||now<l.wordAt||now>=room.deadline)throw Error('Espera el siguiente desafío.');
 const q=room.rounds[step];
 if(a.roundId!==q.id)throw Error('Esta palabra ya pasó.');
 if(typeof a.value!=='string'||a.value.length>60||! /^[a-zñáéíóúü ]+$/iu.test(a.value.normalize('NFC')))throw Error('Escribe la palabra o frase con el teclado.');
 if(l.lastTry!==null&&now-l.lastTry<300)throw Error('Espera un instante.');
 l.lastTry=now;b.seq++;
 if((b.rules===BLIND_RULES?blindNormalize(a.value):legacyNorm(a.value))!==(b.rules===BLIND_RULES?blindNormalize(q.prompt):legacyNorm(q.prompt))){l.mistakes++;l.feedback={kind:'wrong',step,at:now};return;}
 const elapsed=Math.max(0,now-l.wordAt),points=blindPoints(elapsed);
 l.rows.push({step,prompt:q.prompt,points,elapsed,correct:true});l.correct++;l.step++;l.feedback={kind:'correct',step,at:now,points};
 p.correct++;p.score+=points;p.streak++;p.bestStreak=Math.max(p.bestStreak,p.streak);
 if(b.variant==='race'){
   l.wordAt=now;if(b.rules===BLIND_RULES)l.lastTry=null;
   if(l.step===5){l.done=true;l.finishedAt=now;b.finish.push(p.id);}
 }
 tickBlind(room,now);
}
export function blindPublic(room,id,now=Date.now()){
 const b=room.blind;if(!b)return null;
 const l=b.lanes[id];if(!l)return null;
 const step=b.variant==='race'?l.step:b.round;
 const board=room.players.map(p=>{
  const x=b.lanes[p.id];return {id:p.id,name:p.name,score:p.score,correct:x.correct,step:x.step,done:x.done,timedOut:!!x.timedOut,connected:p.connected,finish:b.finish.indexOf(p.id)+1,elapsed:x.finishedAt===null?null:x.finishedAt-b.startAt};
 });
 board.sort((a,c)=>b.variant==='race'?(a.finish&&c.finish?a.finish-c.finish:a.finish?-1:c.finish?1:c.correct-a.correct||c.score-a.score):c.score-a.score||c.correct-a.correct);
 let prev=null,nonFinish=0;
 for(const [i,row] of board.entries()){
   row.rank=b.variant==='race'?(row.finish?(b.rules===BLIND_RULES&&prev?.finish&&row.elapsed===prev.elapsed?prev.rank:row.finish):b.finish.length+(++nonFinish)):b.variant==='rounds'&&prev&&row.score===prev.score&&row.correct===prev.correct?prev.rank:i+1;
   prev=row;
 }
 const question=room.phase==='blind'&&!l.done&&l.step===step&&(b.rules!==BLIND_RULES||(room.pause?.at??now)>=l.wordAt)?room.rounds[step]:null;
 const elapsed=b.variant==='race'?(l.finishedAt!==null?Math.max(0,l.finishedAt-b.startAt):room.phase==='results'?Math.max(0,Math.min(BLIND_RACE_MS,b.endedAt-b.startAt)):0):0;const metrics=b.rules===BLIND_RULES?blindMetrics(l,b.variant,elapsed):null;
 return {rules:b.rules??1,difficulty:b.difficulty||'normal',variant:b.variant,seq:b.seq,startAt:b.startAt,wordAt:l.wordAt,round:b.round,step:l.step,roundAt:b.roundAt,deadline:room.deadline,question:question?{id:question.id,prompt:question.prompt}:null,rows:l.rows.map(r=>({...r})),feedback:l.feedback??null,mistakes:l.mistakes,done:l.done,board,wait:b.variant==='rounds'&&l.step>b.round,finishedAt:l.finishedAt,timedOut:!!l.timedOut,...(metrics?{metrics}:{})};
}
