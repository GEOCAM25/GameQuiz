import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bachCheck,bachNormalize,bachExamples,bachVocabularySize,bachLetterCoverage,BACH_LETTERS,BACH_DEFAULT_OMIT,modernBachSettings,startModernBach} from '../arcade/bach-modern.mjs'
import {createMatch,addPlayer,begin,snapshot,gameAction,tick,nextRound,validSettings,playerLeft} from '../arcade/engine.mjs'
function match(n=2,settings={},letter='C',now=1000){
 const room=createMatch({code:n===1?'SOLO':'ABCDE',settings:{mode:'bachillerato',...modernBachSettings({bachRounds:3,...settings,omitLetters:BACH_LETTERS.filter(l=>l!==letter)})}})
 for(let i=0;i<n;i++)addPlayer(room,{id:'p'+i,name:'Jugador '+i},now)
 begin(room,now);return room
}
const act=(r,i,a,now)=>gameAction(r,r.players[i],{type:'bach',roundId:r.rounds[r.index]?.id,...a},now)
const draw=(r,now=1000)=>act(r,0,{kind:'draw'},now)
const values=letter=>Array.from({length:6},(_,i)=>bachExamples(i,letter,1)[0])
const payload=(v,revision=1,kind='submit',noSe=Array(6).fill(false))=>({kind,values:v,noSe,revision})

