// GameQuiz exprés: two deterministic rounds of visual attention and group voting.
// All accepting/scoring decisions are server-side; snapshots contain no answer
// index, private seed, individual ballots, or future questions.
import {sanitizeLook} from './characters.mjs'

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
const hash=x=>{let h=2166136261;for(const c of String(x))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
function player(p){return {id:p.id,name:String(p.name||'Jugador').slice(0,24),look:sanitizeLook(p.look),score:0,correct:0,wrong:0,streak:0,bestStreak:0,boardNo:0,readyAt:0,last:null,bot:!!p.bot}}
function bounds(mode,startAt,endAt){startAt=+startAt;endAt=+endAt;if(!Number.isFinite(startAt))throw Error('Inicio de partida inválido.');if(!Number.isFinite(endAt)||endAt<=startAt)endAt=startAt+(mode==='odd'?ODD_MS:VOTE_MS);return {startAt,endAt}}
export function createSocial(mode,players,seed,startAt,endAt,solo=false){
 if(!['odd','vote'].includes(mode))throw Error('Juego exprés inválido.');
 if(!Array.isArray(players)||players.length<1||players.length>30)throw Error('Se necesitan de 1 a 30 jugadores.');
 const g={mode,...bounds(mode,startAt,endAt),seed:hash(seed),seq:0,started:false,finished:false,winners:[],players:players.map(player),solo:!!solo};
 if(mode==='vote'){
  if(solo&&g.players.length===1){
   const bots=['Nube (bot)','Chispa (bot)','Pixel (bot)'];bots.forEach((name,i)=>{let id='rush-vote-bot-'+i;while(g.players.some(p=>p.id===id))id+='b';g.players.push(player({id,name,bot:true,look:{character:'c'+(i*5+3)}}))});
  }
  const selected=shuffle(prompts,rng(g.seed)),duration=g.endAt-g.startAt;
  g.rounds=Array.from({length:VOTE_ROUNDS},(_,i)=>{
   const at=g.startAt+Math.floor(duration*i/VOTE_ROUNDS),end=g.startAt+Math.floor(duration*(i+1)/VOTE_ROUNDS);
   return {round:i,prompt:selected[i],at,voteEnds:at+Math.floor((end-at)*.70),end,ballots:[],revealed:false};
  });
  g.cursor=-1;g.stage='countdown';
 }
 return g;
}
function boardFor(g,p){
 const n=p.boardNo,difficulty=Math.min(3,Math.floor(n/3)),size=3+difficulty;
 const random=rng(hash(g.seed+':odd:'+n)),range=difficulty>=2?[24,pairs.length]:difficulty===1?[8,32]:[0,24];
 const pair=pairs[range[0]+Math.floor(random()*(range[1]-range[0]))],reverse=random()>.5;
 const normal=pair[reverse?1:0],odd=pair[reverse?0:1],answer=Math.floor(random()*size*size);
 return {board:n,size,tiles:Array.from({length:size*size},(_,i)=>i===answer?odd:normal),answer};
}
function finish(g){
 if(g.finished)return;
 g.finished=true;g.seq++;
 if(g.mode==='odd'){
  const max=Math.max(0,...g.players.filter(p=>!p.left).map(p=>p.score));g.winners=max>0?g.players.filter(p=>!p.left&&p.score===max).map(p=>p.id):[];
 }else{g.stage='finished';g.winners=[]}
}
function botVotes(g,r,until){
 for(const [i,p] of g.players.filter(p=>p.bot).entries()){
  if(r.ballots.some(b=>b.by===p.id))continue;
  const random=rng(hash(g.seed+':bot:'+r.round+':'+p.id)),window=r.voteEnds-r.at;
  const voteAt=r.at+Math.floor(window*(.20+random()*.62));
  if(until<voteAt||voteAt>=r.voteEnds)continue;
  const targets=g.players.filter(p=>!p.left);if(!targets.length)continue;const target=targets[Math.floor(random()*targets.length)];
  r.ballots.push({by:p.id,targetId:target.id});p.correct++;p.score+=10;g.seq++;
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
   cursor=r.round;botVotes(g,r,Math.min(capped,r.voteEnds));
   if(capped>=r.voteEnds){if(!r.revealed){r.revealed=true;g.seq++;}stage='reveal'}else{stage='vote';break}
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
  if(now<p.readyAt)throw Error('Espera un instante.');
  const b=boardFor(g,p);
  if(input.index<0||input.index>=b.tiles.length)throw Error('Esa ficha no existe.');
  if(input.index===b.answer){
   p.streak++;p.bestStreak=Math.max(p.bestStreak,p.streak);p.correct++;
   const points=100+Math.min(250,(p.streak-1)*25)+Math.min(90,(b.size-3)*30);
   p.score+=points;p.boardNo++;p.readyAt=now+180;
   p.last={kind:'correct',board:b.board,index:input.index,points,at:now};
  }else{
   p.wrong++;p.streak=0;p.score=Math.max(0,p.score-40);p.readyAt=now+650;
   p.last={kind:'wrong',board:b.board,index:input.index,points:-40,at:now};
  }
 }else{
  const r=g.rounds[g.cursor];
  if(input.kind!=='vote'||!r||input.round!==r.round||g.stage!=='vote'||now<r.at||now>=r.voteEnds)throw Error('Esta votación ya cerró.');
  if(!g.players.some(q=>q.id===input.targetId&&!q.left))throw Error('Elige un participante válido.');
  if(r.ballots.some(b=>b.by===id))throw Error('Solo puedes votar una vez por pregunta.');
  r.ballots.push({by:id,targetId:input.targetId});p.correct++;p.score+=10;p.last={kind:'vote',round:r.round,at:now};
 }
 g.seq++;return g;
}
function publicPlayers(g){
 return g.players.map(p=>({id:p.id,name:p.name,look:p.look,bot:p.bot,left:!!p.left,score:p.score,correct:p.correct,streak:p.streak,bestStreak:p.bestStreak,wrong:p.wrong}));
}
function tallies(g,r){
 const active=g.players.filter(p=>!p.left),ids=new Set(active.map(p=>p.id));const counts=active.map(p=>({id:p.id,count:r.ballots.filter(b=>ids.has(b.by)&&b.targetId===p.id).length})).sort((a,b)=>b.count-a.count);
 const max=counts[0]?.count||0;
 return {counts,leaders:max?counts.filter(c=>c.count===max).map(c=>c.id):[]};
}
export function publicSocial(g,id,now){
 if(!g)return null;
 const p=g.players.find(x=>x.id===id),pub={mode:g.mode,startAt:g.startAt,endAt:g.endAt,seq:g.seq,finished:g.finished,players:publicPlayers(g),winners:[...g.winners],solo:g.solo};
 if(g.mode==='odd'){
  const b=p&&!p.left&&!g.finished&&now>=g.startAt&&now<g.endAt?boardFor(g,p):null;
  return {...pub,board:b?{board:b.board,size:b.size,tiles:b.tiles}:null,my:{readyAt:p?.readyAt||0,last:p?.last??null},};
 }
 const r=g.rounds[g.cursor];
 if(!r)return {...pub,vote:null};
 const mine=r.ballots.find(b=>b.by===id);
 // No per-person ballots, names of voters, or partial target counts ever
 // cross the wire before reveal. The local player's choice is echoed privately.
 const reveal=r.revealed;
 return {...pub,vote:{round:r.round,total:g.rounds.length,prompt:r.prompt,at:r.at,voteEnds:r.voteEnds,end:r.end,stage:g.finished?'finished':reveal?'reveal':'vote',submitted:r.ballots.filter(b=>g.players.some(p=>p.id===b.by&&!p.left)&&g.players.some(p=>p.id===b.targetId&&!p.left)).length,myTarget:mine?.targetId??null,...(reveal?tallies(g,r):{})},
   ...(g.finished?{recap:g.rounds.filter(x=>x.revealed).map(x=>({round:x.round,prompt:x.prompt,...tallies(g,x)}))}:{})};
}
