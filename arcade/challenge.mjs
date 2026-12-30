import {MODES} from './catalog.mjs'
import {isRush} from './rush-meta.mjs'
import {validSettings} from './engine.mjs'
import {esc} from './ui.mjs'
import {cleanShareURL,sharePayload} from './share.mjs'
const timed=['motor','golf','race']
const seeded=['fruit','tower','odd','cross','blind','trivia','numbers','words','memory','stroop','sequence','balance','reaction','party']
// Express score challenges must reproduce a solo round. An online score can
// depend on opponents and is not a fair target for an unseeded game.
const canShareMark=(id,match,points)=>!!match&&((!isRush(id)&&!['blind','motor'].includes(id))||match.code==='SOLO')&&Number.isSafeInteger(points)&&points>=0&&points<=999999999&&[...seeded,...timed].includes(id)&&(id!=='motor'||points>0)
const oddRule=match=>match.rush?(match.rush.oddRules??match.rush.socialVersion??1):([1,2].includes(match.settings.rushVersion)?match.settings.rushVersion:3);
const label=id=>id==='duel'?'Duelo en mesa':MODES.find(g=>g.id===id)?.name
export function challengeURL(url,id,match,points){
 const u=cleanShareURL(url)
 u.searchParams.set('juego',id)
 if(canShareMark(id,match,points)){
   const p=u.searchParams
   p.set('marca',points)
   for(const k of ['count','time','difficulty','category'])if(match.settings[k]!=null)p.set(k,match.settings[k])
   if(id==='motor'){p.set('reglas',String(match.settings.motorRules??match.question?.motorRules??match.rounds?.[0]?.motorRules??1));p.set('motorStart',match.settings.motorStart||0);p.set('motorSeries',match.settings.motorSeries||5);p.set('motorDifficulty',match.settings.motorDifficulty||'normal');p.set('motorWeather',match.settings.motorWeather||'clear');const car=match.players?.find(x=>x.id===(match.me||'local'))?.vehicle||match.players?.[0]?.vehicle;if(car)p.set('motorVehicle',car);}
   if(id==='blind'){p.set('blindVariant',match.settings.blindVariant||'rounds');p.set('blindDifficulty',match.blind?.difficulty||match.settings.blindDifficulty||'normal');p.set('reglas',String(match.blind?.rules??match.settings.blindVersion??2));}
   if(match.code==='SOLO'&&seeded.includes(id)){p.set('serie',match.seed);if(id==='cross'&&match.rush?.crossRules===3){p.set('ruta',match.rush.route);p.set('ritmo',match.rush.pace);}if(id==='tower'&&match.rush?.towerRules===2&&['urban','sunset','orbital'].includes(match.rush.towerStyle))p.set('estilo',match.rush.towerStyle);if(['odd','cross','fruit','tower'].includes(id))p.set('reglas',id==='odd'?String(oddRule(match)):id==='cross'?String(match.rush?(match.rush.crossRules===3?3:match.settings.rushVersion===1?1:2):[1,2].includes(match.settings.rushVersion)?match.settings.rushVersion:3):id==='fruit'&&match.rush?(match.rush.fruitRules===2?'2':'1'):id==='tower'&&match.rush?(match.rush.towerRules===2?'2':'1'):(match.settings.rushVersion===1?'1':'2'));}
 }
 return u.href
}
export function parseChallenge(url){
 const p=new URL(url).searchParams,id=p.get('juego')
 if(!label(id))return null
 const config=validSettings({mode:id,count:p.get('count'),time:p.get('time'),difficulty:p.get('difficulty'),category:p.get('category'),blindVariant:p.get('blindVariant'),blindDifficulty:p.get('blindDifficulty'),motorStart:p.get('motorStart'),motorSeries:p.get('motorSeries'),motorDifficulty:p.get('motorDifficulty'),motorWeather:p.get('motorWeather'),motorVehicle:p.get('motorVehicle'),towerStyle:id==='tower'?p.get('estilo'):null,crossRoute:id==='cross'?p.get('ruta'):null,crossPace:id==='cross'?p.get('ritmo'):null})
 const seed=p.get('serie')
 if(seeded.includes(id)&&/^\d{1,10}$/.test(seed??'')&&+seed<2147483648)config.challengeSeed=+seed
 const mark=p.get('marca')
 if([...timed,...seeded].includes(id)&&/^\d{1,9}$/.test(mark??''))config.target=+mark
 if(id==='motor'&&config.target!=null)config.motorRules=p.get('reglas')==='2'?2:1;
 if(id==='blind'&&config.challengeSeed!=null&&config.target!=null)config.blindVersion=p.get('reglas')==='2'?2:1;
 if(['odd','cross','fruit','tower'].includes(id)&&config.challengeSeed!=null&&config.target!=null)config.rushVersion=['odd','cross'].includes(id)&&p.get('reglas')==='3'?3:p.get('reglas')==='2'?2:1
 return {id,config}
}
export async function dare(id,match,points){
 const name=label(id)
 if(!name)return
 const url=challengeURL(location.href,id,match,points)
 const score=Number.isFinite(points)?points:null
 const text=(canShareMark(id,match,score)?'Hice '+score.toLocaleString('es-CL')+' puntos en '+name+'. ¿Te atreves a superarme?':'¿Jugamos '+name+'?')+' 🎮'
 return sharePayload({title:name+' · GameQuiz',text,url},'Comparte '+name)
}
// A link's explicit score challenge wins over automatic room restoration,
// but a room invitation takes priority when both appear.
export function challengeInitialChoice(saved,invite,challenge){
 if(invite||challenge?.config?.target==null)return 'normal';
 return saved?.token?'choose':'challenge';
}
export function challengeResult(score,target){
 if(!Number.isSafeInteger(target)||target<0||!Number.isFinite(score))return null;
 const delta=Math.round(score)-target;
 return {target,delta,kind:delta>0?'beat':delta===0?'tie':'retry',
   title:delta>0?'¡Reto superado!':delta===0?'¡Igualaste la marca!':'¡A por la revancha!'};
}
export function resultTitle(s,player,sorted,personal){
 const id=s.settings.mode,target=s.settings.target
 let title='¡Partida completada!'
 if(id==='ludo')title=sorted[0].id===s.me&&!s.settings.pass?'¡Ganaste en Ludo!':'¡Ganó '+esc(sorted[0].name)+'!'
 else if(s.players.length>1)title=sorted[0].score===sorted[1].score?'¡Empate en la cima!':'¡Ganó '+esc(sorted[0].name)+'!'
 else if(target!=null)title=player.score>target?'¡Superaste el reto!':player.score===target?'¡Empate!':'¡A por la revancha!'
 else if(player.correct===s.total)title=timed.includes(id)?'¡Circuito completo!':'¡Perfecto!'
 const badge=target!=null?'Marca a superar · '+target+' pts':personal?'★ Nuevo récord personal':''
 let sub=id==='ludo'?esc(s.history[0]?.explanation):timed.includes(id)?'Completaste '+player.correct+' de '+s.total+(id==='golf'?' hoyos.':' pistas.'):'Acertaste '+player.correct+' de '+s.total+' retos.'
 if(id==='bachillerato'){
   if(s.players.length===1)title='¡Bachillerato completado!'
   sub=`Sumaste ${player.score} puntos en ${s.history.length} rondas.`
 }else if(id==='impostor'){
   sub=`Ganaste ${player.correct} de ${s.history.length} rondas.`
 }else if(id==='bingo'&&s.bingo){
   if(s.bingo.winner===s.me)title='¡Bingo! Completaste tu cartón'
   sub=`Marcaste ${s.bingo.marks.length} números. Salieron ${s.bingo.called.length} bolitas.`
 }
 return `${badge?`<span class="badge7">${badge}</span>`:''}<h1>${title}</h1><p>${sub}</p>`
}
export function scoreStats(s,p){
 const id=s.settings.mode
 if(id==='ludo'){
   if(s.settings.pass)p=s.players.find(x=>x.id===s.ludo.winner)
   const seat=s.ludo.seats.find(x=>x.id===p.id)
   return [[p.score,s.settings.pass?'Puntos del ganador':'Puntos'],[seat.captures,'Capturas'],[seat.pieces.filter(d=>d===56).length,'En meta'],[s.ludo.rolls,'Tiradas totales']]
 }
 if(id==='bingo'&&s.bingo){
   const b=s.bingo
   return [[p.score,'Puntos'],[b.called.length,'Bolitas'],[b.marks.length,'Marcados'],[b.lineWinner===p.id?'Sí':'No','Primera línea']]
 }
 if(id==='bachillerato'||id==='impostor'){
   const points=s.history.map(h=>h.mine?.points||0)
   return [[p.score,'Puntos'],[s.history.length,'Rondas'],[Math.max(0,...points),'Mejor ronda'],[id==='bachillerato'?points.filter(n=>n>0).length:p.correct,id==='bachillerato'?'Con puntos':'Ganadas']]
 }
 if(timed.includes(id)){
   const cleared=s.history.map(h=>h.mine).filter(a=>a?.correct)
   const time=cleared.reduce((t,a)=>t+a.elapsed,0)
   if(id==='golf')return [[p.score,'Puntos'],[p.correct+'/'+s.total,'Hoyos'],[cleared.reduce((n,a)=>n+a.value,0),'Golpes al embocar'],[cleared.filter(a=>a.value===1).length,'En un golpe']]
   return [[p.score,'Puntos'],[p.correct+'/'+s.total,id==='golf'?'Hoyos':'Pistas'],[cleared.length?(time/1000).toFixed(1)+'s':'—','Tiempo en metas'],[p.bestStreak,'Mejor racha']]
 }
 return [[p.score,'Puntos'],[Math.round(p.correct/s.total*100)+'%','Aciertos'],[p.bestStreak,'Mejor racha'],[s.total,'Retos completados']]
}
