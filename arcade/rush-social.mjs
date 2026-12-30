// GameQuiz exprés: two deterministic rounds of visual attention and group voting.
// All accepting/scoring decisions are server-side; snapshots contain no answer
// index, private seed, individual ballots, or future questions.
import {sanitizeLook} from './characters.mjs'
import {oddBoard,oddAccuracy} from './odd-puzzles.mjs'
import {votePack,voteRoundCount,voteDuration,selectVotePrompts} from './vote-prompts.mjs'

export const ODD_MS=30000,VOTE_MS=60000;
const VOTE_ROUNDS=4;
const pairs=[
 ['🍋','🍊'],['🐱','🐹'],['🐸','🐢'],['🥝','🥑'],['🦊','🦝'],['🦁','🐯'],
 ['🐶','🐺'],['🧁','🍰'],['🍉','🍓'],['🥐','🥨'],['🌞','🌝'],['🦋','🐝'],
 ['😺','😸'],['🐵','🙊'],['🐳','🐋'],['🐙','🦑'],['🦉','🐧'],['🏀','⚾'],
 ['🍏','🍐'],['🍒','🍓'],['🍇','🫐'],['🧸','🐻'],['🐣','🐤'],['🍄','🌰'],
 ['🙂','🙃'],['😀','😃'],['😁','😄'],['😎','🤓'],['😉','😏'],['🥳','🤩'],
 ['🐱','😸'],['🦋','🪻'],['🥺','🥹'],['😜','😝'],['😆','😄'],['🤭','🫢'],
 ['🦜','🦚'],['🍿','🧁'],['🐥','🐤'],['😇','😊'],['🤫','🤭'],['😴','😪']
];
const prompts=[
 '¿Quién es más probable que se aprenda todos los pasos de un baile?',
 '¿Quién podría encontrar un atajo en una isla desierta?',
 '¿Quién sería el mejor guía de un viaje sorpresa?',
 '¿Quién organizaría una fiesta temática espectacular?',
 '¿Quién contaría la mejor historia alrededor de una fogata?',
 '¿Quién ganaría un concurso de disfraces improvisados?',
 '¿Quién inventaría una nueva receta deliciosa?',
 '¿Quién traería snacks para todo el grupo?',
 '¿Quién entrenaría a una mascota para hacer trucos?',
 '¿Quién adivinaría una película con solo una pista?',
 '¿Quién armaría una torre de cartas más alta?',
 '¿Quién ganaría una carrera de carritos de supermercado imaginaria?',
 '¿Quién haría la mejor imitación de un robot?',
 '¿Quién solucionaría primero un acertijo de escape?',
 '¿Quién recordaría todos los cumpleaños del grupo?',
 '¿Quién haría una playlist perfecta para un paseo?',
 '¿Quién sería el capitán de una nave espacial ficticia?',
 '¿Quién convertiría un día de lluvia en una aventura?',
 '¿Quién haría la mejor voz de personaje animado?',
 '¿Quién encontraría cuatro tréboles de cuatro hojas?',
 '¿Quién lograría construir un castillo de arena épico?',
 '¿Quién sería el campeón de una guerra de almohadas?',
 '¿Quién haría la mejor fotografía de una mascota?',
 '¿Quién propondría el minijuego más inesperado?',
 '¿Quién diseñaría el mejor avatar para el equipo?',
 '¿Quién sería el mejor compañero en un juego de pistas?',
 '¿Quién recordaría la letra de un anuncio antiguo?',
 '¿Quién haría reír al grupo con un chiste inocente?',
 '¿Quién armaría el picnic más original?',
 '¿Quién bautizaría a un barco con el nombre más divertido?',
 '¿Quién identificaría más animales por sus sonidos?',
 '¿Quién decoraría la habitación más creativa?'
];
// New rounds interleave illustrated puzzles, geometric details and look-alike
// typography. All variants use exactly one outlier; there is no color-only
// distinction or transformed text that would be visually identical.
const ODD_DECKS=[
 {theme:'animales',label:'Fauna',tiles:[['🐻','🐼'],['🐶','🐺'],['🐸','🐢'],['🐱','🐹'],['🦉','🐧'],['🐙','🦑'],['🦁','🐯'],['🐵','🙊'],['🐣','🐤'],['🦊','🦝'],['🦋','🐝'],['🐥','🐤']]},
 {theme:'comida',label:'Delicias',tiles:[['🍏','🍐'],['🍋','🍊'],['🍉','🍓'],['🍒','🍓'],['🍇','🫐'],['🥐','🥨'],['🍿','🧁'],['🧁','🍰'],['🥝','🥑'],['🍔','🥪'],['🍪','🍩'],['🍕','🌮']]},
 {theme:'letras',label:'Letras',tiles:[['M','N'],['E','F'],['P','R'],['C','G'],['L','I'],['S','Z'],['V','Y'],['D','B'],['K','X'],['Q','O'],['U','V'],['H','A']]},
 {theme:'numeros',label:'Números',tiles:[['6','9'],['3','8'],['14','41'],['55','56'],['21','12'],['72','27'],['28','82'],['18','13'],['36','39'],['46','49'],['51','57'],['92','29']]},
 {theme:'formas',label:'Formas',tiles:[['△','▲'],['◀','▶'],['◇','◈'],['○','◎'],['▵','▽'],['■','▣'],['◐','◑'],['✚','✖'],['↑','↓'],['↗','↘'],['◆','◇'],['⊕','⊗']]},
 {theme:'caras',label:'Caritas',tiles:[['🙂','🙃'],['😀','😃'],['😁','😄'],['😎','🤓'],['😉','😏'],['🥳','🤩'],['😺','😸'],['😆','😄'],['😜','😝'],['😇','😊'],['🤫','🤭'],['😴','😪']]}
];
// Each match draws one prompt from each theme. Keep the prompts light-hearted
// and about hypothetical strengths (not embarrassing/private facts).
const VOTE_THEMES=[
 {theme:'aventura',label:'Aventuras',icon:'🧭',prompts:[prompts[1],prompts[2],prompts[16],prompts[17],prompts[19],prompts[20],prompts[24],prompts[25], '¿Quién encontraría la ruta perfecta para conocer un lugar nuevo?','¿Quién se animaría primero a una tirolesa?','¿Quién sería el sherpa ideal de una caminata?','¿Quién descubriría el tesoro antes que nadie?']},
 {theme:'humor',label:'Momentos divertidos',icon:'😂',prompts:[prompts[0],prompts[5],prompts[11],prompts[12],prompts[18],prompts[21],prompts[27],prompts[29],'¿Quién sería el narrador más gracioso de un partido?','¿Quién inventaría el eslogan más pegajoso?','¿Quién improvisaría un baile al escuchar una alarma?','¿Quién haría el mejor doblaje de una mascota?']},
 {theme:'creatividad',label:'Talentos',icon:'🎨',prompts:[prompts[3],prompts[4],prompts[6],prompts[8],prompts[14],prompts[15],prompts[22],prompts[31],'¿Quién crearía una historieta increíble en cinco minutos?','¿Quién diseñaría unas zapatillas de otro planeta?','¿Quién haría una maqueta genial con cajas de cartón?','¿Quién inventaría un nombre buenísimo para un equipo?']},
 {theme:'equipo',label:'La pandilla',icon:'🤝',prompts:[prompts[7],prompts[9],prompts[10],prompts[13],prompts[23],prompts[26],prompts[28],prompts[30],'¿Quién sería el comentarista oficial del equipo?','¿Quién encontraría la palabra perfecta en Bachillerato?','¿Quién enseñaría un truco nuevo a todo el grupo?','¿Quién animaría a sus amigos hasta la línea de meta?']}
];
const hash=x=>{let h=2166136261;for(const c of String(x))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
function player(p){return {id:p.id,name:String(p.name||'Jugador').slice(0,24),look:sanitizeLook(p.look),score:0,correct:0,wrong:0,streak:0,bestStreak:0,boardNo:0,readyAt:0,last:null,bot:!!p.bot}}
function bounds(mode,startAt,endAt){startAt=+startAt;endAt=+endAt;if(!Number.isFinite(startAt))throw Error('Inicio de partida inválido.');if(!Number.isFinite(endAt)||endAt<=startAt)endAt=startAt+(mode==='odd'?ODD_MS:VOTE_MS);return {startAt,endAt}}
export function createSocial(mode,players,seed,startAt,endAt,solo=false,version=2){
 if(!['odd','vote'].includes(mode))throw Error('Juego exprés inválido.');
 if(!Array.isArray(players)||players.length<1||players.length>30)throw Error('Se necesitan de 1 a 30 jugadores.');
 const modernVote=mode==='vote'&&version?.version===3;
 const rules=modernVote?3:mode==='odd'&&[1,3].includes(version)?version:2;
 const g={mode,...bounds(mode,startAt,endAt),seed:hash(seed),seq:0,started:false,finished:false,winners:[],players:players.map(player),solo:!!solo,socialVersion:rules};
 if(mode==='odd'&&g.socialVersion===3)for(const p of g.players)Object.assign(p,{attempt:0,misses:[],themes:[],bonusCorrect:0,cleanBoards:0,fastestMs:null,boardAt:g.startAt});
 if(mode==='vote'){
  if(solo||players.length<2||players.some(p=>p.bot))throw Error('Invita a tus amigos para jugar.')
  if(modernVote&&(players.length>12||new Set(players.map(p=>p.id)).size!==players.length))throw Error('Se necesitan de 2 a 12 amigos distintos.');
  const random=rng(g.seed),roundCount=modernVote?voteRoundCount(version.rounds):VOTE_ROUNDS;
  if(modernVote){g.votePack=votePack(version.pack);g.endAt=g.startAt+voteDuration(roundCount);g.voteRounds=roundCount;}
  const selected=modernVote?selectVotePrompts(g.votePack,roundCount,random,version.recent):shuffle(VOTE_THEMES,random).map(t=>({theme:t.theme,label:t.label,icon:t.icon,prompt:t.prompts[Math.floor(random()*t.prompts.length)]})),duration=g.endAt-g.startAt;
  g.rounds=Array.from({length:roundCount},(_,i)=>{
   const at=g.startAt+Math.floor(duration*i/roundCount),end=g.startAt+Math.floor(duration*(i+1)/roundCount);
   return {round:i,...selected[i],at,voteEnds:at+Math.floor((end-at)*(modernVote?.74:.70)),end,ballots:[],revealed:false};
  });
  g.cursor=-1;g.stage='countdown';
 }
 return g;
}
function boardFor(g,p){
 if(g.socialVersion===3)return oddBoard(g.seed,p.boardNo);
 const n=p.boardNo,difficulty=Math.min(3,Math.floor(n/3)),size=3+difficulty;
 const random=rng(hash(g.seed+':odd:'+n)),range=difficulty>=2?[24,pairs.length]:difficulty===1?[8,32]:[0,24];
 let pair,theme='emoji',label='Figuras',bonus=false;
 if(g.socialVersion===2){
  // Each block of six puzzles visits every theme without repeats. Each theme
  // also visits all of its pairs before recycling, across difficulty levels.
  const order=shuffle(ODD_DECKS,rng(hash(g.seed+':deck:'+Math.floor(n/ODD_DECKS.length))));
  const deck=order[n%ODD_DECKS.length],cycle=Math.floor(n/ODD_DECKS.length);
  pair=shuffle(deck.tiles,rng(hash(g.seed+':theme:'+deck.theme+':'+Math.floor(cycle/deck.tiles.length))))[cycle%deck.tiles.length];
  theme=deck.theme;label=deck.label;bonus=(n+1)%5===0;
 }else pair=pairs[range[0]+Math.floor(random()*(range[1]-range[0]))];
 const reverse=random()>.5,normal=pair[reverse?1:0],odd=pair[reverse?0:1],answer=Math.floor(random()*size*size);
 return {board:n,size,theme,label,bonus,tiles:Array.from({length:size*size},(_,i)=>i===answer?odd:normal),answer};
}
function voteSeats(g){return g.players.filter(p=>!p.left&&!p.bot);}
function validBallots(g,r){const ids=new Set(voteSeats(g).map(p=>p.id));return r.ballots.filter(b=>ids.has(b.by)&&ids.has(b.targetId));}
function freezeVote(g,r,at){
 if(r.revealed)return;
 const valid=validBallots(g,r),result=tallies(g,r);
 r.revealed=true;r.revealAt=at;r.result={counts:result.counts.map(x=>({...x})),leaders:[...result.leaders],submitted:valid.length,eligible:voteSeats(g).length};
 // Kept only in authoritative state. Never serialize validVoters to clients.
 r.validVoters=valid.map(b=>b.by);g.seq++;
}
function finish(g){
 if(g.finished)return;
 g.finished=true;g.seq++;
 if(g.mode==='odd'){
  const max=Math.max(0,...g.players.filter(p=>!p.left).map(p=>p.score));g.winners=max>0?g.players.filter(p=>!p.left&&p.score===max).map(p=>p.id):[];
 }else{
  // During voting and reveal only the aggregate participation count is
  // public; defer individual credit until the game is over. This prevents
  // polling either the player's score or the shared ranking to infer who
  // cast the latest ballot. No ballot choices are ever published individually.
  if(g.socialVersion===2||g.socialVersion===3)for(const p of g.players){p.correct=g.rounds.reduce((n,r)=>n+Number(g.socialVersion===3?!!r.validVoters?.includes(p.id):r.ballots.some(b=>b.by===p.id)),0);p.score=p.correct*10;}
  g.stage='finished';g.winners=[]
 }
}
export function tickSocial(g,now){
 if(g.finished||!Number.isFinite(now)||now<g.startAt)return g;
 if(!g.started){g.started=true;g.seq++;}
 if(g.mode==='vote'){
  let cursor=0,stage='vote';
  const capped=Math.min(now,g.endAt);
  for(const r of g.rounds){
   if(capped<r.at)break;
   cursor=r.round;
   if(g.socialVersion===3){
    if(!r.revealed){
     const active=voteSeats(g),valid=validBallots(g,r),all=active.length>=2&&valid.length===active.length;
     const earlyAt=all?Math.max(r.at+4000,...valid.map(b=>b.at||r.at)):Infinity,revealAt=Math.min(r.voteEnds,earlyAt);
     if(capped>=revealAt)freezeVote(g,r,revealAt);
    }
    if(r.revealed)stage='reveal';else{stage='vote';break;}
   }else if(capped>=r.voteEnds){if(!r.revealed){r.revealed=true;g.seq++;}stage='reveal'}else{stage='vote';break}
  }
  if(cursor!==g.cursor||stage!==g.stage){g.cursor=cursor;g.stage=stage;g.seq++;}
 }
 if(now>=g.endAt)finish(g);
 return g;
}
export function actionSocial(g,id,input,now){
 if(!Number.isFinite(now)||now<g.startAt||now>=g.endAt||g.finished)throw Error('La partida no está activa.');
 tickSocial(g,now);
 const p=g.players.find(p=>p.id===id&&!p.bot&&!p.left);
 if(!p||!input||typeof input!=='object')throw Error('Jugador o acción inválida.');
 if(g.mode==='odd'){
  if(input.kind!=='pick'||input.board!==p.boardNo||!Number.isInteger(input.index))throw Error('Este reto ya cambió.');
  const modern=g.socialVersion===3;
  if(modern&&input.attempt===undefined)throw Error('Actualiza GameQuiz y vuelve a entrar para jugar esta versión.');
  if(modern&&input.attempt!==p.attempt)throw Error('Esta ficha ya fue procesada.');
  if(now<p.readyAt)throw Error('Espera un instante.');
  const b=boardFor(g,p);
  if(input.index<0||input.index>=b.tiles.length)throw Error('Esa ficha no existe.');
  if(modern&&p.misses.includes(input.index))throw Error('Ya descartaste esa ficha.');
  if(modern)p.attempt++;
  if(input.index===b.answer){
   p.streak++;p.bestStreak=Math.max(p.bestStreak,p.streak);p.correct++;
   const points=(100+Math.min(250,(p.streak-1)*25)+Math.min(90,(b.size-3)*30))*(b.bonus?2:1);
   p.score+=points;p.boardNo++;p.readyAt=now+(modern?240:180);
   if(modern){const duration=Math.max(0,now-p.boardAt);if(!p.misses.length){p.cleanBoards++;p.fastestMs=p.fastestMs==null?duration:Math.min(p.fastestMs,duration);}if(!p.themes.includes(b.theme))p.themes.push(b.theme);if(b.bonus)p.bonusCorrect++;p.misses=[];p.boardAt=p.readyAt;}
   p.last={kind:'correct',board:b.board,index:input.index,points,bonus:b.bonus,at:now};
  }else{
   const penalty=Math.min(40,p.score);p.wrong++;p.streak=0;p.score=Math.max(0,p.score-40);p.readyAt=now+650;
   if(modern)p.misses.push(input.index);
   p.last={kind:'wrong',board:b.board,index:input.index,points:modern?(penalty?-penalty:0):-40,at:now};
  }
 }else{
  const r=g.rounds[g.cursor];
  if(input.kind!=='vote'||!r||input.round!==r.round||g.stage!=='vote'||now<r.at||now>=r.voteEnds)throw Error('Esta votación ya cerró.');
  if(!g.players.some(q=>q.id===input.targetId&&!q.left))throw Error('Elige un participante válido.');
  const modern=g.socialVersion===3,previous=r.ballots.find(b=>b.by===id);
  // A vanished nominee invalidates the open ballot; the voter may replace
  // it once with a current participant. Revealed tallies are immutable.
  if(previous&&(!modern||g.players.some(q=>q.id===previous.targetId&&!q.left)))throw Error('Solo puedes votar una vez por pregunta.');
  if(previous)r.ballots=r.ballots.filter(b=>b.by!==id);
  r.ballots.push({by:id,targetId:input.targetId,...(modern?{at:now}:{})});
  if(![2,3].includes(g.socialVersion)){p.correct++;p.score+=10;}p.last={kind:'vote',round:r.round,at:now};
  if(modern)tickSocial(g,now);
 }
 g.seq++;return g;
}
export function finishVoteEarly(g,now){
 if(g?.mode!=='vote'||g.socialVersion!==3||g.finished)return false;
 g.forfeit=true;g.endedAt=Math.max(g.startAt,Math.min(g.endAt,now));finish(g);return true;
}
function publicPlayers(g,id){
 const privateVote=g.mode==='vote'&&g.socialVersion===3;
 return g.players.map(p=>({id:p.id,name:p.name,look:p.look,bot:p.bot,left:!!p.left,score:privateVote&&p.id!==id?0:p.score,correct:privateVote&&p.id!==id?0:p.correct,streak:p.streak,bestStreak:p.bestStreak,wrong:p.wrong}));
}
function tallies(g,r){
 const active=g.players.filter(p=>!p.left),ids=new Set(active.map(p=>p.id));const counts=active.map(p=>({id:p.id,count:r.ballots.filter(b=>ids.has(b.by)&&b.targetId===p.id).length})).sort((a,b)=>b.count-a.count);
 const max=counts[0]?.count||0;
 return {counts,leaders:max?counts.filter(c=>c.count===max).map(c=>c.id):[]};
}
export function publicSocial(g,id,now){
 if(!g)return null;
 const p=g.players.find(x=>x.id===id),pub={mode:g.mode,startAt:g.startAt,endAt:g.endAt,seq:g.seq,finished:g.finished,players:publicPlayers(g,id),winners:[...g.winners],solo:g.solo};
 if(g.mode==='odd'){
  const b=p&&!p.left&&!g.finished&&now>=g.startAt&&now<g.endAt?boardFor(g,p):null;
  const modern=g.socialVersion===3;
  return {...pub,oddRules:modern?3:g.socialVersion===2?2:1,board:b?{board:b.board,size:b.size,theme:b.theme,label:b.label,bonus:b.bonus,tiles:b.tiles,...(modern?{level:b.level}:{})}:null,my:{readyAt:p?.readyAt||0,last:p?.last?{...p.last}:null,...(modern&&p?{attempt:p.attempt,misses:[...p.misses],stats:{accuracy:oddAccuracy(p.correct,p.wrong),themes:[...p.themes],bonusCorrect:p.bonusCorrect,cleanBoards:p.cleanBoards,fastestMs:p.fastestMs}}:{})},};
 }
 const modernVote=g.socialVersion===3;
 const rules=modernVote?{voteRules:3,votePack:g.votePack,voteRounds:g.voteRounds,forfeit:!!g.forfeit,endedAt:g.endedAt??null}:{};
 const r=g.rounds[g.cursor];
 if(!r)return {...pub,...rules,vote:null,...(g.finished?{recap:[],...(modernVote?{my:{voted:0,total:0}}:{})}:{})};
 const mine=r.ballots.find(b=>b.by===id);
 // No per-person ballots, names of voters, or partial target counts ever
 // cross the wire before reveal. The local player's choice is echoed privately.
 const reveal=r.revealed;
 if(modernVote){
  const ownValid=mine&&(reveal?r.validVoters?.includes(id):g.players.some(q=>q.id===mine.targetId&&!q.left)),result=reveal?r.result:null;
  const recap=g.finished?g.rounds.filter(x=>x.revealed).map(x=>({round:x.round,prompt:x.prompt,theme:x.theme,label:x.label,icon:x.icon,counts:x.result.counts.map(c=>({...c})),leaders:[...x.result.leaders],submitted:x.result.submitted,eligible:x.result.eligible})):[];
  return {...pub,...rules,vote:{round:r.round,total:g.rounds.length,prompt:r.prompt,theme:r.theme,label:r.label,icon:r.icon,at:r.at,voteEnds:r.revealAt??r.voteEnds,end:r.end,stage:g.finished?'finished':reveal?'reveal':'vote',submitted:result?.submitted??validBallots(g,r).length,eligible:result?.eligible??voteSeats(g).length,myTarget:ownValid?mine.targetId:null,invalidated:!!mine&&!ownValid,...(result?{counts:result.counts.map(c=>({...c})),leaders:[...result.leaders]}:{})},
   ...(g.finished?{recap,my:{voted:p?.correct||0,total:recap.length}}:{})};
 }
 return {...pub,vote:{round:r.round,total:g.rounds.length,prompt:r.prompt,theme:r.theme||'equipo',label:r.label||'La pandilla',icon:r.icon||'💭',at:r.at,voteEnds:r.voteEnds,end:r.end,stage:g.finished?'finished':reveal?'reveal':'vote',submitted:r.ballots.filter(b=>g.players.some(p=>p.id===b.by&&!p.left)&&g.players.some(p=>p.id===b.targetId&&!p.left)).length,myTarget:mine?.targetId??null,...(reveal?tallies(g,r):{})},
   ...(g.finished?{recap:g.rounds.filter(x=>x.revealed).map(x=>({round:x.round,prompt:x.prompt,theme:x.theme||'equipo',label:x.label||'La pandilla',icon:x.icon||'💭',...tallies(g,x)}))}:{})};
}