test('seis categorías con cobertura real, 6988 términos aproximados, Ñ no se sortea si no hay cobertura',()=>{
 const counts=bachVocabularySize();assert.equal(counts.length,6);assert.ok(counts.reduce((a,b)=>a+b,0)>=6900)
 for(const l of BACH_LETTERS.filter(l=>!BACH_DEFAULT_OMIT.includes(l))){assert.ok(bachLetterCoverage(l).every(n=>n>=5),l)}
 assert.ok(modernBachSettings({omitLetters:[]}).omitLetters.includes('Ñ'))
 assert.deepEqual(validSettings({mode:'bachillerato'}),{mode:'bachillerato'})
 const cfg=validSettings({mode:'bachillerato',bachRules:2,bachSeconds:120,bachGrace:15,bachRounds:8,bachReview:'auto',omitLetters:[]})
 assert.equal(cfg.bachRounds,8);assert.equal(cfg.bachSeconds,120);assert.ok(cfg.omitLetters.includes('Ñ'))
 assert.equal(modernBachSettings({bachRounds:900,bachSeconds:1,bachGrace:999,bachReview:'accept'}).bachRounds,5)
})
test('normalización robusta de ñ y acentos, marcas con guiones y títulos numéricos chilenos',()=>{
 assert.equal(bachNormalize('  N\u0303UÑOA '),'ñuñoa')
 assert.equal(bachNormalize(' CÓCA–COLA '),'coca cola')
 for(const [i,v,l] of [[0,'Ricardo Soto','R'],[1,'Ñuñoa','Ñ'],[1,'San José de Maipo','S'],[1,'Pirque','P'],[2,'plátano','P'],[2,'palta','P'],[3,'Azul Marino','A'],[3,'silla','S'],[4,'perro','P'],[5,'Coca-Cola','C'],[5,'Soprole','S'],[5,'31 minutos','T'],[5,'24 horas','V']])assert.equal(bachCheck(i,v,l).status,'known',v)
 assert.equal(bachCheck(5,'31 minutos','M').status,'invalid')
 assert.equal(bachCheck(3,'ssssssss','S').status,'invalid')
 assert.equal(bachCheck(2,'Fruta inventada xyz','F').status,'unknown')
 assert.equal(bachCheck(4,'','G').status,'empty')
 assert.equal(bachCheck(9,'C','C').status,'invalid')
})
test('plural y puntuación canónicos evitan respuestas repetidas sin aproximación falsa',()=>{
 assert.equal(bachCheck(4,'perro','P').key,bachCheck(4,'perros','P').key)
 assert.equal(bachCheck(3,'silla','S').key,bachCheck(3,'sillas','S').key)
 assert.equal(bachCheck(5,'Coca Cola','C').key,bachCheck(5,'COCA-COLA','C').key)
 assert.equal(bachCheck(5,'Cocacola','C').key,bachCheck(5,'Coca Cola','C').key)
 assert.equal(bachCheck(3,'silya','S').status,'unknown')
})
test('letra oculta hasta que el anfitrión pulsa y reloj configurable empieza entonces',()=>{
 const r=match(2,{bachSeconds:90,bachRounds:8},'S')
 assert.equal(r.phase,'bach-ready');assert.equal(r.rounds.length,8);assert.equal(snapshot(r,'p1').bach.letter,undefined)
 assert.throws(()=>act(r,1,{kind:'draw'},1000),/anfitrión/)
 draw(r,8000);assert.equal(r.phase,'bach-writing');assert.equal(r.deadline,98000);assert.equal(snapshot(r,'p1').bach.letter,'S')
})
test('STOP requiere seis palabras reconocidas, respeta gracia y no acepta una revisión vieja',()=>{
 const r=match(2,{bachSeconds:60,bachGrace:5},'C');draw(r)
 const v=values('C'),bad=v.slice();bad[3]='Cosa inexistente qwerty'
 assert.throws(()=>act(r,0,payload(bad,1,'stop'),2000),/reconocidas/)
 assert.equal(r.bach.drafts.p0.revision,0)
 act(r,0,payload(v,2,'draft'),2000)
 assert.throws(()=>act(r,0,payload(v,1,'stop'),2500),/anterior/)
 act(r,0,payload(v,3,'stop'),4000)
 assert.equal(r.bach.stopBy,'p0');assert.equal(r.deadline,9000)
 assert.throws(()=>act(r,0,payload(v,4,'draft'),4100),/entregaste/)
 act(r,1,payload(v,1,'draft'),6000);tick(r,9000)
 assert.equal(r.phase,'bach-score');assert.equal(r.players[0].score,300);assert.equal(r.players[1].score,300)
})
test('respuestas privadas mientras se escribe, solo conteos públicos, datos inválidos rechazados',()=>{
 const r=match();draw(r);const v=values('C');act(r,0,payload(v,1,'draft'),2000)
 const s=snapshot(r,'p1',2000).bach
 assert.equal(s.drafts,undefined);assert.equal(s.reviews,undefined);assert.equal(s.examples,undefined);assert.equal(s.mine.values[0],'')
 assert.equal(s.progress.find(p=>p.id==='p0').count,6)
 assert.throws(()=>act(r,0,{...payload(v,2,'draft'),values:[{}]},2200),/inválidos/)
 assert.throws(()=>act(r,0,{...payload(v,2,'draft'),revision:1e9},2200),/inválidos/)
 assert.throws(()=>act(r,0,{...payload(v,2,'draft'),noSe:['false',false,false,false,false,false]},2200),/inválidos/)
})
test('entrega parcial individual termina sin esperar reloj y explica desconocidas sin puntos',()=>{
 const r=match(1,{},'C');draw(r);const v=values('C');v[1]='Ciudad inventada 123';v[2]='';v[4]='Delfín'
 act(r,0,payload(v,1,'submit'),4000)
 assert.equal(r.phase,'bach-score');const cells=r.bach.scoreRows[0].cells
 assert.equal(cells[1].status,'unknown');assert.equal(cells[1].points,0);assert.equal(cells[2].status,'empty');assert.equal(cells[4].status,'invalid')
 assert.equal(r.bach.scoreRows[0].stats.known,3);assert.equal(r.players[0].score,300)
 assert.ok(snapshot(r,'p0').bach.examples[1].length)
})
test('revision grupal: desconocida requiere mayoría afirmativa, abstención no aprueba',()=>{
 const r=match(3,{},'C');draw(r);const base=values('C'),v=base.slice();v[3]='Cosa local inventada';v[5]='Canal experimental ficticio'
 act(r,0,payload(v),4000);act(r,1,payload(base),4200);act(r,2,payload(base),4400);assert.equal(r.phase,'bach-review')
 assert.throws(()=>act(r,0,{kind:'vote',column:3,player:'p0',valid:true},4500),/inválido/)
 assert.throws(()=>act(r,1,{kind:'vote',column:0,player:'p0',valid:false},4500),/no encontradas/)
 act(r,1,{kind:'vote',column:3,player:'p0',valid:true},4600)
 act(r,2,{kind:'vote',column:3,player:'p0',valid:true},4700)
 act(r,1,{kind:'vote',column:5,player:'p0',valid:true},4800)
 const own=snapshot(r,'p1').bach;assert.equal(own.reviews.p0[3].yes,2);assert.equal(own.reviews.p0[3].mineVote,true);assert.equal(own.votes,undefined)
 for(let i=0;i<3;i++)act(r,i,{kind:'reviewed'},5000+i)
 tick(r,5100);assert.equal(r.phase,'bach-score');const cells=r.bach.scoreRows[0].cells
 assert.equal(cells[3].accepted,true);assert.equal(cells[5].accepted,false);assert.equal(cells[5].points,0)
})
test('modo solo diccionario, incluso tres jugadores, omite revisión grupal y no acepta desconocidas',()=>{
 const r=match(3,{bachReview:'auto'},'C');draw(r);const v=values('C');v[3]='Cosa local inventada'
 for(let i=0;i<3;i++)act(r,i,payload(v),4000+i)
 assert.equal(r.phase,'bach-score');assert.equal(r.bach.scoreRows[0].cells[3].accepted,false)
})
test('duplicadas canónicas, +10 solo en categoría con otra omisión, no se inventan respuestas',()=>{
 const r=match(3,{},'P');draw(r);const a=values('P'),b=a.slice(),c=a.slice();a[4]='Perro';b[4]='perros';c[4]=''
 for(let i=0;i<3;i++)act(r,i,payload([a,b,c][i]),4000+i)
 assert.equal(r.phase,'bach-score');assert.equal(r.bach.scoreRows[0].cells[4].points,60);assert.equal(r.bach.scoreRows[1].cells[4].points,60);assert.equal(r.bach.scoreRows[2].cells[4].points,0)
})
test('pausa grupal y resume congelan reloj de escritura y revisión',()=>{
 const r=match(2,{bachSeconds:45},'C');draw(r,1000)
 gameAction(r,r.players[1],{type:'pause'},2000);tick(r,20000);assert.equal(r.phase,'bach-writing')
 assert.throws(()=>act(r,0,payload(values('C'),1,'draft'),20000),/pausada/)
 gameAction(r,r.players[1],{type:'resume'},20000);tick(r,23000)
 assert.equal(r.deadline,67000)
 const v=values('C');v[3]='Cosa local inventada';act(r,0,payload(v),24000);act(r,1,payload(v),24100);assert.equal(r.phase,'bach-review')
 gameAction(r,r.players[0],{type:'pause'},25000);const end=r.bach.reviewDeadline
 gameAction(r,r.players[0],{type:'resume'},30000);tick(r,33000);assert.equal(r.bach.reviewDeadline,end+8000)
})
test('letra no se repite hasta agotar bolsa configurada y cada ronda rechaza acciones viejas',()=>{
 const r=match(1,{},'C');r.settings.omitLetters=BACH_LETTERS.filter(l=>!['C','S','P'].includes(l))
 const letters=[]
 for(let i=0;i<3;i++){draw(r,1000+i*10000);letters.push(r.bach.letter);const old=r.rounds[r.index].id;act(r,0,payload(values(r.bach.letter)),4000+i*10000);assert.equal(r.phase,'bach-score');nextRound(r,5000+i*10000);if(i<2)assert.throws(()=>gameAction(r,r.players[0],{type:'bach',kind:'draw',roundId:old},6000+i*10000),/anfitrión/)}
 assert.equal(new Set(letters).size,3);assert.equal(r.phase,'results')
})
test('salir antes de revisión no expone borradores al grupo y sigue la partida',()=>{
 const r=match(3,{},'C');draw(r);const v=values('C');v[3]='Cosa local inventada'
 act(r,0,payload(v),4000);act(r,1,payload(v),4100);act(r,2,payload(v,1,'draft'),4200)
 r.players=r.players.filter(p=>p.id!=='p2');playerLeft(r,4300)
 assert.equal(r.phase,'bach-review');assert.equal(snapshot(r,'p0').bach.drafts.p2,undefined)
})

