// Domino v2: private hands, public ends and score, deterministic strategy on
// own hand + public board only. Random deal uses the browser/server crypto RNG.
export const DOMINO_RULES=2
export const DOMINO_FORMATS={single:'Rápida · 1 ronda',three:'Serie · 3 rondas',five:'Serie · 5 rondas'}
export const DOMINO_VARIANTS={draw:'Robar del pozo',block:'Mesa cerrada',teams:'Parejas 2 vs 2'}
export const DOMINO_SKILLS={easy:'Aprendiz',normal:'Club',hard:'Experto'}
export const DOMINO_THEMES={wood:'Nogal clásico',green:'Paño verde',midnight:'Mesa nocturna'}
const sets=[6,9,10],maxOf=x=>sets.includes(+x)?+x:6,clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const modernDominoTiles=max=>{const out=[];for(let a=0;a<=maxOf(max);a++)for(let b=a;b<=maxOf(max);b++)out.push({id:a+'-'+b,a,b});return out}
export const dominoHandSize=max=>maxOf(max)>6?10:7
const pips=hand=>hand.reduce((n,t)=>n+t.a+t.b,0),strength=t=>(t.a===t.b?100:0)+t.a+t.b
const randomInt=n=>{const b=new Uint32Array(1),limit=2**32-2**32%n;do globalThis.crypto.getRandomValues(b);while(b[0]>=limit);return b[0]%n}
const shuffle=(v,rng)=>{v=v.slice();for(let i=v.length-1;i>0;i--){const j=rng?clamp(Math.floor(rng()*(i+1)),0,i):randomInt(i+1);[v[i],v[j]]=[v[j],v[i]]}return v}
const rngSeed=seed=>{let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function modernDominoSettings(s={}){
 const variant=Object.hasOwn(DOMINO_VARIANTS,s.dominoVariant)?s.dominoVariant:'draw';
 return {dominoRules:2,dominoMax:maxOf(s.dominoMax),dominoSeats:variant==='teams'?4:[2,3,4].includes(+s.dominoSeats)?+s.dominoSeats:2,dominoFormat:Object.hasOwn(DOMINO_FORMATS,s.dominoFormat)?s.dominoFormat:'single',dominoVariant:variant,dominoDifficulty:Object.hasOwn(DOMINO_SKILLS,s.dominoDifficulty)?s.dominoDifficulty:'normal',dominoTheme:Object.hasOwn(DOMINO_THEMES,s.dominoTheme)?s.dominoTheme:'wood',dominoTime:[30,60,90].includes(+s.dominoTime)?+s.dominoTime:60,dominoOpener:s.dominoOpener==='winner'?'winner':'highest'}
}
const roundCount=c=>c.dominoFormat==='three'?3:c.dominoFormat==='five'?5:1
const isActive=(g,id)=>g.seats.some(s=>s.id===id&&!s.left)
const activeSeats=g=>g.seats.filter(s=>!s.left)
const teamOf=(g,id)=>g.seats.find(s=>s.id===id)?.team
const nameOf=(g,id)=>g.seats.find(s=>s.id===id)?.name||'Jugador'
const blockMode=g=>g.settings.dominoVariant!=='draw'
const freshStats=()=>({played:0,manual:0,draws:0,passes:0,doubles:0,twoEnds:0,unloaded:0,auto:0,blocked:0,wins:0,rounds:0,maxHand:0})
function legal(g,id,requireTurn=true){
 if(g.stage!=='playing'||g.finished||g.reconnect||!isActive(g,id)||requireTurn&&g.turn!==id)return []
 const hand=g.hands[id]||[]
 if(!g.chain.length)return hand.filter(t=>!g.opening||t.id===g.opening).map(t=>({id:t.id,sides:['right']}))
 const a=g.chain[0].a,b=g.chain.at(-1).b
 return hand.map(t=>({id:t.id,sides:[...(t.a===a||t.b===a?['left']:[]),...(t.a===b||t.b===b?['right']:[])]})).filter(t=>t.sides.length)
}
export const modernDominoLegal=(g,id)=>legal(g,id)
function turnStart(room,now){
 const g=room.domino;g.reconnect=null;g.botAt=now+(g.settings.dominoDifficulty==='hard'?720:g.settings.dominoDifficulty==='easy'?1050:850);room.deadline=now+g.settings.dominoTime*1000
}
function next(room,now){
 const g=room.domino,i=g.seats.findIndex(s=>s.id===g.turn)
 for(let off=1;off<=g.seats.length;off++){const s=g.seats[(i+off)%g.seats.length];if(!s.left){g.turn=s.id;break}}
 turnStart(room,now)
}
function highest(g){
 let opening=null,turn=activeSeats(g)[0]?.id
 for(const s of activeSeats(g))for(const t of g.hands[s.id])if(!opening||strength(t)>strength(opening)){opening=t;turn=s.id}
 return {opening:opening?.id||null,turn}
}
function startRound(room,now,dealRng,prevWinner=null){
 const g=room.domino,c=activeSeats(g);if(c.length<2){endMatch(room,'retired');return}
 const total=dominoHandSize(g.max),bag=shuffle(modernDominoTiles(g.max),dealRng)
 g.hands=Object.fromEntries(g.seats.map(s=>[s.id,s.left?[]:bag.splice(0,total)]))
 g.stock=bag;g.chain=[];g.passes=0;g.stage='playing';g.roundPlayed=Object.fromEntries(g.seats.map(s=>[s.id,0]));g.roundStats=Object.fromEntries(g.seats.map(s=>[s.id,freshStats()]));g.passedValues={};g.roundStarted=now;g.roundTurns=0;g.roundResult=null;g.round++
 for(const s of c){g.stats[s.id].rounds++;g.stats[s.id].maxHand=Math.max(g.stats[s.id].maxHand,total);g.roundStats[s.id].rounds=1;g.roundStats[s.id].maxHand=total}
 const start=highest(g)
 if(g.settings.dominoOpener==='winner'&&prevWinner&&isActive(g,prevWinner)){g.turn=prevWinner;g.opening=null}else{g.turn=start.turn;g.opening=start.opening}
 g.last={kind:'start',by:g.turn,round:g.round};g.seq++;turnStart(room,now)
}
export function startModernDomino(room,now,rng){
 const solo=room.code==='SOLO',s=modernDominoSettings(room.settings)
 if(solo&&room.players.length!==1)throw Error('El modo individual usa un jugador y la máquina.')
 if(!solo&&(room.players.length<2||room.players.length>4||room.players.some(p=>!p.connected)))throw Error('Dominó online necesita de 2 a 4 jugadores conectados.')
 if(!solo)s.dominoSeats=room.players.length;
 const seats=room.players.map(p=>({id:p.id,name:p.name,bot:false,left:false}))
 if(solo)for(let i=1;i<s.dominoSeats;i++)seats.push({id:'domino-bot-'+i,name:['Lima','Chispa','Chicle'][i-1],bot:true,left:false})
 if(s.dominoVariant==='teams'&&seats.length!==4)throw Error('Parejas necesita exactamente cuatro jugadores. En individual, elige cuatro asientos.')
 seats.forEach((v,i)=>v.team=s.dominoVariant==='teams'?i%2:null)
 Object.assign(room.settings,s);room.domino={rules:2,max:s.dominoMax,settings:s,seats,series:roundCount(s),round:0,seq:0,turns:0,played:Object.fromEntries(seats.map(p=>[p.id,0])),stats:Object.fromEntries(seats.map(p=>[p.id,freshStats()])),points:Object.fromEntries(seats.map(p=>[p.id,0])),roundWins:Object.fromEntries(seats.map(p=>[p.id,0])),records:[],finished:false,winner:null,winners:[],competitive:false,reason:'',outcome:null}
 room.phase='domino';room.pause=null;room.pauseUsed=[];room.rounds=[{id:room.code+'-domino-'+room.seed,kind:'domino',prompt:'Dominó doble '+s.dominoMax}];room.index=0;room.history=[];room.answers={};room.startedAt=now;room.deadline=0;room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0})
 startRound(room,now,rng)
}
function addStat(g,id,k,n=1){g.stats[id][k]+=n;g.roundStats[id][k]+=n}
function scoreUpdate(room){for(const p of room.players){p.score=room.domino.points[p.id]||0;p.correct=room.domino.roundWins[p.id]||0}}
function endMatch(room,reason='completed'){
 const g=room.domino;if(g.finished)return
 const active=activeSeats(g),people=active.filter(s=>g.stats[s.id].manual>0||s.bot),teams=g.settings.dominoVariant==='teams'
 let winners=[],competitive=false
 if(reason==='completed'&&people.length>=2){
  if(teams){const eligible=[0,1].filter(t=>people.some(s=>s.team===t));if(eligible.length===2){const value=t=>active.find(s=>s.team===t)?g.points[active.find(s=>s.team===t).id]:0,top=Math.max(...eligible.map(value));winners=people.filter(s=>value(s.team)===top).map(s=>s.id);competitive=true}}
  else{const top=Math.max(...people.map(s=>g.points[s.id]));winners=people.filter(s=>g.points[s.id]===top).map(s=>s.id);competitive=true}
 }
 g.finished=true;g.reconnect=null;g.stage='finished';g.reason=reason;g.winners=winners;g.winner=winners.length===1?winners[0]:null;g.competitive=competitive;g.outcome={reason,competitive,winners,tied:teams?new Set(winners.map(id=>teamOf(g,id))).size>1:winners.length>1};g.turn=null;g.seq++;room.phase='results';room.deadline=0;scoreUpdate(room)
 room.history=[{id:room.rounds[0].id,kind:'domino',prompt:'Dominó doble '+g.max,answer:reason,explanation:reason,answers:{}}]
}
function roundFinish(room,ids,reason,now){
 const g=room.domino,c=activeSeats(g),team=g.settings.dominoVariant==='teams',winners=ids.length?(team?c.filter(s=>s.team===teamOf(g,ids[0])).map(s=>s.id):ids):[],losers=c.filter(s=>!winners.includes(s.id))
 // A tie with no sole winning seat/team pays no points; no phantom points.
 const points=winners.length?losers.reduce((n,s)=>n+pips(g.hands[s.id]),0):0
 for(const id of winners){g.points[id]+=points;g.roundWins[id]++;g.stats[id].wins++;g.roundStats[id].wins++;if(reason==='blocked'){g.stats[id].blocked++;g.roundStats[id].blocked++}}
 const records=Object.fromEntries(c.map(s=>[s.id,{played:g.roundPlayed[s.id],pips:pips(g.hands[s.id]),count:g.hands[s.id].length,stats:{...g.roundStats[s.id]},points:winners.includes(s.id)?points:0,won:winners.includes(s.id)}]))
 const finisher=reason==='empty'?ids[0]:null;g.records.push({round:g.round,reason,finisher,winners:[...winners],points,seats:records})
 g.roundResult={round:g.round,reason,finisher,winners:[...winners],points,seats:records};g.stage='round-result';g.turn=null;g.seq++;g.last={kind:'round',by:winners[0]||null};scoreUpdate(room);room.deadline=now+6500
 if(g.round>=g.series)endMatch(room)
}
function blocked(room,now){
 const g=room.domino,c=activeSeats(g),team=g.settings.dominoVariant==='teams'
 if(team){const totals=[0,1].map(i=>c.filter(s=>s.team===i).reduce((n,s)=>n+pips(g.hands[s.id]),0));roundFinish(room,totals[0]===totals[1]?[]:[c.find(s=>s.team===(totals[0]<totals[1]?0:1)).id],'blocked',now)}
 else{const min=Math.min(...c.map(s=>pips(g.hands[s.id]))),w=c.filter(s=>pips(g.hands[s.id])===min);roundFinish(room,w.length===1?[w[0].id]:[],'blocked',now)}
}
function doPlay(room,id,tile,side,now,manual){
 const g=room.domino,move=legal(g,id).find(x=>x.id===tile);if(!move?.sides.includes(side))throw Error('Esa ficha no encaja en el extremo elegido.')
 const hand=g.hands[id],idx=hand.findIndex(t=>t.id===tile),t=hand[idx];let a=t.a,b=t.b
 if(g.chain.length&&side==='left'&&b!==g.chain[0].a||g.chain.length&&side==='right'&&a!==g.chain.at(-1).b)[a,b]=[b,a]
 const placed={id:t.id,a,b,by:id};if(side==='left')g.chain.unshift(placed);else g.chain.push(placed);hand.splice(idx,1);g.played[id]++;g.roundPlayed[id]++;g.turns++;g.roundTurns++;g.passes=0;g.seq++;g.last={kind:'play',by:id,tile:[a,b],tileId:t.id,side,auto:!manual}
 addStat(g,id,'played');addStat(g,id,'unloaded',a+b);if(a===b)addStat(g,id,'doubles');if(move.sides.length===2)addStat(g,id,'twoEnds');addStat(g,id,manual?'manual':'auto')
 delete g.passedValues[id];if(!hand.length){roundFinish(room,[id],'empty',now);return}next(room,now)
}
function doDraw(room,id,now,manual){
 const g=room.domino;if(blockMode(g)||legal(g,id).length||!g.stock.length)throw Error('No puedes robar ahora.')
 g.hands[id].push(g.stock.pop());g.last={kind:'draw',by:id,auto:!manual};g.seq++;g.botAt=now+500;addStat(g,id,'draws');addStat(g,id,manual?'manual':'auto')
 // The timer belongs to the whole turn; drawing does not refill it.
 g.stats[id].maxHand=Math.max(g.stats[id].maxHand,g.hands[id].length);g.roundStats[id].maxHand=Math.max(g.roundStats[id].maxHand,g.hands[id].length);delete g.passedValues[id]
}
function doPass(room,id,now,manual){
 const g=room.domino;if(legal(g,id).length||!blockMode(g)&&g.stock.length)throw Error('No puedes pasar: hay ficha o debes robar.')
 g.passes++;g.turns++;g.roundTurns++;g.seq++;g.last={kind:'pass',by:id,auto:!manual};if(g.chain.length)g.passedValues[id]=[g.chain[0].a,g.chain.at(-1).b];addStat(g,id,'passes');addStat(g,id,manual?'manual':'auto')
 if(g.passes>=activeSeats(g).length){blocked(room,now);return}next(room,now)
}
// Bounded sample lookahead for Experto. Unseen tiles are redistributed using
// only public counts and proven passes, never the actual private opponent values.
function sampleDominoPosition(g,id,own,unknown,rng){
 const order=activeSeats(g),hands={[id]:own.slice()},bag=shuffle(unknown,rng);
 const opponents=order.filter(s=>s.id!==id).sort((a,b)=>(g.passedValues[b.id]?.length||0)-(g.passedValues[a.id]?.length||0));
 for(const s of opponents){
  const count=g.hands[s.id].length,excluded=g.passedValues[s.id]||[],picked=[];
  for(let i=0;i<count;i++){let j=bag.findIndex(t=>!excluded.includes(t.a)&&!excluded.includes(t.b));if(j<0)j=0;if(!bag.length)break;picked.push(bag.splice(j,1)[0])}
  hands[s.id]=picked
 }
 return {order,hands,stock:bag.slice(0,g.stock.length)};
}
function sampleValue(g,id,position,move,depth=5){
 const {order}=position,hands=Object.fromEntries(order.map(s=>[s.id,position.hands[s.id].slice()])),stock=position.stock.slice(),teams=g.settings.dominoVariant==='teams',team=teamOf(g,id),allies=s=>teams?s.team===team:s.id===id;
 let left=g.chain[0]?.a,right=g.chain.at(-1)?.b,turn=order.findIndex(s=>s.id===id),passes=0;
 const scoreWin=(seat)=>{const mine=allies(seat),other=order.filter(s=>allies(s)!==mine).reduce((n,s)=>n+pips(hands[s.id]),0);return (mine?1:-1)*(55+other*.55)};
 function place(seat,t,side){if(left===undefined){left=t.a;right=t.b}else if(side==='left')left=t.a===left?t.b:t.a;else right=t.a===right?t.b:t.a;hands[seat.id].splice(hands[seat.id].findIndex(x=>x.id===t.id),1);passes=0}
 const seat=order[turn],opening=hands[id].find(t=>t.id===move.id);place(seat,opening,move.side);if(!hands[id].length)return scoreWin(seat);turn=(turn+1)%order.length;
 for(let j=0;j<depth;j++){
  const s=order[turn],hand=hands[s.id];let chosen=null;
  function legalChoice(){let top=-Infinity,pick=null;for(const t of hand)for(const side of ['left','right']){const end=side==='left'?left:right;if(t.a!==end&&t.b!==end)continue;const expose=t.a===end?t.b:t.a,rest=hand.filter(q=>q.id!==t.id),support=rest.filter(q=>q.a===expose||q.b===expose).length,value=(t.a+t.b)*1.5+support*3+(t.a===t.b?2:0);if(value>top){top=value;pick={t,side}}}return pick}
  chosen=legalChoice();if(!chosen&&!blockMode(g)){while(stock.length&&!chosen){hand.push(stock.pop());chosen=legalChoice()}}
  if(chosen){place(s,chosen.t,chosen.side);if(!hand.length)return scoreWin(s)}
  else if(++passes>=order.length){const own=order.filter(allies).reduce((n,q)=>n+pips(hands[q.id]),0),op=teams?order.filter(q=>!allies(q)).reduce((n,q)=>n+pips(hands[q.id]),0):Math.min(...order.filter(q=>!allies(q)).map(q=>pips(hands[q.id])));return own<op?45+op*.4:own>op?-45-own*.4:0}
  turn=(turn+1)%order.length
 }
 const mine=order.filter(allies),opponents=order.filter(s=>!allies(s)),pAvg=list=>list.reduce((a,s)=>a+pips(hands[s.id]),0)/list.length,cAvg=list=>list.reduce((a,s)=>a+hands[s.id].length,0)/list.length,safe=hands[id].filter(t=>[left,right].includes(t.a)||[left,right].includes(t.b)).length;
 return (pAvg(opponents)-pAvg(mine))*.38+(cAvg(opponents)-cAvg(mine))*3+safe*1.5;
}
// No access to other hands: values exposed, known passes, opponent tile counts,
// and own-hand lookahead. Easy chooses a legal move with seeded variation.
export function modernDominoBotChoice(g,id,seed=1){
 const moves=legal(g,id),hand=g.hands[id]||[],rng=rngSeed(seed+g.round*971+g.seq*351),difficulty=g.settings.dominoDifficulty,visible=g.chain,remainingCounts=Array(g.max+1).fill(0)
 const own=new Set(hand.map(t=>t.id)),used=new Set(visible.map(t=>t.id));for(const t of modernDominoTiles(g.max))if(!own.has(t.id)&&!used.has(t.id)){remainingCounts[t.a]++;if(t.b!==t.a)remainingCounts[t.b]++}
 let best=null;const candidates=moves.flatMap(m=>m.sides.map(side=>({...m,side}))),samples=difficulty==='hard'&&candidates.length>1?Array.from({length:8},()=>sampleDominoPosition(g,id,hand,modernDominoTiles(g.max).filter(t=>!own.has(t.id)&&!used.has(t.id)),rng)):[]
 for(const m of candidates){const t=hand.find(x=>x.id===m.id),end=m.side==='left'?visible[0]?.a:visible.at(-1)?.b,other=m.side==='left'?visible.at(-1)?.b:visible[0]?.a,exposed=t.a===end?t.b:t.a,rest=hand.filter(x=>x.id!==t.id),support=rest.filter(x=>x.a===exposed||x.b===exposed).length,otherSupport=rest.filter(x=>x.a===other||x.b===other).length,ownPair=rest.filter(x=>x.a===exposed||x.b===exposed).reduce((n,x)=>Math.max(n,x.a+x.b),0)
  const active=activeSeats(g),nextSeat=active[(active.findIndex(s=>s.id===id)+1)%active.length],pass=g.passedValues[nextSeat?.id]||[],pressure=pass.includes(exposed)?5:0
  let score=difficulty==='easy'?(t.a+t.b)*.4+rng()*22:difficulty==='normal'?(t.a+t.b)*1.5+support*3+(t.a===t.b?2:0):((t.a+t.b)*1.45+support*4+otherSupport*1.2+ownPair*.5+(t.a===t.b?3:0)+pressure-remainingCounts[exposed]*.75)
  if(samples.length&&rest.length)score=(t.a+t.b)*1.5+support*3+(t.a===t.b?2:0)+pressure*.5+samples.reduce((n,s)=>n+sampleValue(g,id,s,m,Math.min(7,active.length*2-1)),0)/samples.length*.7;
  if(rest.length===0)score+=10000;if(!best||score>best.score)best={kind:'play',tile:t.id,side:m.side,score}
 }
 return best||{kind:!blockMode(g)&&g.stock.length?'draw':'pass'}
}
function auto(room,now){
 const g=room.domino,id=g.turn,move=modernDominoBotChoice(g,id,room.seed)
 if(move.kind==='play')doPlay(room,id,move.tile,move.side,now,false);else if(move.kind==='draw')doDraw(room,id,now,false);else doPass(room,id,now,false)
}
export function tickModernDomino(room,now){
 if(room.phase!=='domino'||room.pause)return
 const g=room.domino
 if(g.stage==='round-result'){if(now>=room.deadline)startRound(room,now,null,g.roundResult?.finisher||g.roundResult?.winners?.[0]);return}
 const seat=g.seats.find(s=>s.id===g.turn)
 if(!seat)return
 if(room.code!=='SOLO'&&!seat.bot){
  const member=room.players.find(p=>p.id===seat.id),wait=g.reconnect;
  if(wait&&wait.id===seat.id){
   if(member?.connected&&now<=wait.until){g.reconnect=null;room.deadline=now+Math.max(5000,wait.remaining);g.botAt=now+850;g.last={kind:'reconnect',by:seat.id};g.seq++;return}
   if(now<wait.until)return;
   seat.left=true;g.reconnect=null;g.passes=0;g.last={kind:'retired',by:seat.id};g.seq++;
   if(activeSeats(g).length<2||g.settings.dominoVariant==='teams'){endMatch(room,'retired');return}
   if(!g.chain.length)g.opening=null;next(room,now);return
  }
  if(member&&!member.connected){g.reconnect={id:seat.id,at:now,until:now+90000,remaining:Math.max(0,room.deadline-now)};room.deadline=g.reconnect.until;g.last={kind:'disconnect',by:seat.id};g.seq++;return}
 }
 if(seat.bot&&now>=g.botAt||now>=room.deadline){auto(room,now)}
}
export function modernDominoAction(room,p,a,now){
 const g=room.domino;if(room.phase!=='domino'||room.pause||g.finished)throw Error('La mesa no está activa.')
 if(a.kind==='next'&&g.stage==='round-result'){if(p.id!==room.hostId||a.seq!==g.seq)throw Error('Espera al anfitrión.');startRound(room,now,null,g.roundResult?.finisher||g.roundResult?.winners?.[0]);return}
 if(g.reconnect||g.stage!=='playing'||g.turn!==p?.id||a.seq!==g.seq)throw Error('Espera tu turno o actualiza la jugada.')
 if(now>room.deadline)throw Error('Tu turno terminó.')
 if(a.kind==='play')return doPlay(room,p.id,String(a.tile),a.side,now,true)
 if(a.kind==='draw')return doDraw(room,p.id,now,true)
 if(a.kind==='pass')return doPass(room,p.id,now,true)
 throw Error('Acción de dominó no válida.')
}
export function modernDominoPublic(room,id){
 const g=room.domino,ended=g.finished||g.stage==='round-result',seats=g.seats.map(s=>({id:s.id,name:s.name,bot:s.bot,left:s.left,team:s.team,count:g.hands[s.id]?.length||0,played:g.played[s.id],connected:s.bot||room.players.some(p=>p.id===s.id&&p.connected),score:g.points[s.id],roundWins:g.roundWins[s.id],...(ended?{pips:pips(g.hands[s.id]||[])}:{})}))
 const safeRecord=r=>r?{round:r.round,reason:r.reason,finisher:r.finisher??null,winners:r.winners,points:r.points,seats:Object.fromEntries(Object.entries(r.seats).map(([k,v])=>[k,{played:v.played,pips:v.pips,count:v.count,points:v.points,won:v.won}])),me:r.seats[id]?{...r.seats[id],stats:{...r.seats[id].stats}}:null}:null;return {rules:2,max:g.max,settings:g.settings,series:g.series,round:g.round,stage:g.stage,seats,hand:(g.hands[id]||[]).map(t=>({...t})),stockCount:blockMode(g)?0:g.stock.length,unusedCount:blockMode(g)?g.stock.length:0,chain:g.chain.map(t=>({...t})),turn:g.turn,seq:g.seq,turns:g.turns,roundTurns:g.roundTurns,passes:g.passes,reconnect:g.reconnect?{id:g.reconnect.id,until:g.reconnect.until}:null,legal:modernDominoLegal(g,id),winner:g.winner,winners:g.winners,finished:g.finished,reason:g.reason,last:g.last,roundResult:safeRecord(g.roundResult),records:g.records.map(safeRecord),stats:g.stats[id]||null,outcome:g.outcome}
}
export function leaveModernDomino(room,now){
 const g=room.domino;if(room.phase!=='domino'||room.code==='SOLO')return
 for(const s of g.seats)if(!room.players.some(p=>p.id===s.id))s.left=true
 const active=activeSeats(g)
 if(active.length<=1||g.settings.dominoVariant==='teams'&&active.length!==4){endMatch(room,'retired');return}
 if(g.stage==='playing'&&!isActive(g,g.turn)){g.reconnect=null;if(!g.chain.length)g.opening=null;next(room,now)}
 g.passes=0;g.seq++;g.last={kind:'left'}
}
