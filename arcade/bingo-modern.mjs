/** Recreational bingo. The authoritative host/server keeps the bag and other cards private. */
export const BINGO_RULES=2
export const BINGO_FORMATS=Object.freeze({
  90:{label:'Clásico chileno',total:90,rows:3,cols:9,perRow:5,numbers:15},
  75:{label:'Bingo americano',total:75,rows:5,cols:5,perRow:5,numbers:24},
  30:{label:'Bingo exprés',total:30,rows:3,cols:5,perRow:3,numbers:9}
})
export const BINGO_TIE_MS=1800, BINGO_LAST_MS=30000, BINGO_MANUAL_MS=2000
export function bingoSettings(s={}){
 return {bingoRules:2,bingoFormat:[30,75,90].includes(+s.bingoFormat)?+s.bingoFormat:90,
 bingoCards:[1,2,3].includes(+s.bingoCards)?+s.bingoCards:1,
 bingoCaller:s.bingoCaller==='manual'?'manual':'auto',
 bingoInterval:[3,5,8].includes(+s.bingoInterval)?+s.bingoInterval:5,
 bingoPrize:s.bingoPrize==='full'?'full':'both',bingoRivals:[0,1,2,3].includes(+s.bingoRivals)?+s.bingoRivals:0,bingoDifficulty:['easy','normal','hard'].includes(s.bingoDifficulty)?s.bingoDifficulty:'normal'}
}
export function bingoNumberWord(n){
 if(!Number.isInteger(n)||n<1||n>90)return ''
 const small=['','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve']
 if(n<30)return small[n]
 const tens=['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa']
 return tens[Math.floor(n/10)]+(n%10?' y '+small[n%10]:'')
}
export const bingoLetter=n=>Number.isInteger(n)&&n>=1&&n<=75?'BINGO'[Math.floor((n-1)/15)]:''
export function randomIndex(n){
 if(!Number.isInteger(n)||n<1||n>0x100000000)throw Error('Rango inválido')
 const buf=new Uint32Array(1),limit=0x100000000-0x100000000%n
 do{globalThis.crypto.getRandomValues(buf)}while(buf[0]>=limit)
 return buf[0]%n
}
const sequence=n=>Array.from({length:n},(_,i)=>i+1)
export function bingoShuffle(values,pick=randomIndex){
 const a=[...values];for(let i=a.length-1;i>0;i--){const j=pick(i+1);[a[i],a[j]]=[a[j],a[i]]}return a
}
export function modernCard(format,pick=randomIndex){
 format=Number(format);const f=BINGO_FORMATS[format];if(!f)throw Error('Formato inválido')
 if(format===75){
  const cols=sequence(5).map(c=>bingoShuffle(sequence(15).map(n=>n+(c-1)*15),pick).slice(0,5))
  return sequence(5).map(r=>cols.map((c,i)=>r===3&&i===2?0:c[r-1]))
 }
 const g=Array.from({length:3},()=>Array(f.cols).fill(null)),remaining=[f.perRow,f.perRow,f.perRow]
 const more=3*f.perRow-f.cols,wide=new Set(bingoShuffle(sequence(f.cols).map(n=>n-1),pick).slice(0,more))
 for(const col of bingoShuffle(sequence(f.cols).map(n=>n-1),pick)){
  const rows=bingoShuffle([0,1,2],pick).sort((a,b)=>remaining[b]-remaining[a]).slice(0,wide.has(col)?2:1).sort()
  const lo=format===90?(col===0?1:col*10):col*6+1,hi=format===90?(col===8?90:col*10+9):(col+1)*6
  const nums=bingoShuffle(sequence(hi-lo+1).map(n=>n+lo-1),pick).slice(0,rows.length).sort((a,b)=>a-b)
  rows.forEach((r,i)=>{g[r][col]=nums[i];remaining[r]--})
 }
 return g
}
export function bingoPatterns(card,format){
 const rows=card.map(row=>row.filter(n=>n!==null&&n!==0))
 if(format!==75)return rows
 const n=card.length
 return [...rows,...sequence(n).map(c=>card.map(r=>r[c-1]).filter(Boolean)),sequence(n).map(i=>card[i-1][i-1]).filter(Boolean),sequence(n).map(i=>card[i-1][n-i]).filter(Boolean)]
}
export function cardStatus(card,marks,called,format){
 const numbers=card.flat().filter(Boolean),allowed=new Set(called),marked=new Set(marks)
 const valid=n=>marked.has(n)&&allowed.has(n)
 return {count:numbers.filter(valid).length,available:numbers.filter(n=>allowed.has(n)&&!marked.has(n)).length,total:numbers.length,
 line:bingoPatterns(card,format).some(row=>row.every(valid)),full:numbers.every(valid)}
}
export function startModernBingo(room,now,pick=randomIndex){
 const settings=bingoSettings(room.settings),f=BINGO_FORMATS[settings.bingoFormat],used=new Set()
 const cards=Object.fromEntries(room.players.map(p=>[p.id,Array.from({length:settings.bingoCards},()=>{
  for(let i=0;i<500;i++){const card=modernCard(f.total,pick),key=JSON.stringify(card);if(!used.has(key)){used.add(key);return card}}
  throw Error('No se logró generar un cartón único')
 })]))
 const bots=room.code==='SOLO'?room.players.filter(p=>p.bingoCPU===true):[];
 const delays={easy:2200,normal:1050,hard:480};
 room.bingo={rules:2,settings,initialHumans:room.players.filter(p=>p.bingoCPU!==true).length,botTimers:Object.fromEntries(bots.map((p,i)=>[p.id,{next:now+3000+i*300,every:delays[settings.bingoDifficulty]+pick(220),claimAt:null}])),roundId:room.rounds[0]?.id+':'+now,bag:bingoShuffle(sequence(f.total),pick),called:[],cards,
 marks:Object.fromEntries(room.players.map(p=>[p.id,cards[p.id].map(()=>[])])),
 manual:Object.fromEntries(room.players.map(p=>[p.id,0])),manualSeen:Object.fromEntries(room.players.map(p=>[p.id,cards[p.id].map(()=>[])])),draws:Object.fromEntries(room.players.map(p=>[p.id,0])),auto:Object.fromEntries(room.players.map(p=>[p.id,false])),
 acted:Object.fromEntries(room.players.map(p=>[p.id,false])),claimed:Object.fromEntries(room.players.map(p=>[p.id,false])),lineWinners:[],winners:[],lineWinner:null,winner:null,
 startedAt:now,nextDrawAt:now+Math.max(3000,settings.bingoInterval*1000),lastDraw:null,claim:null,expiresAt:0,ended:false,reason:null,seq:0}
 room.phase='bingo';room.startedAt=now;room.deadline=0
}
function autoMark(b,id){
 b.cards[id].forEach((card,i)=>{b.marks[id][i]=card.flat().filter(n=>n&&b.called.includes(n))})
}
function draw(b,now){
 if(!b.bag.length)return
 b.called.push(b.bag.pop());b.lastDraw=now;b.nextDrawAt=now+b.settings.bingoInterval*1000
 for(const id of Object.keys(b.cards))if(b.auto[id])autoMark(b,id)
 if(!b.bag.length)b.expiresAt=now+BINGO_LAST_MS
 b.seq++
}
function isCompetitive(room,b){return room.code!=='SOLO'&&b.initialHumans>=2&&room.players.filter(p=>p.bingoCPU!==true).length>=2}
function finish(room,now,reason){
 const b=room.bingo;b.competitiveFinal=isCompetitive(room,b);b.ended=true;b.reason=reason;b.claim=null;b.nextDrawAt=0;b.expiresAt=0;b.seq++
 room.phase='results';room.deadline=0;room.pause=null
 const names=b.winners.map(id=>room.players.find(p=>p.id===id)?.name).filter(Boolean);b.winnerNames=names
 room.history=[{id:room.rounds[0].id,prompt:'Bingo del club',kind:'bingo',answer:names.length?'Cartón completo: '+names.join(' · '):'Sin cartón reclamado',explanation:'Puntos recreativos. Cada línea y cartón se verifican por el servidor.',answers:Object.fromEntries(room.players.map(p=>[p.id,{playerId:p.id,points:p.score,correct:b.winners.includes(p.id)}]))}]
}
function settle(room,now){
 const b=room.bingo,c=b.claim;if(!c||now<c.until)return false
 const active=new Set(room.players.map(p=>p.id))
 const winners=c.ids.filter(id=>active.has(id))
 if(c.kind==='line'){
  b.lineWinners=winners;b.lineNames=winners.map(id=>room.players.find(p=>p.id===id)?.name).filter(Boolean);b.lineWinner=winners[0]||null
  for(const p of room.players)if(winners.includes(p.id))p.score+=300
  b.claim=null;b.nextDrawAt=now+b.settings.bingoInterval*1000
  if(!b.bag.length)b.expiresAt=Math.max(b.expiresAt,now+BINGO_LAST_MS)
  b.seq++;return true
 }
 if(!winners.length){b.claim=null;b.nextDrawAt=now+b.settings.bingoInterval*1000;b.seq++;return true}
 b.winners=winners;b.winner=winners[0]
 for(const p of room.players)if(winners.includes(p.id)){p.score+=1000;p.correct++}
 finish(room,now,'claimed');return true
}
function openClaim(b,id,kind,now){
 if(b.claim&&b.claim.kind!==kind)return false
 if(!b.claim)b.claim={kind,until:now+BINGO_TIE_MS,ids:[]}
 if(b.claim.ids.includes(id))return false
 b.claim.ids.push(id);b.acted[id]=true;b.claimed[id]=true;b.seq++;return true
}
function tickBots(room,now){
 const b=room.bingo
 for(const [id,t] of Object.entries(b.botTimers||{})){
  if(!room.players.some(p=>p.id===id)||now<t.next||b.claim?.ids.includes(id))continue
  t.next=now+t.every
  const cards=b.cards[id],marks=b.marks[id]
  // Bots only know their own card and numbers already announced. They mark one
  // available square at a time, oldest ball first, with a difficulty cadence.
  let didMark=false
  for(const n of b.called){
   const i=cards.findIndex((card,i)=>card.flat().includes(n)&&!marks[i].includes(n))
   if(i>=0){marks[i].push(n);b.seq++;didMark=true;break}
  }
  const status=cards.map((card,i)=>cardStatus(card,marks[i],b.called,b.settings.bingoFormat))
  const kind=b.claim?.kind??(status.some(s=>s.line)&&!b.lineWinners.length&&b.settings.bingoPrize==='both'?'line':status.some(s=>s.full)?'bingo':null)
  const eligible=kind==='line'&&b.settings.bingoPrize==='both'&&!b.lineWinners.length&&status.some(s=>s.line)||kind==='bingo'&&status.some(s=>s.full)
  if(!eligible){t.claimAt=null;continue}
  if(t.claimAt===null||didMark)t.claimAt=now+t.every
  else if(now>=t.claimAt){openClaim(b,id,kind,now);t.claimAt=null}
 }
}
export function tickModernBingo(room,now){
 const b=room.bingo;if(room.phase!=='bingo'||b?.rules!==2||room.pause)return
 if(b.claim){if(now>=b.claim.until)settle(room,now);else tickBots(room,now);return}
 if(!b.bag.length&&b.expiresAt&&now>=b.expiresAt){finish(room,now,'exhausted');return}
 if(b.bag.length&&b.settings.bingoCaller==='auto'&&now>=b.nextDrawAt)draw(b,now)
 tickBots(room,now)
}
export function shiftBingo(room,shift){
 const b=room.bingo;if(b?.rules!==2)return
 for(const key of ['startedAt','nextDrawAt','expiresAt'])if(b[key]||key==='startedAt')b[key]+=shift
 if(b.lastDraw!==null)b.lastDraw+=shift
 if(b.claim)b.claim.until+=shift
 for(const t of Object.values(b.botTimers||{})){t.next+=shift;if(t.claimAt!==null)t.claimAt+=shift}
}
export function modernBingoAction(room,p,a,now){
 const b=room.bingo
 if(room.phase!=='bingo'||b?.rules!==2||!b.cards[p.id]||!room.players.some(x=>x.id===p.id))throw Error('No hay partida activa.')
 if(room.pause)throw Error('Partida pausada.')
 if(a.roundId==null)throw Error('Actualiza GameQuiz para jugar este Bingo del club.')
 if(a.roundId!==b.roundId)throw Error('La partida cambió.')
 tickModernBingo(room,now)
 if(b.ended)throw Error('Terminó el bingo.')
 if(a.kind==='draw'){
  if(p.id!==room.hostId||b.settings.bingoCaller!=='manual')throw Error('El sorteo es automático o lo controla el anfitrión.')
  if(b.claim)throw Error('Estamos comprobando un premio.')
  if(!b.bag.length)throw Error('Ya salieron todas las bolitas.')
  if(b.lastDraw!==null&&now-b.lastDraw<BINGO_MANUAL_MS)throw Error('Espera dos segundos entre números.')
  draw(b,now);b.draws[p.id]++;b.acted[p.id]=true;return
 }
 if(a.kind==='auto'){
  if(typeof a.enabled!=='boolean')throw Error('Elige marcar automáticamente o a mano.')
  b.auto[p.id]=a.enabled;if(a.enabled)autoMark(b,p.id)
  // Merely selecting assistance is not counted as game participation.
  b.seq++;return
 }
 const i=a.card
 if(!Number.isInteger(i)||i<0||i>=b.cards[p.id].length)throw Error('Cartón inválido.')
 const card=b.cards[p.id][i],marks=b.marks[p.id][i]
 if(a.kind==='mark'){
  const n=a.number;if(!Number.isInteger(n)||!card.flat().includes(n)||!b.called.includes(n)||typeof a.marked!=='boolean')throw Error('Marca solo un número de tu cartón que ya salió.')
  if(b.claim?.ids.includes(p.id))throw Error('Verificando tu premio.');
  if(b.auto[p.id])throw Error('Desactiva la ayuda automática para marcar a mano.')
  const exists=marks.includes(n);if(exists===a.marked)return
  b.marks[p.id][i]=a.marked?[...marks,n]:marks.filter(x=>x!==n)
  if(a.marked){const seen=b.manualSeen[p.id][i];if(!seen.includes(n)){seen.push(n);b.manual[p.id]++}b.acted[p.id]=true}
  b.seq++;return
 }
 if(a.kind!=='line'&&a.kind!=='bingo')throw Error('Acción inválida.')
 const status=cardStatus(card,marks,b.called,b.settings.bingoFormat)
 if(a.kind==='line'&&(b.settings.bingoPrize==='full'||b.lineWinners.length))throw Error('No queda premio de línea.')
 if(a.kind==='line'?!status.line:!status.full)throw Error('Todavía faltan números marcados.')
 if(b.claim&&b.claim.kind!==a.kind)throw Error('Espera que se confirme el premio anterior.')
 openClaim(b,p.id,a.kind,now)
}
export function modernBingoPublic(room,me){
 const b=room.bingo,cards=b.cards[me]||[],marks=b.marks[me]||[]
 return {rules:2,roundId:b.roundId,settings:b.settings,competitive:b.ended?!!b.competitiveFinal:isCompetitive(room,b),called:[...b.called],remaining:b.bag.length,
 cards,marksByCard:marks,card:cards[0],marks:marks[0]||[],auto:!!b.auto[me],acted:!!b.acted[me],claimed:!!b.claimed[me],manual:b.manual[me]||0,draws:b.draws[me]||0,
 lineWinners:[...b.lineWinners],lineNames:b.lineNames||[],winners:[...b.winners],winnerNames:b.winnerNames||[],lineWinner:b.lineWinner,winner:b.winner,
 claim:b.claim?{kind:b.claim.kind,until:b.claim.until,count:b.claim.ids.length,mine:b.claim.ids.includes(me)}:null,
 lastDraw:b.lastDraw,nextDrawAt:b.nextDrawAt,expiresAt:b.expiresAt,ended:b.ended,reason:b.reason,seq:b.seq,
 marked:room.players.map(p=>({id:p.id,cpu:p.bingoCPU===true,count:(b.marks[p.id]||[]).reduce((n,m)=>n+m.length,0),total:(b.cards[p.id]||[]).length*BINGO_FORMATS[b.settings.bingoFormat].numbers}))}
}