import {roomProgress} from '../arcade/progress.mjs'
import {normalizeBachStats,bachStatsOf,bachAchievementMedals} from '../arcade/bach-progress.mjs'
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs'
import {mergeCloudRows} from '../arcade/cloud-profile.mjs'
import {progressGameMedals} from '../arcade/levels.mjs'
import {gameMedalsSection} from '../arcade/leaderboard.mjs'
function finishGame(n=1){
 const r=match(n,{},'C')
 r.settings.omitLetters=BACH_LETTERS.filter(l=>!['C','S','P'].includes(l))
 for(let i=0;i<3;i++){draw(r,1000+i*10000);const v=values(r.bach.letter);for(let p=0;p<n;p++)act(r,p,payload(v),4000+i*10000+p);assert.equal(r.phase,'bach-score');nextRound(r,5000+i*10000)}
 return r
}
test('progreso personal completo, categorías sin palabras privadas, empate justo y medallas',()=>{
 const r=finishGame(),s=snapshot(r,'p0'),row=roomProgress(s)
 assert.equal(row.score,1800);assert.equal(row.correct,18);assert.equal(row.completed,true);assert.equal(row.win,null);assert.equal(row.bachStats.perfect,3)
 assert.equal(row.bachStats.rounds[0].mask,63);assert.ok(!JSON.stringify(row.bachStats).includes(s.history[0].mine.value))
 assert.equal(normalizeBachStats({...row.bachStats,rounds:[{...row.bachStats.rounds[0],mask:0},...row.bachStats.rounds.slice(1)]}),null)
 const saved=mergeProfileRows([],[{...row,score:999999,win:true}],Date.now());assert.equal(saved[0].score,1800);assert.equal(saved[0].win,null)
 const summary=profileSummary(saved,true).bestGames[0];assert.equal(summary.bachKnown,18);assert.deepEqual(summary.bachCategories,[3,3,3,3,3,3]);assert.equal(summary.bachLetters,undefined)
 assert.ok(bachAchievementMedals(summary).some(m=>m.name==='Seis de seis'));assert.match(gameMedalsSection(progressGameMedals(saved)),/Logros de Bachillerato/)
 assert.equal(mergeCloudRows([row],saved)[0].score,1800)
 const online=finishGame(2);assert.equal(snapshot(online,'p0').bach.outcome.tied,true);assert.equal(roomProgress(snapshot(online,'p0')).win,null)
})
test('partida sin participación real no crea progreso, ni cuando todos están AFK',()=>{
 const r=match();for(let i=0;i<3;i++){draw(r,1000+i*100000);tick(r,1000+i*100000+60000);nextRound(r,1000+i*100000+60001)}
 assert.equal(r.phase,'results');assert.equal(roomProgress(snapshot(r,'p0')),null);assert.equal(snapshot(r,'p0').bach.outcome.winners.length,0)
})
test('rondas extra preservan progreso final anterior hasta nuevo cierre y recalculan marcador',()=>{
 const r=finishGame(),prior=roomProgress(snapshot(r,'p0'))
 gameAction(r,r.players[0],{type:'bachExtend'},40000);assert.equal(r.total,undefined);assert.equal(r.rounds.length,6);assert.equal(r.phase,'bach-ready')
 assert.equal(roomProgress(snapshot(r,'p0')),null)
 for(let i=3;i<6;i++){draw(r,40000+i*10000);act(r,0,payload(values(r.bach.letter)),43000+i*10000);nextRound(r,44000+i*10000)}
 const final=roomProgress(snapshot(r,'p0'));assert.equal(final.id,prior.id);assert.equal(final.score,3600);assert.equal(final.total,6);assert.ok(final.revision>prior.revision)
 const rows=mergeProfileRows([prior],[final],Date.now());assert.equal(rows.length,1);assert.equal(rows[0].score,3600)
})

