import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BINGO_FORMATS,BINGO_TIE_MS,BINGO_LAST_MS,bingoSettings,modernCard,cardStatus,bingoPatterns,randomIndex,modernBingoPublic} from '../arcade/bingo-modern.mjs'
import {createMatch,addPlayer,begin,tick,snapshot,gameAction,validSettings,playerLeft} from '../arcade/engine.mjs'
import {roomProgress} from '../arcade/progress.mjs'
function match(settings={},n=2,now=1000){
 const r=createMatch({code:n===1?'SOLO':'ABCDE',settings:{mode:'bingo',...bingoSettings({bingoFormat:30,bingoCaller:'manual',...settings})}})
 for(let i=0;i<n;i++)addPlayer(r,{id:'p'+i,name:'Jugador '+i},now)
 begin(r,now);return r
}
const act=(r,i,a,now)=>gameAction(r,r.players[i],{type:'bingo',roundId:r.bingo.roundId,...a},now)
const draw=(r,now)=>act(r,0,{kind:'draw'},now)
function callAll(r,now=1000){for(let i=0;i<r.bingo.settings.bingoFormat;i++){draw(r,now);now+=2000}return now-2000}
test('formatos y límites de configuración, sin modificar reglas heredadas',()=>{
 assert.deepEqual(validSettings({mode:'bingo'}),{mode:'bingo'})
 assert.deepEqual(validSettings({mode:'bingo',bingoRules:2,bingoFormat:99,bingoCards:9,bingoCaller:'hack',bingoInterval:1,bingoPrize:'cash'}),{mode:'bingo',...bingoSettings()})
 assert.equal(validSettings({mode:'bingo',bingoRules:2,bingoFormat:75,bingoCards:3,bingoInterval:8,bingoPrize:'full'}).bingoCards,3)
 assert.equal(validSettings({mode:'party',bingoRules:2}).bingoRules,undefined)
})
for(const format of [30,75,90])test('cartones estructuralmente válidos y únicos · '+format,()=>{
 const f=BINGO_FORMATS[format]
 for(let i=0;i<1000;i++){
  const card=modernCard(format),all=card.flat().filter(Boolean)
  assert.equal(all.length,f.numbers);assert.equal(new Set(all).size,all.length)
  assert.equal(card.length,f.rows);assert.ok(card.every(row=>row.length===f.cols))
  if(format===75){assert.equal(card[2][2],0);for(let c=0;c<5;c++)assert.ok(card.every(row=>!row[c]||row[c]>15*c&&row[c]<=15*(c+1)))}
  else {assert.ok(card.every(row=>row.filter(Boolean).length===f.perRow));for(let c=0;c<f.cols;c++){
   const col=card.map(r=>r[c]).filter(Boolean);assert.ok(col.length>=1&&col.length<=2);assert.deepEqual(col,[...col].sort((a,b)=>a-b))
   assert.ok(col.every(n=>format===30?n>c*6&&n<=(c+1)*6:n>=(c===0?1:c*10)&&n<=(c===8?90:c*10+9)))
  }}
 }
 const r=match({bingoFormat:format,bingoCards:3},30)
 const keys=Object.values(r.bingo.cards).flat().map(JSON.stringify)
 assert.equal(new Set(keys).size,90)
})
test('azar acotado, cartas y bolsa privadas frente a otros jugadores',()=>{
 for(let i=0;i<1000;i++)assert.ok(randomIndex(90)<90)
 assert.throws(()=>randomIndex(0))
 const r=match({bingoCards:3},3),a=snapshot(r,'p0').bingo,b=snapshot(r,'p1').bingo
 assert.equal(a.cards.length,3);assert.notDeepEqual(a.cards,b.cards)
 assert.equal(a.bag,undefined);assert.equal(Object.hasOwn(a,'manualSeen'),false);assert.ok(Array.isArray(a.marksByCard))
 assert.equal(modernBingoPublic(r,'unknown').cards.length,0)
})
test('sorteo manual autoridad, límite, sin duplicados, sin fuga de bolitas restantes',()=>{
 const r=match()
 assert.throws(()=>act(r,1,{kind:'draw'},1000),/anfitrión/)
 draw(r,1000);assert.throws(()=>draw(r,2999),/dos segundos/)
 for(let now=3000;now<=59000;now+=2000)draw(r,now)
 assert.equal(r.bingo.called.length,30);assert.equal(new Set(r.bingo.called).size,30)
 assert.throws(()=>draw(r,61000),/todas/)
 assert.equal(r.phase,'bingo');tick(r,59000+BINGO_LAST_MS);assert.equal(r.phase,'results');assert.deepEqual(r.bingo.winners,[])
 assert.equal(roomProgress(snapshot(r,'p1')),null)
})
test('sorteo automático respeta ritmo y never catch-up en ráfaga',()=>{
 const r=match({bingoCaller:'auto',bingoInterval:3})
 tick(r,3999);assert.equal(r.bingo.called.length,0)
 tick(r,4000);assert.equal(r.bingo.called.length,1)
 tick(r,30000);assert.equal(r.bingo.called.length,2)
 tick(r,32999);assert.equal(r.bingo.called.length,2)
 tick(r,33000);assert.equal(r.bingo.called.length,3)
 assert.throws(()=>draw(r,34000),/automático/)
})
test('marca idempotente, número real y cartón privado, rechaza datos manipulados y ronda vieja',()=>{
 const r=match({bingoCards:2}),n=r.bingo.cards.p0[1].flat().find(Boolean)
 const before=r.bingo.bag.indexOf(n);[r.bingo.bag[before],r.bingo.bag[29]]=[r.bingo.bag[29],r.bingo.bag[before]]
 assert.throws(()=>act(r,0,{kind:'mark',card:1,number:n,marked:true},1000),/ya salió/)
 draw(r,1000)
 act(r,0,{kind:'mark',card:1,number:n,marked:true},1100);const seq=r.bingo.seq
 act(r,0,{kind:'mark',card:1,number:n,marked:true},1200);assert.equal(r.bingo.seq,seq)
 assert.deepEqual(r.bingo.marks.p0[1],[n]);assert.deepEqual(r.bingo.marks.p0[0],[])
 assert.throws(()=>act(r,0,{kind:'mark',card:2,number:n,marked:true},1200),/Cartón/)
 assert.throws(()=>act(r,0,{kind:'mark',card:1,number:String(n),marked:true},1200),/número/)
 assert.throws(()=>act(r,0,{roundId:'pasada',kind:'mark',card:1,number:n,marked:false},1200),/cambió/)
 act(r,0,{kind:'mark',card:1,number:n,marked:false},1300);assert.deepEqual(r.bingo.marks.p0[1],[])
})
test('75 líneas horizontales, verticales, diagonales y comodín; 90 y 30 solo filas',()=>{
 const card=modernCard(75),patterns=bingoPatterns(card,75);assert.equal(patterns.length,12)
 for(const line of patterns){assert.equal(cardStatus(card,line,line,75).line,true);assert.equal(cardStatus(card,line,line.slice(1),75).line,false)}
 for(const f of [30,90])assert.equal(bingoPatterns(modernCard(f),f).length,3)
})
test('marca asistida no participa hasta reclamar un premio; desactivar permite marcar manualmente',()=>{
 const r=match(),n=r.bingo.cards.p1[0].flat().find(Boolean),i=r.bingo.bag.indexOf(n);[r.bingo.bag[i],r.bingo.bag[29]]=[r.bingo.bag[29],r.bingo.bag[i]]
 act(r,1,{kind:'auto',enabled:true},1000);draw(r,1000)
 assert.deepEqual(r.bingo.marks.p1[0],[n]);assert.equal(roomProgress(snapshot(r,'p1')),null)
 assert.throws(()=>act(r,1,{kind:'mark',card:0,number:n,marked:false},1000),/Desactiva/)
 act(r,1,{kind:'auto',enabled:false},1000);act(r,1,{kind:'mark',card:0,number:n,marked:false},1000);assert.deepEqual(r.bingo.marks.p1[0],[])
})
test('reclamaciones verificadas, empates, premio de línea y cartón sin doble pago',()=>{
 const r=match()
 assert.throws(()=>act(r,0,{kind:'line',card:0},1000),/faltan/)
 assert.throws(()=>act(r,0,{kind:'bingo',card:0},1000),/faltan/)
 const now=callAll(r)
 for(let p=0;p<2;p++)act(r,p,{kind:'auto',enabled:true},now)
 act(r,0,{kind:'line',card:0},now+10);act(r,0,{kind:'line',card:0},now+11)
 act(r,1,{kind:'line',card:0},now+1000)
 assert.equal(r.players[0].score,0);assert.equal(r.bingo.claim.ids.length,2)
 tick(r,now+10+BINGO_TIE_MS);assert.deepEqual(r.players.map(p=>p.score),[300,300])
 assert.deepEqual(r.bingo.lineWinners,['p0','p1'])
 assert.throws(()=>act(r,0,{kind:'line',card:0},now+2000),/No queda/)
 act(r,0,{kind:'bingo',card:0},now+2001);act(r,1,{kind:'bingo',card:0},now+2300)
 tick(r,now+2001+BINGO_TIE_MS)
 assert.equal(r.phase,'results');assert.deepEqual(r.players.map(p=>p.score),[1300,1300])
 assert.equal(roomProgress(snapshot(r,'p1')).win,true);assert.equal(r.history.length,1)
 assert.throws(()=>act(r,1,{kind:'bingo',card:0},now+8000),/activa/)
})
test('solo cartón completo, y victoria individual no competitiva',()=>{
 const r=match({bingoPrize:'full'},1);const now=callAll(r)
 act(r,0,{kind:'auto',enabled:true},now)
 assert.throws(()=>act(r,0,{kind:'line',card:0},now),/No queda/)
 act(r,0,{kind:'bingo',card:0},now);tick(r,now+BINGO_TIE_MS)
 const progress=roomProgress(snapshot(r,'p0'));assert.equal(progress.score,1000);assert.equal(progress.completed,true);assert.equal(progress.win,null)
})
test('pausa grupal congela bolitas, reclamación y expiración',()=>{
 const r=match({bingoCaller:'auto',bingoInterval:3})
 tick(r,4000);const before=r.bingo.nextDrawAt
 gameAction(r,r.players[0],{type:'pause'},4400);tick(r,50000);assert.equal(r.bingo.called.length,1)
 assert.throws(()=>act(r,0,{kind:'auto',enabled:true},50000),/pausada/)
 gameAction(r,r.players[0],{type:'resume'},50000);tick(r,52999);assert.equal(r.bingo.called.length,1)
 tick(r,53000);assert.equal(r.bingo.nextDrawAt,before+48600);tick(r,55600);assert.equal(r.bingo.called.length,2)
 const m=match();const now=callAll(m);act(m,0,{kind:'auto',enabled:true},now);act(m,0,{kind:'bingo',card:0},now)
 gameAction(m,m.players[0],{type:'pause'},now+100);tick(m,now+20000);assert.equal(m.phase,'bingo')
 gameAction(m,m.players[0],{type:'resume'},now+20000);tick(m,now+23000);assert.equal(m.phase,'bingo')
 tick(m,now+24700);assert.equal(m.phase,'results')
})
test('anfitrión cambia y reclamación retirada no produce ganador ficticio',()=>{
 const r=match({},3),now=callAll(r);act(r,1,{kind:'auto',enabled:true},now);act(r,1,{kind:'bingo',card:0},now)
 r.players=r.players.filter(p=>p.id!=='p1');playerLeft(r,now+50);tick(r,now+BINGO_TIE_MS)
 assert.equal(r.phase,'bingo');assert.equal(r.bingo.winner,null);assert.equal(r.bingo.claim,null)
 const m=match();m.hostId='p1';assert.throws(()=>draw(m,1000),/anfitrión/);act(m,1,{kind:'draw'},1000);assert.equal(m.bingo.called.length,1)
})
test('nuevo cartón, nuevo identificador de partida y ninguna acción vieja',()=>{
 const r=match({},1),old=r.bingo.roundId,now=callAll(r);tick(r,now+BINGO_LAST_MS)
 begin(r,now+BINGO_LAST_MS+1);assert.notEqual(r.bingo.roundId,old);assert.equal(r.bingo.called.length,0);assert.equal(r.players[0].score,0)
 assert.throws(()=>act(r,0,{kind:'draw',roundId:old},now+BINGO_LAST_MS+1),/cambió/)
})

