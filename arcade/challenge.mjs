import {modernTriviaSettings} from './trivia-modern.mjs';
import {modernPartySettings} from './party-modern.mjs';
import {modernBalanceSettings} from './balance-modern.mjs';
import {modernStroopSettings} from './stroop-modern.mjs';
import {modernSpySettings} from './impostor-modern.mjs';
import {modernGolfSettings,modernGolfRoute,modernGolfPoints} from './golf-modern.mjs'
import {bowlFrames} from './bowling-modern.mjs'
import {MODES} from './catalog.mjs'
import {isRush} from './rush-meta.mjs'
import {validSettings} from './engine.mjs'
import {esc} from './ui.mjs'
import {cleanShareURL,sharePayload} from './share.mjs'
const TRIVIA_SHARE_KEYS=['triviaPack','triviaTheme','triviaDifficulty','triviaImages','triviaCount','triviaTime'];
const PARTY_SHARE_KEYS=['partyPack','partyTheme','partyDifficulty','partyCount','partyTime'];
const BALANCE_SHARE_KEYS=['balanceMode','balanceTheme','balanceDifficulty','balanceCount','balanceTime'];
const STROOP_SHARE_KEYS=['stroopMode','stroopStyle','stroopDifficulty','stroopCount','stroopTime'];
const SPY_SHARE_KEYS=['spyRounds','spyPace','spyCategory','spyCount','spyVariant'];
const GOLF_SHARE_KEYS=['golfHoles','golfWorld','golfDifficulty','golfClock','golfGuide'];
const POOL_SHARE_KEYS=['poolVariant','poolSeries','poolClock','poolCPU','poolCloth','poolTheme','poolGuide'];
const DOMINO_SHARE_KEYS=['dominoMax','dominoSeats','dominoFormat','dominoVariant','dominoDifficulty','dominoTheme','dominoTime','dominoOpener'];
const maxGolfMark=s=>modernGolfRoute(s).reduce((sum,c)=>sum+modernGolfPoints(c,{sunk:true,strokes:1}),0);
const timed=['motor','golf','race']
const seeded=['fruit','tower','odd','cross','blind','trivia','numbers','words','memory','stroop','sequence','balance','reaction','party']
// Express score challenges must reproduce a solo round. An online score can
// depend on opponents and is not a fair target for an unseeded game.
const bowlingMarkAllowed=(match,points)=>!!match&&match.code==='SOLO'&&match.settings?.bowlingRules===2&&match.phase==='results'&&Number.isInteger(points)&&points>=0&&points<=bowlFrames(match.settings)*30;
const canShareMark=(id,match,points)=>id==='trivia'&&match?.settings?.triviaRules===2?match.code==='SOLO'&&match.phase==='results'&&Number.isSafeInteger(match.seed)&&Array.isArray(match.rounds)&&match.rounds.every(q=>/^[a-z0-9]{1,7}$/.test(q.triviaKey||''))&&Number.isSafeInteger(points)&&points>=0&&points<=match.rounds.length*1100:id==='party'&&match?.settings?.partyRules===2?match.code==='SOLO'&&match.phase==='results'&&Number.isSafeInteger(match.seed)&&Number.isSafeInteger(points)&&points>=0&&points<=modernPartySettings(match.settings).partyCount*1100:id==='golf'&&match?.settings?.golfRules===2?match.code==='SOLO'&&match.phase==='results'&&Number.isSafeInteger(points)&&points>=0&&points<=maxGolfMark(match.settings):id==='bowling'?bowlingMarkAllowed(match,points):!!match&&((!isRush(id)&&!['blind','motor'].includes(id))||match.code==='SOLO')&&Number.isSafeInteger(points)&&points>=0&&points<=999999999&&[...seeded,...timed].includes(id)&&(id!=='motor'||points>0)
const oddRule=match=>match.rush?(match.rush.oddRules??match.rush.socialVersion??1):([1,2].includes(match.settings.rushVersion)?match.settings.rushVersion:3);
const label=id=>id==='duel'?'Duelo en mesa':MODES.find(g=>g.id===id)?.name
export function challengeURL(url,id,match,points){
 const u=cleanShareURL(url)
 u.searchParams.set('juego',id)
 if(id==='domino'&&match?.settings?.dominoRules===2){u.searchParams.set('reglas','2');for(const k of DOMINO_SHARE_KEYS)if(match.settings[k]!=null)u.searchParams.set(k,match.settings[k]);}
 if(id==='trivia'&&match?.settings?.triviaRules===2){const settings=modernTriviaSettings(match.settings);u.searchParams.set('reglas','2');for(const k of TRIVIA_SHARE_KEYS)u.searchParams.set(k,settings[k]);if(match.settings.category)u.searchParams.set('category',match.settings.category);}
 if(id==='party'&&match?.settings?.partyRules===2){const settings=modernPartySettings(match.settings);u.searchParams.set('reglas','2');for(const k of PARTY_SHARE_KEYS)u.searchParams.set(k,settings[k]);}
 if(id==='balance'&&match?.settings?.balanceRules===2){const settings=modernBalanceSettings(match.settings);u.searchParams.set('reglas','2');for(const k of BALANCE_SHARE_KEYS)u.searchParams.set(k,settings[k]);}
 if(id==='stroop'&&match?.settings?.stroopRules===2){const settings=modernStroopSettings(match.settings);u.searchParams.set('reglas','2');for(const k of STROOP_SHARE_KEYS)u.searchParams.set(k,settings[k]);}
 if(id==='impostor'&&match?.settings?.spyRules===2){const settings=modernSpySettings(match.settings);u.searchParams.set('reglas','2');for(const k of SPY_SHARE_KEYS)u.searchParams.set(k,settings[k]);u.searchParams.set('spyRunoff',settings.spyRunoff?'1':'0');}
 if(id==='golf'&&match?.settings?.golfRules===2){u.searchParams.set('reglas','2');for(const k of GOLF_SHARE_KEYS)u.searchParams.set(k,modernGolfSettings(match.settings)[k]);}
 if(id==='pool'&&match?.settings?.poolRules===2){const p=u.searchParams;p.set('reglas','2');for(const k of POOL_SHARE_KEYS)if(match.settings[k]!=null)p.set(k,match.settings[k]);for(const k of ['poolStrictBreak','poolCall'])p.set(k,match.settings[k]?'1':'0');}
 if(canShareMark(id,match,points)){
   const p=u.searchParams
   p.set('marca',points);if(id==='trivia'&&match.settings.triviaRules===2)p.set('triviaSet',match.rounds.map(q=>q.triviaKey).join('.'))
   for(const k of ['count','time','difficulty','category'])if(match.settings[k]!=null)p.set(k,match.settings[k])
   if(id==='bowling'){p.set('reglas','2');for(const k of ['bowlingVariant','bowlingOil','bowlingBall','bowlingTheme','bowlingDifficulty','bowlingTime'])p.set(k,match.settings[k]);p.set('bowlingBumpers',match.settings.bowlingBumpers?'1':'0');p.set('bowlingCPU','0')}
   if(id==='motor'){p.set('reglas',String(match.settings.motorRules??match.question?.motorRules??match.rounds?.[0]?.motorRules??1));p.set('motorStart',match.settings.motorStart||0);p.set('motorSeries',match.settings.motorSeries||5);p.set('motorDifficulty',match.settings.motorDifficulty||'normal');p.set('motorWeather',match.settings.motorWeather||'clear');const car=match.players?.find(x=>x.id===(match.me||'local'))?.vehicle||match.players?.[0]?.vehicle;if(car)p.set('motorVehicle',car);}
   if(id==='blind'){p.set('blindVariant',match.settings.blindVariant||'rounds');p.set('blindDifficulty',match.blind?.difficulty||match.settings.blindDifficulty||'normal');p.set('reglas',String(match.blind?.rules??match.settings.blindVersion??2));}
   if(match.code==='SOLO'&&seeded.includes(id)){p.set('serie',match.seed);if(id==='cross'&&match.rush?.crossRules===3){p.set('ruta',match.rush.route);p.set('ritmo',match.rush.pace);}if(id==='tower'&&match.rush?.towerRules===2&&['urban','sunset','orbital'].includes(match.rush.towerStyle))p.set('estilo',match.rush.towerStyle);if(['odd','cross','fruit','tower'].includes(id))p.set('reglas',id==='odd'?String(oddRule(match)):id==='cross'?String(match.rush?(match.rush.crossRules===3?(match.rush.crossFair?4:3):match.settings.rushVersion===1?1:2):[1,2].includes(match.settings.rushVersion)?match.settings.rushVersion:3):id==='fruit'&&match.rush?(match.rush.fruitRules===2?'2':'1'):id==='tower'&&match.rush?(match.rush.towerRules===2?'2':'1'):(match.settings.rushVersion===1?'1':'2'));}
 }
 return u.href
}
export function parseChallenge(url){
 const p=new URL(url).searchParams,id=p.get('juego')
 if(!label(id))return null
 const config=validSettings({mode:id,...(id==='trivia'&&p.get('reglas')==='2'?{triviaRules:2,...Object.fromEntries(TRIVIA_SHARE_KEYS.map(k=>[k,p.get(k)]))}:{}),...(id==='party'&&p.get('reglas')==='2'?{partyRules:2,...Object.fromEntries(PARTY_SHARE_KEYS.map(k=>[k,p.get(k)]))}:{}),...(id==='balance'&&p.get('reglas')==='2'?{balanceRules:2,...Object.fromEntries(BALANCE_SHARE_KEYS.map(k=>[k,p.get(k)]))}:{}),...(id==='stroop'&&p.get('reglas')==='2'?{stroopRules:2,...Object.fromEntries(STROOP_SHARE_KEYS.map(k=>[k,p.get(k)]))}:{}),...(id==='impostor'&&p.get('reglas')==='2'?{spyRules:2,...Object.fromEntries(SPY_SHARE_KEYS.map(k=>[k,p.get(k)])),spyRunoff:p.get('spyRunoff')!=='0'}:{}),...(id==='golf'&&p.get('reglas')==='2'?{golfRules:2,...Object.fromEntries(GOLF_SHARE_KEYS.map(k=>[k,p.get(k)]))}:{}),...(id==='pool'&&p.get('reglas')==='2'?{poolRules:2,...Object.fromEntries(POOL_SHARE_KEYS.map(k=>[k,p.get(k)])),poolStrictBreak:p.get('poolStrictBreak')==='1',poolCall:p.get('poolCall')==='1'}:{}),...(id==='domino'&&p.get('reglas')==='2'?{dominoRules:2,...Object.fromEntries(DOMINO_SHARE_KEYS.map(k=>[k,p.get(k)]))}:{}),bowlingRules:id==='bowling'&&p.get('reglas')==='2'?2:undefined,bowlingVariant:p.get('bowlingVariant'),bowlingOil:p.get('bowlingOil'),bowlingBall:p.get('bowlingBall'),bowlingTheme:p.get('bowlingTheme'),bowlingDifficulty:p.get('bowlingDifficulty'),bowlingTime:p.get('bowlingTime'),bowlingCPU:p.get('bowlingCPU'),bowlingBumpers:p.get('bowlingBumpers')==='1',count:p.get('count'),time:p.get('time'),difficulty:p.get('difficulty'),category:p.get('category'),blindVariant:p.get('blindVariant'),blindDifficulty:p.get('blindDifficulty'),motorStart:p.get('motorStart'),motorSeries:p.get('motorSeries'),motorDifficulty:p.get('motorDifficulty'),motorWeather:p.get('motorWeather'),motorVehicle:p.get('motorVehicle'),towerStyle:id==='tower'?p.get('estilo'):null,crossRoute:id==='cross'?p.get('ruta'):null,crossPace:id==='cross'?p.get('ritmo'):null})
 if(id==='trivia'&&config.triviaRules===2){const list=(p.get('triviaSet')||'').split('.');if(list.length>0&&list.length<=config.triviaCount&&list.every(x=>/^[a-z0-9]{1,7}$/.test(x))&&new Set(list).size===list.length)config.triviaSet=list;}
 const seed=p.get('serie')
 if(seeded.includes(id)&&/^\d{1,10}$/.test(seed??'')&&+seed<2147483648)config.challengeSeed=+seed
 const mark=p.get('marca')
 if([...timed,...seeded].includes(id)&&/^\d{1,9}$/.test(mark??''))config.target=+mark;
 if(id==='bowling'&&config.bowlingRules===2&&/^\d{1,3}$/.test(mark??'')&&+mark<=bowlFrames(config)*30){config.target=+mark;config.bowlingCPU=0;}
 if(id==='trivia'&&config.triviaRules===2&&config.target>(config.triviaSet?.length||modernTriviaSettings(config).triviaCount)*1100)delete config.target;if(id==='party'&&config.partyRules===2&&config.target>modernPartySettings(config).partyCount*1100)delete config.target;if(id==='golf'&&config.golfRules===2&&config.target>maxGolfMark(config))delete config.target;if(id==='stroop'&&config.stroopRules===2&&config.target>modernStroopSettings(config).stroopCount*1100)delete config.target;if(id==='balance'&&config.balanceRules===2&&config.target>modernBalanceSettings(config).balanceCount*1100)delete config.target;
 if(id==='motor'&&config.target!=null)config.motorRules=p.get('reglas')==='2'?2:1;
 if(id==='blind'&&config.challengeSeed!=null&&config.target!=null)config.blindVersion=p.get('reglas')==='2'?2:1;
 if(id==='cross'&&config.challengeSeed!=null&&config.target!=null&&p.get('reglas')==='4')config.rushVersion=4;
 else if(['odd','cross','fruit','tower'].includes(id)&&config.challengeSeed!=null&&config.target!=null)config.rushVersion=['odd','cross'].includes(id)&&p.get('reglas')==='3'?3:p.get('reglas')==='2'?2:1
 return {id,config}
}
export async function dare(id,match,points){
 const name=label(id)
 if(!name)return
 const url=challengeURL(location.href,id,match,points)
 const score=Number.isFinite(points)?points:null
 const text=(canShareMark(id,match,score)?'Hice '+score.toLocaleString('es-CL')+' puntos en '+name+'. '+(id==='golf'&&match?.settings?.golfRules===2&&score===maxGolfMark(match.settings)?'¿Puedes igualar mi circuito perfecto?':'¿Te atreves a superarme?'):'¿Jugamos '+name+'?')+' 🎮'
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
   if(id==='golf'){const stats=s.settings.golfRules===2?s.history.map(h=>h.mine?.golfStats).filter(Boolean):null;return stats?[[p.score,'Puntos'],[p.correct+'/'+s.total,'Hoyos'],[stats.reduce((n,a)=>n+a.strokes,0),'Golpes totales'],[stats.filter(a=>a.sunk&&a.strokes===1).length,'En un golpe'],[stats.reduce((n,a)=>n+a.penalties,0),'Penalizaciones'],[stats.reduce((n,a)=>n+(a.sunk?a.strokes:a.maxStrokes)-a.par,0),'Sobre el par']]:[[p.score,'Puntos'],[p.correct+'/'+s.total,'Hoyos'],[cleared.reduce((n,a)=>n+a.value,0),'Golpes al embocar'],[cleared.filter(a=>a.value===1).length,'En un golpe']]}
   return [[p.score,'Puntos'],[p.correct+'/'+s.total,id==='golf'?'Hoyos':'Pistas'],[cleared.length?(time/1000).toFixed(1)+'s':'—','Tiempo en metas'],[p.bestStreak,'Mejor racha']]
 }
 return [[p.score,'Puntos'],[Math.round(p.correct/s.total*100)+'%','Aciertos'],[p.bestStreak,'Mejor racha'],[s.total,'Retos completados']]
}