test('palabras chilenas añadidas tras revisión y nombres compuestos legítimos',()=>{
 for(const [v,l] of [['aguayo','A'],['ampolleta','A'],['guatero','G'],['frazada','F'],['chupalla','C'],['pelela','P']])assert.equal(bachCheck(3,v,l).status,'known',v)
 assert.equal(bachCheck(0,'María José','M').status,'known')
})
test('conserva seis categorías y configuraciones dinámicas en la UI; borradores no viajan al perfil',async()=>{
 const {readFileSync}=await import('node:fs'),app=readFileSync('arcade/app.mjs','utf8'),view=readFileSync('arcade/bach-remaster-view.mjs','utf8')
 assert.match(app,/for\(const field of \['bachRounds','bachSeconds','bachGrace','bachReview','bachReviewSeconds'\]\)/)
 assert.match(view,/if\(kind==='draft'&&remaining\(\)>1&&Date\.now\(\)-lastSendAt<450\)/)
 assert.match(view,/sessionStorage\.removeItem\(draftKey\)/)
})
test('los nombres de ganadores permanecen aunque un rival salga después de resultados',()=>{
 const r=finishGame(2),before=snapshot(r,'p0').bach.outcome
 r.players=r.players.filter(p=>p.id!=='p1');playerLeft(r,90000)
 const after=snapshot(r,'p0').bach.outcome
 assert.deepEqual(after,before);assert.equal(roomProgress(snapshot(r,'p0')).win,null)
})
test('mesa de 30 participantes con 180 respuestas privadas y puntuación coherente',()=>{
 const r=match(30,{},'C');draw(r)
 const v=values('C')
 for(let i=0;i<30;i++)act(r,i,payload(v,1,'draft'),2000+i)
 const writing=snapshot(r,'p0').bach;assert.equal(writing.drafts,undefined);assert.equal(writing.progress.length,30)
 for(let i=0;i<30;i++)act(r,i,payload(v,2,'submit'),4000+i)
 assert.equal(r.phase,'bach-score');assert.equal(r.bach.scoreRows.length,30);assert.ok(r.players.every(p=>p.score===300));assert.ok(r.bach.scoreRows.every(row=>row.stats.duplicates===6))
})
test('todas las letras habilitadas tienen ejemplos reconocidos y ninguna pista se revela al escribir',()=>{
 const cfg=modernBachSettings({omitLetters:[]})
 for(const l of BACH_LETTERS.filter(l=>!cfg.omitLetters.includes(l)))for(let i=0;i<6;i++){const e=bachExamples(i,l,4);assert.ok(e.length>0,l+' '+i);for(const word of e)assert.equal(bachCheck(i,word,l).status,'known',word)}
 const r=match();draw(r);assert.equal(snapshot(r,'p0').bach.examples,undefined)
})
test('salas heredadas de Bachillerato conservan sus cinco rondas, voto manual y minuto',()=>{
 const r=createMatch({code:'ABCDE',settings:{mode:'bachillerato',omitLetters:BACH_LETTERS.filter(l=>l!=='C')}})
 addPlayer(r,{id:'p0',name:'A'},1000);addPlayer(r,{id:'p1',name:'B'},1000);begin(r,1000)
 assert.equal(r.rounds.length,5);assert.equal(snapshot(r,'p0').bach.rules,undefined);draw(r,1000);assert.equal(r.deadline,61000);assert.equal(r.bach.rules,undefined)
 const v=['Carlos','Chile','Cereza','Cosa no listada','Caballo','Canal no listado'];act(r,0,payload(v,1,'draft'),2000);act(r,1,payload(v,1,'draft'),2000);tick(r,61000);assert.equal(r.phase,'bach-review')
 act(r,0,{kind:'reviewed'},62000);act(r,1,{kind:'reviewed'},62001);act(r,0,{kind:'finish'},62002);assert.equal(r.phase,'bach-score')
})