import {normalizeBingoStats,bingoStatsOf,bingoAbandonState,bingoAchievementMedals} from '../arcade/bingo-progress.mjs'
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs'
import {mergeCloudRows} from '../arcade/cloud-profile.mjs'
import {gameMedalsSection} from '../arcade/leaderboard.mjs'
import {progressGameMedals} from '../arcade/levels.mjs'
test('CPU local marca solo números llamados de sus propios cartones y puede ganar',()=>{
 for(const difficulty of ['easy','normal','hard'])for(const format of [30,75,90]){
  const r=createMatch({code:'SOLO',settings:{mode:'bingo',...bingoSettings({bingoFormat:format,bingoCaller:'auto',bingoInterval:3,bingoDifficulty:difficulty,bingoRivals:2})}})
  addPlayer(r,{id:'human',name:'Humano'},0)
  for(let i=0;i<2;i++){const p=addPlayer(r,{id:'bot'+i,name:'Máquina '+i},0);p.bingoCPU=true}
  begin(r,0)
  for(let now=0;now<1000000&&r.phase==='bingo';now+=100){
   tick(r,now)
   for(const id of ['bot0','bot1'])for(const n of r.bingo.marks[id][0]){assert.ok(r.bingo.called.includes(n));assert.ok(r.bingo.cards[id][0].flat().includes(n))}
  }
  assert.equal(r.phase,'results');assert.ok(r.bingo.winners.length);assert.ok(r.bingo.winners.every(id=>id.startsWith('bot')));assert.equal(r.players[0].score,0)
  assert.equal(roomProgress(snapshot(r,'human')),null)
 }
})
test('CPU nunca entra como rival ficticio en sala online',()=>{
 const r=createMatch({code:'ABCDE',settings:{mode:'bingo',...bingoSettings({bingoRivals:3})}})
 const p=addPlayer(r,{id:'p0',name:'P0'},0);p.bingoCPU=true;addPlayer(r,{id:'p1',name:'P1'},0);begin(r,0)
 assert.deepEqual(r.bingo.botTimers,{})
})
test('marca propia cuenta una sola vez aunque se alterne y se bloquea al reclamar',()=>{
 const r=match({},1);const now=callAll(r);const n=r.bingo.cards.p0[0].flat().find(Boolean)
 for(let i=0;i<8;i++){act(r,0,{kind:'mark',card:0,number:n,marked:true},now);act(r,0,{kind:'mark',card:0,number:n,marked:false},now)}
 assert.equal(r.bingo.manual.p0,1)
 for(const n of r.bingo.cards.p0[0].flat().filter(Boolean))act(r,0,{kind:'mark',card:0,number:n,marked:true},now)
 act(r,0,{kind:'bingo',card:0},now);assert.throws(()=>act(r,0,{kind:'mark',card:0,number:n,marked:false},now+100),/premio/)
 tick(r,now+BINGO_TIE_MS);assert.equal(bingoStatsOf(snapshot(r,'p0')).manual,9)
})
test('progreso normalizado, premio real, medallas y agregados sin filtrar datos de cartones',()=>{
 const r=match({bingoCards:3});const now=callAll(r)
 act(r,1,{kind:'auto',enabled:true},now);act(r,1,{kind:'line',card:0},now+100)
 tick(r,now+100+BINGO_TIE_MS)
 act(r,1,{kind:'bingo',card:1},now+2000);const partial=roomProgress(snapshot(r,'p1'),Date.now()-100)
 tick(r,now+2000+BINGO_TIE_MS);const final=roomProgress(snapshot(r,'p1'),Date.now())
 assert.ok(final.bingoStats);assert.equal(final.score,1300);assert.equal(final.win,true)
 assert.equal(normalizeBingoStats({...final.bingoStats,best:1}),null)
 assert.equal(normalizeBingoStats({...final.bingoStats,manual:100}),null)
 assert.equal(normalizeBingoStats({...final.bingoStats,claimed:'yes'}),null)
 const rows=mergeProfileRows([partial],[{...final,score:999999,win:false}],Date.now())
 assert.equal(rows[0].score,1300);assert.equal(rows[0].win,true)
 const stale=mergeProfileRows(rows,[partial],Date.now());assert.equal(stale[0].score,1300)
 const merged=mergeCloudRows([partial],rows);assert.equal(merged[0].bingoStats.full,true);assert.equal(merged[0].completed,true)
 const summary=profileSummary(rows,true).bestGames[0];assert.equal(summary.bingoFull,1);assert.equal(summary.bingoLines,1)
 assert.equal(summary.bingoFormats,undefined);assert.equal(summary.bingoFormatCount,1)
 assert.ok(bingoAchievementMedals(summary).some(m=>m.name==='Cartón completo'))
 assert.match(gameMedalsSection(progressGameMedals(rows)),/Logros de Bingo/)
 for(const field of ['marksByCard','calledNumbers','bag','cards'])assert.ok(!Object.hasOwn(rows[0].bingoStats,field)||field==='cards'&&typeof rows[0].bingoStats.cards==='number')
})
test('salida preserva participación sin generar partida terminada ni victoria',()=>{
 const r=match();draw(r,1000);const state=snapshot(r,'p0',1000),abandoned=bingoAbandonState(state),row=roomProgress(abandoned)
 assert.equal(row.completed,false);assert.equal(row.win,null);assert.equal(row.bingoStats.reason,'left');assert.equal(row.score,0)
 assert.equal(bingoAbandonState(snapshot(r,'p1')),null)
})
test('la portada original y la máquina están presentes',async()=>{
 const {readFileSync}=await import('node:fs');for(const f of ['arcade/media/bingo.webp','arcade/media/bingo-machine.webp']){const bytes=readFileSync(f);assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.ok(bytes.length<140000)}
})

