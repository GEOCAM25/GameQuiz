import {startModernDomino,tickModernDomino,modernDominoAction,modernDominoPublic,leaveModernDomino,modernDominoLegal,modernDominoBotChoice} from './domino-modern.mjs'
// Autoritative classic draw dominoes. Only own hand and public placements leave server.
export const DOMINO_SETS=[6,9,10];
export const DOMINO_TURN_MS=60000;
export const dominoMax=value=>DOMINO_SETS.includes(+value)?+value:6;
export function dominoTiles(max=6){const tiles=[];for(let a=0;a<=dominoMax(max);a++)for(let b=a;b<=dominoMax(max);b++)tiles.push({id:a+'-'+b,a,b});return tiles}
export function dominoDealSize(max){return max>6?10:7}
function randomInt(n){const buf=new Uint32Array(1),limit=2**32-2**32%n;do{globalThis.crypto.getRandomValues(buf)}while(buf[0]>=limit);return buf[0]%n}
function shuffled(tiles,rng){const a=tiles.slice();for(let i=a.length-1;i>0;i--){const j=rng?Math.min(i,Math.max(0,Math.floor(rng()*(i+1)))):randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const pips=hand=>hand.reduce((n,t)=>n+t.a+t.b,0);
const tileStrength=t=>(t.a===t.b?100:0)+t.a+t.b;
const seatName=(g,id)=>g.seats.find(s=>s.id===id)?.name||'Jugador';
export function dominoLegal(g,id){
 if(g?.rules===2)return modernDominoLegal(g,id)
 const hand=g.hands[id]||[];
 if(g.turn!==id||g.finished||!g.seats.some(s=>s.id===id&&!s.left))return [];
 if(!g.chain.length)return hand.filter(t=>!g.opening||t.id===g.opening).map(t=>({id:t.id,sides:['right']}));
 const lo=g.chain[0].a,hi=g.chain.at(-1).b;
 return hand.map(t=>({id:t.id,sides:[...(t.a===lo||t.b===lo?['left']:[]),...(t.a===hi||t.b===hi?['right']:[])]})).filter(t=>t.sides.length);
}
export function startDomino(room,now,rng){
 if(room.settings.dominoRules===2)return startModernDomino(room,now,rng)
 const solo=room.code==='SOLO';
 if(solo&&room.players.length!==1)throw Error('El modo individual usa un jugador y la máquina.');
 if(!solo&&(room.players.length<2||room.players.length>4||room.players.some(p=>!p.connected)))throw Error('Dominó online necesita de 2 a 4 jugadores conectados.');
 const max=dominoMax(room.settings.dominoMax),total=dominoDealSize(max),seats=room.players.map(p=>({id:p.id,name:p.name,bot:false,left:false}));
 if(solo)for(let i=1;i<Math.max(2,Math.min(4,+room.settings.dominoSeats||2));i++)seats.push({id:'domino-bot-'+i,name:['Lima','Chispa','Chicle'][i-1],bot:true,left:false});
 const bag=shuffled(dominoTiles(max),rng),hands={};
 for(const s of seats)hands[s.id]=bag.splice(0,total);
 let opening=null,turn=seats[0].id;for(const s of seats)for(const tile of hands[s.id])if(!opening||tileStrength(tile)>tileStrength(opening)){opening=tile;turn=s.id;}
 room.domino={max,seats,hands,stock:bag,chain:[],opening:opening.id,turn,seq:1,turns:0,passes:0,played:Object.fromEntries(seats.map(s=>[s.id,0])),winner:null,finished:false,reason:'',last:{kind:'start',by:turn},botAt:now+650};
 room.phase='domino';room.pause=null;room.pauseUsed=[];room.rounds=[{id:room.code+'-domino-'+room.seed,kind:'domino',prompt:'Dominó doble '+max}];room.index=0;room.history=[];room.answers={};room.startedAt=now;room.deadline=now+DOMINO_TURN_MS;
 room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0});
}
function finish(room,winner,reason){
 const g=room.domino;if(g.finished)return;
 g.winner=winner;g.finished=true;g.reason=reason;g.seq++;g.turn=null;room.phase='results';room.deadline=0;
 const remaining=g.seats.filter(s=>!s.left);
 const lostPips=remaining.filter(s=>s.id!==winner).reduce((n,s)=>n+pips(g.hands[s.id]),0);
 for(const p of room.players){p.correct=p.id===winner?1:0;p.score=g.played[p.id]*25+(p.id===winner?500+lostPips:0);}
 room.history=[{id:room.rounds[0].id,kind:'domino',prompt:'Dominó doble '+g.max,answer:reason,explanation:reason,answers:{}}];
}
function blocked(room){
 const g=room.domino,active=g.seats.filter(s=>!s.left),min=Math.min(...active.map(s=>pips(g.hands[s.id]))),win=active.filter(s=>pips(g.hands[s.id])===min);
 finish(room,win.length===1?win[0].id:null,win.length===1?'Mesa cerrada: ganó '+win[0].name+' con menos puntos en mano ('+min+').':'Mesa cerrada: empate con '+min+' puntos en mano.');
}
function next(room,now){const g=room.domino,i=g.seats.findIndex(s=>s.id===g.turn);for(let j=1;j<=g.seats.length;j++){const s=g.seats[(i+j)%g.seats.length];if(!s.left){g.turn=s.id;break}}g.botAt=now+750;room.deadline=now+DOMINO_TURN_MS;}
function play(room,id,tileId,side,now){
 const g=room.domino,legal=dominoLegal(g,id).find(t=>t.id===tileId);
 if(!legal?.sides.includes(side))throw Error('Esa ficha no encaja en el extremo elegido.');
 const hand=g.hands[id],at=hand.findIndex(t=>t.id===tileId),t=hand[at];
 let a=t.a,b=t.b;
 if(g.chain.length&&side==='left'){const match=g.chain[0].a;if(b!==match)[a,b]=[b,a]}
 if(g.chain.length&&side==='right'){const match=g.chain.at(-1).b;if(a!==match)[a,b]=[b,a]}
 const placed={id:t.id,a,b,by:id};
 if(side==='left')g.chain.unshift(placed);else g.chain.push(placed);
 hand.splice(at,1);g.played[id]++;g.turns++;g.passes=0;g.seq++;g.last={kind:'play',by:id,tile:[a,b],side};
 if(!hand.length){finish(room,id,'¡'+seatName(g,id)+' se quedó sin fichas!');return;}
 next(room,now);
}
function draw(room,id,now){const g=room.domino;if(dominoLegal(g,id).length)throw Error('Tienes una ficha que puedes jugar.');if(!g.stock.length)throw Error('Ya no quedan fichas para robar.');g.hands[id].push(g.stock.pop());g.last={kind:'draw',by:id};g.seq++;g.botAt=now+600;room.deadline=now+DOMINO_TURN_MS;}
function pass(room,id,now){const g=room.domino;if(dominoLegal(g,id).length)throw Error('Tienes una ficha que puedes jugar.');if(g.stock.length)throw Error('Debes robar antes de pasar.');g.passes++;g.turns++;g.last={kind:'pass',by:id};g.seq++;if(g.passes>=g.seats.filter(s=>!s.left).length){blocked(room);return}next(room,now)}
// Prefer unloading high pips while keeping sockets supported by our other tiles.
export function dominoBotChoice(g,id){
 if(g?.rules===2)return modernDominoBotChoice(g,id)
 const legal=dominoLegal(g,id),hand=g.hands[id]||[];let best=null;
 for(const move of legal)for(const side of move.sides){
  const t=hand.find(x=>x.id===move.id);const end=side==='left'?g.chain[0]?.a:g.chain.at(-1)?.b;
  const exposed=t.a===end?t.b:t.a,remaining=hand.filter(x=>x.id!==t.id);
  const support=remaining.filter(x=>x.a===exposed||x.b===exposed).length,score=(t.a+t.b)*1.7+support*4+(t.a===t.b?3:0);
  if(!best||score>best.score)best={kind:'play',tile:t.id,side,score};
 }
 return best||{kind:g.stock.length?'draw':'pass'};
}
function auto(room,now){const g=room.domino,id=g.turn,m=dominoBotChoice(g,id);if(m.kind==='play')play(room,id,m.tile,m.side,now);else if(m.kind==='draw')draw(room,id,now);else pass(room,id,now)}
export function tickDomino(room,now){
 if(room.domino?.rules===2)return tickModernDomino(room,now)
 if(room.phase!=='domino'||room.pause)return;
 const g=room.domino,s=g.seats.find(s=>s.id===g.turn);
 if(s?.bot&&now>=g.botAt||now>=room.deadline)auto(room,now);
}
export function dominoAction(room,player,action,now){
 if(room.domino?.rules===2)return modernDominoAction(room,player,action,now)
 if(room.phase!=='domino'||room.settings.mode!=='domino'||room.pause)throw Error('La mesa de dominó no está activa.');
 const g=room.domino;
 if(!player||g.turn!==player.id||g.seq!==action.seq||g.finished)throw Error('Espera tu turno o actualiza la jugada.');
 if(action.kind==='play')return play(room,player.id,String(action.tile),action.side,now);
 if(action.kind==='draw')return draw(room,player.id,now);
 if(action.kind==='pass')return pass(room,player.id,now);
 throw Error('Acción de dominó no válida.');
}
export function dominoPublic(room,id){
 if(room.domino?.rules===2)return modernDominoPublic(room,id)
 const g=room.domino;if(!g)return null;
 const seats=g.seats.map(s=>({id:s.id,name:s.name,bot:s.bot,left:s.left,count:g.hands[s.id]?.length||0,played:g.played[s.id]||0,connected:s.bot||room.players.some(p=>p.id===s.id&&p.connected),...(g.finished?{pips:pips(g.hands[s.id])}:{})}));
 return {max:g.max,seats,hand:(g.hands[id]||[]).map(t=>({...t})),stockCount:g.stock.length,chain:g.chain.map(t=>({...t})),turn:g.turn,seq:g.seq,turns:g.turns,passes:g.passes,legal:dominoLegal(g,id),winner:g.winner,finished:g.finished,reason:g.reason,last:g.last};
}
export function leaveDomino(room,now){
 if(room.domino?.rules===2)return leaveModernDomino(room,now)
 if(room.phase!=='domino'||room.code==='SOLO')return;
 const g=room.domino;
 for(const s of g.seats)if(!room.players.some(p=>p.id===s.id))s.left=true;
 const active=g.seats.filter(s=>!s.left);
 if(active.length<=1){finish(room,active[0]?.id??null,active.length?'Ganó '+active[0].name+' por retirada de los rivales.':'Partida finalizada.');return}
 if(!g.seats.some(s=>s.id===g.turn&&!s.left)){if(!g.chain.length)g.opening=null;next(room,now)}
 g.passes=0;g.seq++;g.last={kind:'left'};
}