import {bingoNumberWord,bingoLetter} from '../arcade/bingo-modern.mjs'
test('lectura educativa en español: 90 palabras distintas, acentos y letra americana correcta',()=>{
 const words=Array.from({length:90},(_,i)=>bingoNumberWord(i+1));assert.equal(new Set(words).size,90)
 assert.deepEqual([16,22,23,26,31,65,90].map(bingoNumberWord),['dieciséis','veintidós','veintitrés','veintiséis','treinta y uno','sesenta y cinco','noventa'])
 assert.equal(bingoNumberWord(0),'');assert.equal(bingoNumberWord(91),'')
 for(let i=1;i<=75;i++)assert.equal(bingoLetter(i),'BINGO'[Math.floor((i-1)/15)])
 assert.equal(bingoLetter(76),'')
})

test('rejection sampling evita sesgo y nunca vuelve a usar una bolita',t=>{
 const draws=[0xffffffff,0xfffffffe,89],mock=t.mock.method(globalThis.crypto,'getRandomValues',a=>{a[0]=draws.shift();return a})
 try{assert.equal(randomIndex(90),89);assert.equal(draws.length,0)}finally{mock.mock.restore()}
})
test('mismo sorteo: frontera de empate inclusiva antes de 1800 ms, rechaza el siguiente instante',()=>{
 const r=match({},3),now=callAll(r)
 for(let p=0;p<3;p++)act(r,p,{kind:'auto',enabled:true},now)
 act(r,0,{kind:'bingo',card:0},now)
 act(r,1,{kind:'bingo',card:0},now+BINGO_TIE_MS-1)
 assert.throws(()=>act(r,2,{kind:'bingo',card:0},now+BINGO_TIE_MS),/Terminó/)
 assert.deepEqual(r.bingo.winners,['p0','p1']);assert.deepEqual(r.players.map(p=>p.score),[1000,1000,0])
})
test('una reclamación válida de última bolita conserva su ventana aunque cierre el reloj',()=>{
 const r=match(),now=callAll(r)
 act(r,0,{kind:'auto',enabled:true},now);const end=now+BINGO_LAST_MS
 act(r,0,{kind:'bingo',card:0},end-1);tick(r,end)
 assert.equal(r.phase,'bingo');tick(r,end-1+BINGO_TIE_MS)
 assert.equal(r.phase,'results');assert.deepEqual(r.bingo.winners,['p0'])
})
test('30 participantes por tres cartones: 90 cartones privados y 30 reclamaciones atómicas por formato',()=>{
 for(const f of [30,75,90]){
  const r=match({bingoFormat:f,bingoCards:3},30),now=callAll(r)
  for(let p=0;p<30;p++){act(r,p,{kind:'auto',enabled:true},now);const b=snapshot(r,'p'+p).bingo;assert.equal(b.cards.length,3);assert.ok(b.marksByCard.every(m=>m.length===BINGO_FORMATS[f].numbers));assert.equal(b.bag,undefined)}
  for(let p=0;p<30;p++)act(r,p,{kind:'line',card:p%3},now+p*10)
  tick(r,now+BINGO_TIE_MS);assert.equal(r.bingo.lineWinners.length,30)
  for(let p=0;p<30;p++)act(r,p,{kind:'bingo',card:p%3},now+BINGO_TIE_MS+1+p*10)
  tick(r,now+2*BINGO_TIE_MS+1);assert.equal(r.bingo.winners.length,30);assert.ok(r.players.every(p=>p.score===1300))
 }
})
test('cliente antiguo recibe aviso de actualización sin alterar el sorteo moderno',()=>{
 const r=match();assert.throws(()=>gameAction(r,r.players[0],{type:'bingo',kind:'draw'},1000),/Actualiza GameQuiz/)
 assert.equal(r.bingo.called.length,0);assert.equal(r.bingo.seq,0)
})
test('mesa online sin rival presente no otorga una victoria competitiva ficticia',()=>{
 for(const absent of [false,true]){
  const r=createMatch({code:'ABCDE',settings:{mode:'bingo',...bingoSettings({bingoFormat:30,bingoCaller:'manual'})}})
  addPlayer(r,{id:'p0',name:'Anfitrión'},1000)
  if(absent)addPlayer(r,{id:'p1',name:'Rival'},1000)
  begin(r,1000);const now=callAll(r)
  if(absent){r.players=r.players.filter(p=>p.id!=='p1');playerLeft(r,now)}
  act(r,0,{kind:'auto',enabled:true},now);act(r,0,{kind:'bingo',card:0},now);tick(r,now+BINGO_TIE_MS)
  const row=roomProgress(snapshot(r,'p0'));assert.equal(row.bingoStats.competitive,false);assert.equal(row.score,1000);assert.equal(row.win,null);assert.equal(row.completed,true)
 }
})
test('el resultado competitivo y nombres confirmados no cambian si alguien sale tras el cierre',()=>{
 const r=match(),now=callAll(r);for(let p=0;p<2;p++)act(r,p,{kind:'auto',enabled:true},now)
 act(r,1,{kind:'line',card:0},now);tick(r,now+BINGO_TIE_MS)
 act(r,0,{kind:'bingo',card:0},now+2000);act(r,1,{kind:'bingo',card:0},now+2100);tick(r,now+2000+BINGO_TIE_MS)
 assert.equal(roomProgress(snapshot(r,'p0')).win,true)
 r.players=r.players.filter(p=>p.id!=='p1');playerLeft(r,now+4000);const s=snapshot(r,'p0')
 assert.equal(roomProgress(s).win,true);assert.deepEqual(s.bingo.lineNames,['Jugador 1']);assert.deepEqual(s.bingo.winnerNames,['Jugador 0','Jugador 1'])
})
test('controles de formato, sorteador y CPU vuelven a calcular visibilidad al cambiar',async()=>{
 const {readFileSync}=await import('node:fs'),app=readFileSync('arcade/app.mjs','utf8')
 assert.match(app,/for\(const field of \['bingoFormat','bingoCards','bingoCaller','bingoInterval','bingoPrize','bingoRivals','bingoDifficulty'\]\)form\.querySelector/)
 assert.ok(app.includes("bingoInterval:mode==='bingo'&&form.querySelector('[name=bingoCaller]').value==='auto'"))
 assert.ok(app.includes("+form.querySelector('[name=bingoRivals]').value>0"))
})
