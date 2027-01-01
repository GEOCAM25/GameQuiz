import {CROSS_ROUTES,CROSS_PACES,compareCrossRank,crossRaceRank} from './cross-modern.mjs'
import {SERPENT_MAPS,SERPENT_SPEEDS,serpentMap,serpentSpeed} from './serpent-modern.mjs'
import {votePackInfo} from './vote-prompts.mjs'
import {ODD_THEMES} from './odd-puzzles.mjs'
import {oddArt} from './odd-art.mjs'
import {netSnake} from './snake-duel.mjs'
import {RUSH_GAMES} from './rush-meta.mjs'
import {arenaRushView} from './rush-arena-view.mjs'
import {bombRank,bombTheme,bombForfeit,crownTheme,crownRank,crownForfeit,crownCeremony,crownDisplaySeconds,floorRank,floorForfeit,floorTheme} from './rush-arena.mjs'
import {fruitCoverage,skillRank,FRUIT_NAMES,FRUIT_KINDS,FRUIT_MODERN_KINDS,towerWidthPercent,towerPrecision,towerStyle,towerStage} from './rush-skill.mjs'
import {paintFruitBody} from './fruit-art.mjs'
import {paintTowerSky,paintTowerBlock,towerWorldX,towerWorldWidth} from './tower-art.mjs'
import {skillRushView} from './rush-skill-view.mjs'
import {socialRushView} from './rush-social-view.mjs'
import {crossRushView} from './rush-cross-view.mjs'
import {avatarThumbnail} from './characters.mjs'
import {esc} from './ui.mjs'
import {Audio} from './audio.mjs'
import {challengeResult} from './challenge.mjs'
const views={serpent:netSnake,arena:arenaRushView,skill:skillRushView,social:socialRushView,cross:crossRushView}
export function rushView(root,state,{send,onExit,now,reduced=false,onShare=null}){
 let current=state,g=state.rush,mode=g.mode,meta=RUSH_GAMES[mode],view=null,frame,closed=false,result=false,lastCount=-1,score=-1,clock=-1,leadersKey='',lastScoreAt=0,finaleUntil=null;
 const duration=mode==='vote'?Math.max(1,Math.ceil((g.endAt-g.startAt)/1000)):meta.seconds;
 const target=state.code==='SOLO'&&Number.isSafeInteger(state.settings?.target)&&state.settings.target>=0?state.settings.target:null;
 const format=value=>(Number(value)||0).toLocaleString('es-CL');
 root.innerHTML=`<section class="rush-screen rush-${mode}" aria-label="${esc(meta.name)}"><header class="rush-top"><button type="button" id="rush-exit" aria-label="Salir">×</button><div><small>GAMEQUIZ · EXPRÉS</small><h1>${esc(meta.name)}</h1></div><div class="rush-clock" aria-label="Tiempo restante"><span>⏱</span><b id="rush-clock">${duration}</b><small>s</small></div></header><div class="rush-hud"><div class="rush-meter" aria-hidden="true"><i id="rush-meter"></i></div><div class="rush-numbers"><span class="rush-scoreline"><b id="rush-score">0</b> pts <em id="rush-delta" aria-hidden="true"></em></span><span id="rush-rank"></span></div><div id="rush-leaders" class="rush-leaders" hidden></div>${target!==null?`<div class="rush-target" role="status"><div><span>🎯 Marca del amigo</span><b id="rush-target-text">${format(target)} pts</b></div><div class="rush-target-track"><i id="rush-target-bar"></i></div></div>`:''}</div><div class="rush-play-wrap"><div id="rush-game" aria-label="Zona de juego"></div><div id="rush-count" class="rush-count" role="status"></div></div><div id="rush-end" hidden></div><p id="rush-notice" class="rush-notice" role="status"></p></section>`;
 const q=id=>root.querySelector('#rush-'+id),body=q('game'),overlay=q('count');
 q('exit').onclick=onExit;
 const emit=async input=>{if(closed||g.finished||now()<g.startAt||now()>=g.endAt)return;try{await send({type:'rush',roundId:g.roundId,input});if(!closed&&q('notice'))q('notice').textContent='';}catch(e){if(!closed)q('notice').textContent=e?.message||'No se pudo confirmar la jugada.';if(['fruit','tower','odd','vote','snake-online','cross'].includes(mode))throw e}};
 function startView(){if(!view&&!g.finished)view=views[meta.family](body,g,{id:current.me,send:emit,now,reduced,onExit,target});}
 // Leave a short landing beat for the final blast instead of instantly
 // removing the arena. Resumed/old results and reduced motion skip it.
 function finishOrWait(){
   if(result)return;
   if(finaleUntil===null){
     const lastBlast=g.recentEvents?.findLast(ev=>ev.kind==='boom'),fresh=lastBlast&&Math.abs(now()-lastBlast.at)<900;
     const floorFresh=mode==='floor'&&!floorForfeit(g)&&Math.abs(now()-(g.finishedAt??g.endAt))<1000;
     const royal=crownCeremony(g),royalFresh=royal&&Math.abs(now()-(g.finishedAt??g.endAt))<1000;
     const serpentFresh=mode==='snake-online'&&g.serpentRules===2&&g.endReason==='vidas'&&Math.abs(now()-g.lastStepAt)<1000;
     const towerFresh=mode==='tower'&&g.lane?.feedback?.kind==='fall'&&Math.abs(now()-(g.endedAt??g.endAt))<850;
     const crossFinish=mode==='cross'&&g.crossRules===3&&!g.forfeit&&g.players?.find(p=>p.id===current.me)?.finishAt,crossFresh=crossFinish!=null&&crossFinish!==false&&Math.abs(now()-crossFinish)<850;
     finaleUntil=view&&!reduced&&!document.hidden?(mode==='bomb'&&fresh?performance.now()+650:royalFresh?performance.now()+850:floorFresh?performance.now()+650:towerFresh?performance.now()+650:serpentFresh?performance.now()+500:crossFresh?performance.now()+650:0):0;
     if(finaleUntil){view.update(g);body.closest('.rush-screen').classList.add(mode==='crown'?'crown-finale':mode==='floor'?'floor-finale':mode==='tower'?'tower-finale':mode==='snake-online'?'serpent-finale':mode==='cross'?'cross-finale':'bomb-finale');overlay.hidden=true}
   }
   if(performance.now()<finaleUntil){cancelAnimationFrame(frame);frame=requestAnimationFrame(paint);return}
   awards();
 }
 function awards(){
  if(result)return;result=true;cancelAnimationFrame(frame);view?.destroy();view=null;body.hidden=true;overlay.hidden=true;body.closest('.rush-screen').classList.add('rush-ended');
  const row=g.ranking.find(p=>p.id===current.me),forfeit=bombForfeit(g)||crownForfeit(g)||floorForfeit(g)||(mode==='cross'&&g.crossRules===3&&g.forfeit)||(mode==='snake-online'&&g.serpentRules===2&&g.endReason==='abandono'),won=g.ranking.length>1&&g.winners.includes(current.me),tie=g.winners.length>1&&won,party=mode==='vote',modernParty=party&&g.voteRules===3,standings=g.ranking;
  const oddNoScore=(mode==='odd'||mode==='cross'&&g.crossRules===3)&&g.ranking.length>1&&!g.winners.length&&g.ranking.every(p=>p.score===0);
  const finishAt=g.finishedAt||g.endedAt||(g.event?.kind==='finish'?g.event.at:g.endAt);
  const points=row?.score||0,challenge=target!==null?challengeResult(points,target):null,player=g.players?.find(p=>p.id===current.me)||{},lane=g.lane||{};
  const harvest=mode==='fruit'?fruitCoverage(g,lane):null;
  const stats=modernParty?[[g.my?.voted??0,'Votos válidos'],[g.my?.total??0,'Preguntas reveladas'],[(g.my?.total??0)?Math.round(100*(g.my?.voted??0)/g.my.total)+'%':'—','Participación']]:mode==='fruit'?[[harvest.cut+'/'+harvest.total,'Frutas'],[lane.bestCombo??player.bestStreak??0,'Mejor combo'],[lane.bombs??0,'Bombas'],[harvest.total?Math.round(harvest.cut/harvest.total*100)+'%':'0%','Cosecha'],...(g.fruitRules===2?[[lane.types?.length??0,'Tipos distintos'],[lane.stars??0,'Carambolas']]:[]) ]:
    mode==='tower'?[[Math.max(0,(lane.floor??1)-1),'Pisos'],[lane.perfect??0,'Perfectos'],[lane.bestCombo??0,'Mejor racha'],[towerWidthPercent(lane)+'%','Anchura final'],...(towerPrecision(lane)!=null?[[towerPrecision(lane)+'%','Apoyo promedio']]:[]) ]:
    mode==='snake-online'?[[(g.match?.lives||[])[g.players.indexOf(player)]??0,'Vidas'],[player.correct||0,'Frutas'],...(g.serpentRules===2?[[g.match.gold[g.players.indexOf(player)]??0,'Doradas'],[g.match.longest[g.players.indexOf(player)]??4,'Longitud máxima'],[g.match.landedObstacles||0,'Obstáculos nuevos'],[g.match.stepsAlive[g.players.indexOf(player)]??0,'Pasos a salvo']]:[])]:
    mode==='odd'?[[player.correct??0,'Aciertos'],[player.bestStreak??0,'Mejor racha'],[player.wrong??0,'Errores'],...(g.oddRules===3?[[g.my?.stats?.accuracy==null?'—':g.my.stats.accuracy+'%','Precisión'],[g.my?.stats?.bonusCorrect??0,'Retos dobles'],[g.my?.stats?.cleanBoards??0,'Sin fallos']]:[])]:
    mode==='cross'?[[player.best??0,'Tramos'],[player.misses??0,'Caídas'],[player.finishAt?(g.crossRules===3?((player.finishAt-g.startAt)/1000).toFixed(2)+' s':'Sí'):'No','Meta'],...(g.crossRules===3?[[player.safeLandings??0,'Saltos seguros'],[player.checkpoint??0,'Refugio'],[player.bestClean??0,'Racha sin caídas']]:[])]:
    mode==='bomb'?[[player.passes??0,'Pases'],[Math.max(0,Math.round(((player.eliminatedAt||finishAt)-g.startAt)/1000))+' s','Supervivencia'],[player.padsUsed??0,'Estaciones turbo'],[Math.round((player.carryMs??0)/1000)+' s','Con la bomba']]:
    mode==='crown'?[[(Math.floor((player.carryMs||0)/100)/10).toFixed(1)+' s','Con corona'],[(player.longestHoldMs/1000||0).toFixed(1)+' s','Reinado más largo'],[player.steals??0,'Robos'],[player.padsUsed??0,'Estaciones turbo']]:
    mode==='floor'?[[Math.max(0,((player.eliminatedAt??finishAt)-g.startAt)/1000).toFixed(1)+' s','Supervivencia'],[player.touched??0,'Losetas activadas'],[player.jumps??0,'Saltos'],[player.safeLandings??0,'Aterrizajes']]:[];
  const voteSummary=modernParty?'<section class="vote-finale-summary"><span>'+esc(votePackInfo(g.votePack).icon)+' '+esc(votePackInfo(g.votePack).name)+'</span><b>'+((g.my?.total??0)>0?format(g.my?.voted??0)+'/'+format(g.my?.total??0)+' votos válidos · privado':'Sin preguntas reveladas · sin puntos')+'</b><small>Sin ganador general. No publicamos votos individuales.</small></section>':'';
  const modernRecap=modernParty?'<div class="vote-finale-recap"><h3>Así respondió la pandilla</h3>'+((g.recap||[]).map(r=>{const votes=r.counts.filter(c=>c.count>0),leaders=new Set(r.leaders||[]);return '<article><header><small>'+esc(r.icon)+' '+esc(r.label)+' · '+(r.round+1)+'/'+format(g.voteRounds)+'</small><span>'+format(r.submitted)+'/'+format(r.eligible)+' votos</span></header><h4>'+esc(r.prompt)+'</h4>'+(votes.length?'<div class="vote-recap-list">'+votes.map(c=>{const p=g.players.find(q=>q.id===c.id);return '<div class="'+(leaders.has(c.id)?'vote-recap-leader':'')+'"><img src="'+esc(avatarThumbnail(p?.look))+'" alt=""><b>'+esc(p?.name||'Participante')+'</b><span>'+format(c.count)+' '+(c.count===1?'voto':'votos')+'</span></div>'}).join('')+'</div>':'<p>La pregunta quedó sin votos.</p>')+'<small>'+((r.leaders||[]).length>1?'🤝 Empate':(r.leaders||[]).length?'✨ Elección del grupo':'Sin resultado')+'</small></article>'}).join('')||'<p>No se reveló ninguna pregunta.</p>')+'</div>':'';
  const recap=modernParty?modernRecap:party&&Array.isArray(g.recap)?'<div class="rush-recap"><h3>Así votó el grupo</h3>'+g.recap.map(r=>'<article><b>'+esc(r.prompt)+'</b><p>'+((r.leaders||[]).map(id=>esc(standings.find(p=>p.id===id)?.name||'Participante')).join(' y ')||'Sin votos')+(r.counts?.length?' · '+Math.max(0,...r.counts.map(x=>x.count))+' votos':'')+'</p></article>').join('')+'</div>':'';
  const statsHTML=stats.length?'<dl class="rush-result-stats">'+stats.map(([value,label])=>`<div><dt>${esc(label)}</dt><dd>${esc(String(value))}</dd></div>`).join('')+'</dl>':'';
  const bombRecap=['bomb','crown','floor'].includes(mode)?'<div class="bomb-result-map"><span>'+esc((mode==='bomb'?bombTheme:mode==='floor'?floorTheme:crownTheme)(g.arenaTheme).name)+'</span><strong>Puesto '+(mode==='bomb'?bombRank:mode==='floor'?floorRank:crownRank)(g.ranking,current.me)+' de '+g.ranking.length+'</strong></div>':'';
  const crossRecap=mode==='cross'&&g.crossRules===3?'<section class="cross-finale-card"><span>'+esc(CROSS_ROUTES[g.route].icon)+' '+esc(CROSS_ROUTES[g.route].name)+'</span><b>'+esc(CROSS_PACES[g.pace].name)+' · '+(g.forfeit?'Carrera interrumpida':player.finishAt!=null?'Meta alcanzada':'Tiempo cumplido')+'</b><small>'+format(player.roadLandings??0)+' saltos en calle · '+format(player.riverLandings??0)+' en agua · '+format(player.nearMisses??0)+' por poco.</small><div class="cross-finale-track" aria-label="Avance de 24 tramos"><i style="width:'+Math.round((player.best??0)/24*100)+'%"></i></div></section>':'';
  const serpentRecap=mode==='snake-online'&&g.serpentRules===2?'<section class="serpent-finale-card"><span>'+esc(SERPENT_MAPS[serpentMap(g.match.theme)].icon)+' '+esc(SERPENT_MAPS[serpentMap(g.match.theme)].name)+'</span><b>'+esc(SERPENT_SPEEDS[serpentSpeed(g.match.speed)].name)+' · '+(g.endReason==='abandono'?'Duelo interrumpido':g.endReason==='vidas'?'Vidas agotadas':'Tiempo cumplido')+'</b><small>Fruta normal +10 · dorada +30 · vida rival +100.</small></section>':'';
  const towerRecap=mode==='tower'?'<div class="tower-result-recap"><b>'+esc(towerStyle(g.towerStyle).name)+'</b><span>'+(lane.done?'Sin apoyo · torre cerrada':'Tiempo cumplido')+' · '+esc(towerStage(lane.floor||1).name)+'</span><div aria-label="Anchura final"><i style="width:'+towerWidthPercent(lane)+'%"></i></div></div>':'';
  const fruitRecap=mode==='fruit'?'<div class="fruit-harvest-result"><b>'+((lane.bombs||0)===0&&harvest.cut>=15?'✦ Sin tocar bombas':harvest.cut>=35?'✦ ¡Gran cosecha!':'🍉 Tu cosecha')+'</b><span>'+harvest.missed+' frutas sin cortar · '+(lane.bombs||0)+' bombas'+(g.fruitRules===2&&lane.bestSwipe>=2?' · ráfaga ×'+lane.bestSwipe:'')+'</span><div aria-label="Frutas recolectadas"><i style="width:'+Math.round(harvest.total?100*harvest.cut/harvest.total:0)+'%"></i></div></div>':'';
  const challengeHTML=challenge?`<div class="rush-challenge-result rush-mark-${challenge.kind}"><span>🎯 Reto compartido · ${format(target)} pts</span><strong>${challenge.delta>0?'+'+format(challenge.delta)+' puntos sobre la marca':challenge.delta===0?'Misma puntuación':format(-challenge.delta)+' puntos para igualar'}</strong></div>`:'';
  q('clock').textContent='0';q('clock').parentElement.classList.remove('rush-clock-low');q('meter').style.width='0%';q('score').textContent=format(points);q('leaders').hidden=true;if(target!==null)q('target-text').closest('.rush-target').hidden=true;
  q('rank').textContent=forfeit?'Abandono':party?(g.forfeit?'Junta interrumpida':'Votos revelados'):oddNoScore?'Sin ganador':challenge?challenge.title:won?(tie?'Empate':'¡Victoria!'):'Finalizado';
  const victory=challenge?challenge.kind==='beat':won&&!tie;
  Audio.sfx(victory?'win':'tap');
  const snakeWinner=mode==='snake-online'&&g.serpentRules===2&&g.winners.length===1?g.players.find(p=>p.id===g.winners[0]):null;
  const title=forfeit?'Rival abandonó la partida':party?(g.forfeit?'La junta terminó antes':'¡Eso estuvo divertido!'):oddNoScore?'Sin ganador esta vez':challenge?challenge.title:tie?'¡Empate!':won?(mode==='crown'?'¡La corona es tuya!':mode==='floor'?(player.eliminated?'¡Mejor supervivencia!':'¡Último en pie!'):'¡Victoria!'):snakeWinner?'Ganó '+esc(snakeWinner.name):'¡Partida terminada!';
  const royal=mode==='crown'?crownCeremony(g):null;
  const royalMessage=royal?(won?(tie?'Reinado compartido · '+royal.winners.length+' campeones.':'¡Reinaste durante '+(points/10).toFixed(1)+' segundos!'):(royal.tie?'Reinado compartido: '+royal.names.join(' y ')+'.':'Ganó '+royal.names[0]+' con '+(royal.score/10).toFixed(1)+' s.')):null;
  const floorWinner=mode==='floor'&&!won&&g.winners?.length?g.ranking.find(p=>g.winners.includes(p.id)):null;
  const message=forfeit?'Resultado sin triunfo clasificatorio.':mode==='snake-online'&&g.serpentRules===2&&g.endReason==='vidas'&&tie?'Ambas perdieron la última vida en el mismo paso. Empate aunque los puntos difieran.':mode==='snake-online'&&g.serpentRules===2&&g.endReason==='tiempo'?'Resultado por puntos al terminar el tiempo.':mode==='snake-online'&&g.serpentRules===2&&g.endReason==='vidas'&&snakeWinner?'La victoria es de quien conserva al menos una vida.':mode==='cross'&&g.crossRules===3&&!challenge?(player.finishAt!=null?'Completaste los 24 tramos. El tiempo de meta decide el puesto.':'Se ordena por avance y menos caídas.'):party?(g.forfeit?'Se necesitan al menos dos amigos para continuar.':'La próxima ronda será aún más divertida.'):oddNoScore?'Nadie sumó puntos. ¡Vuelvan a intentarlo!':challenge?'Misma serie, nueva oportunidad.':royalMessage||(floorWinner?'Ganó '+floorWinner.name+' · '+Math.max(0,((floorWinner.eliminatedAt??finishAt)-g.startAt)/1000).toFixed(1)+' s en pie.':null)||(won?'¡Excelente partida!':'¿Puedes superar tu marca?');
  q('end').hidden=false;q('end').innerHTML=`<div class="rush-result ${victory?'rush-victory':''}"><div class="rush-result-medal">${party?(g.forfeit?'🤝':'🎉'):['snake-online','cross'].includes(mode)&&forfeit?'🤝':victory?(mode==='crown'?'👑':'🏆'):tie||challenge?.kind==='tie'?'🤝':'⭐'}</div><h2>${title}</h2><p>${esc(message)}</p><strong class="rush-big-score">${modernParty?'Tu participación':format(points)+' puntos'}</strong>${voteSummary}${challengeHTML}${bombRecap}${fruitRecap}${towerRecap}${serpentRecap}${crossRecap}${statsHTML}${party?recap:`<ol>${standings.map((p,i)=>`<li class="${p.id===current.me?'rush-own-rank':''}"><span class="rush-place">${oddNoScore||['snake-online','cross'].includes(mode)&&forfeit?'—':mode==='cross'&&g.crossRules===3?(['🥇','🥈','🥉'][crossRaceRank(standings,p.id,g.startAt)-1]||crossRaceRank(standings,p.id,g.startAt)):mode==='snake-online'&&g.serpentRules===2&&g.winners.length>1?'🥇':['crown','floor'].includes(mode)?(['🥇','🥈','🥉'][(mode==='floor'?floorRank:crownRank)(standings,p.id)-1]||(mode==='floor'?floorRank:crownRank)(standings,p.id)):['fruit','tower','odd'].includes(mode)?(['🥇','🥈','🥉'][skillRank(standings,p.id)-1]||skillRank(standings,p.id)):['🥇','🥈','🥉'][i]||i+1}</span><img src="${esc(avatarThumbnail(p.look))}" alt=""><b>${esc(p.name)}${p.id===current.me?' · tú':''}</b>${mode==='cross'&&g.crossRules===3?'<span class="floor-result-metrics"><strong>'+(p.finishAt!=null?((p.finishAt-g.startAt)/1000).toFixed(2)+' s':p.best+'/24')+'</strong><small>'+format(p.score)+' pts · '+p.misses+(p.misses===1?' caída':' caídas')+'</small></span>':mode==='floor'?'<span class="floor-result-metrics"><strong>'+Math.max(0,((p.eliminatedAt??finishAt)-g.startAt)/1000).toFixed(1)+' s</strong><small>'+format(p.score)+' pts'+(p.eliminated?' · fuera':' · en pie')+'</small></span>':'<strong>'+(mode==='crown'?(p.score/10).toFixed(1)+' s':format(p.score)+' pts')+(mode==='bomb'&&p.eliminated?' · fuera':'')+'</strong>'}</li>`).join('')}</ol>`}<div class="rush-end-actions">${current.code==='SOLO'||current.hostId===current.me?'<button class="btn btn-primary full" id="rush-replay">'+(challenge?'Revancha · misma serie':'Jugar otra vez')+'</button>':'<p>El anfitrión puede iniciar la revancha.</p>'}<button class="btn btn-outline" data-dare="${mode}" aria-label="${['fruit','tower','odd','cross'].includes(mode)&&current.code==='SOLO'?'Retar a un amigo':'Compartir juego'}">${['fruit','tower','odd','cross'].includes(mode)&&current.code==='SOLO'?'Retar a un amigo':'Compartir juego'}</button><button class="btn btn-outline" id="rush-finish">Salir al menú</button></div></div>`;
  if(mode==='fruit'&&current.code==='SOLO'){
   const kinds=g.fruitRules===2?FRUIT_MODERN_KINDS:FRUIT_KINDS,caught=new Set(g.fruitRules===2?lane.types||[]:g.items.filter(f=>(lane.cuts||[]).includes(f.id)&&f.kind!=='bomb').map(f=>f.kind));
   const panel=document.createElement('section');panel.className='fruit-result-collection';panel.setAttribute('aria-label','Colección de frutas de esta partida');
   panel.innerHTML='<header><div><small>TU COLECCIÓN</small><h3>La cesta de la cosecha</h3></div><strong>'+caught.size+'/'+kinds.length+'</strong></header><div class="fruit-collection-grid">'+kinds.map(kind=>'<article class="'+(caught.has(kind)?'fruit-caught':'fruit-missed')+'"><canvas width="110" height="110" data-fruit-art="'+kind+'" aria-hidden="true"></canvas><b>'+esc(FRUIT_NAMES[kind])+'</b><small>'+(caught.has(kind)?'✓ Cortada':'Pendiente')+'</small></article>').join('')+'</div><p>'+(caught.size===kinds.length?'¡Completaste toda la colección!':'Encuentra todos los tipos en tu próxima partida.')+'</p>';
   q('end').querySelector('.rush-result ol')?.replaceWith(panel);
   for(const canvas of panel.querySelectorAll('[data-fruit-art]')){const c=canvas.getContext('2d');c.translate(55,58);paintFruitBody(c,canvas.dataset.fruitArt,34)}
  }
  if(mode==='odd'&&g.oddRules===3){
   const own=g.my?.stats||{},seen=new Set(own.themes||[]),panel=document.createElement('section');panel.className='odd-result-collection';panel.setAttribute('aria-label','Tu colección de familias visuales');
   panel.innerHTML='<header><div><small>INFORME DEL DETECTIVE</small><h3>Tu colección visual</h3></div><strong>'+seen.size+'/8</strong></header><div class="odd-result-precision"><span>Precisión de la partida</span><b>'+(own.accuracy==null?'Sin intentos':own.accuracy+'%')+'</b><div aria-hidden="true"><i style="width:'+(own.accuracy??0)+'%"></i></div></div><div class="odd-result-grid">'+ODD_THEMES.map(t=>'<article class="'+(seen.has(t.id)?'odd-earned':'odd-unearned')+'">'+oddArt(t.pairs[0][0])+'<b>'+esc(t.name)+'</b><small>'+(seen.has(t.id)?'✓ Descubierta':'Pendiente')+'</small></article>').join('')+'</div><p>'+(seen.size===8?'¡Has descubierto todas las familias!':seen.size?'Cada familia encontrada acerca tu colección a 8.':'En tu próxima partida, observa antes de tocar.')+'</p>';
   const ol=q('end').querySelector('.rush-result ol');if(current.code==='SOLO')ol?.replaceWith(panel);else ol?.after(panel);
  }
  if(mode==='tower'&&current.code==='SOLO'){
   const panel=document.createElement('section');panel.className='tower-result-blueprint';panel.setAttribute('aria-label','Plano de tu torre');
   const height=Math.max(0,(lane.floor??1)-1),stage=towerStage(lane.floor??1).index,style=g.towerStyle||'urban',blocks=lane.blocks||[];
   panel.innerHTML='<header><div><small>PLANO DE CONSTRUCCIÓN</small><h3>'+esc(towerStyle(style).name)+'</h3></div><strong>'+height+' pisos</strong></header><canvas width="440" height="300" aria-label="Altura y anchura de la torre construida"></canvas><div class="tower-blueprint-stages">'+['Cimientos','Ciudad','Entre nubes','Cima del cielo'].map((x,i)=>'<span class="'+(stage>=i+1?'tower-stage-reached':'')+'"><i>'+['🏗️','🏙️','☁️','✨'][i]+'</i>'+x+'</span>').join('')+'</div><p>'+'La torre completa. La anchura final fue '+towerWidthPercent(lane)+'% de la base.</p>';
   q('end').querySelector('.rush-result ol')?.replaceWith(panel);
   const cv=panel.querySelector('canvas'),c=cv.getContext('2d'),w=cv.width,h=cv.height;paintTowerSky(c,w,h,style,stage);
   const count=blocks.length,first=0,step=Math.min(30,Math.max(2.5,(h-28)/Math.max(1,count)));
   for(let i=first;i<blocks.length;i++){const b=blocks[i];paintTowerBlock(c,towerWorldX(b.x-b.width/2,w),h-step-13-(i-first)*step,towerWorldWidth(b.width,w),step,style,i,{perfect:b.perfect&&i===blocks.length-1});}
  }
  if(onShare){const share=q('end').querySelector('[data-dare]');if(share){share.removeAttribute('data-dare');share.id='rush-share-mark';share.onclick=e=>{e.preventDefault();e.stopPropagation();onShare(points)};}}
  q('finish').onclick=onExit;const replay=q('replay');if(replay)replay.onclick=async()=>{replay.disabled=true;try{await send({type:'replay'})}catch(e){q('notice').textContent=e.message;replay.disabled=false}};
 }
 function paint(){
  if(closed)return;
  const t=now(),left=['crown','floor','fruit','tower'].includes(mode)?crownDisplaySeconds(g,t,clock):Math.max(0,Math.ceil((g.endAt-Math.max(t,g.startAt))/1000)),count=Math.max(0,Math.ceil((g.startAt-t)/1000)),row=g.ranking.find(p=>p.id===current.me),rank=mode==='bomb'?bombRank(g.ranking,current.me):mode==='floor'?floorRank(g.ranking,current.me):mode==='cross'&&g.crossRules===3?crossRaceRank(g.ranking,current.me,g.startAt):1+g.ranking.filter(p=>p.score>(row?.score||0)).length;
  if(left!==clock){const previous=clock;clock=left;q('clock').textContent=left;q('meter').style.width=(100*left/duration)+'%';q('clock').parentElement.classList.toggle('rush-clock-low',left<=10);
   if(count===0&&!g.finished&&previous>left&&[10,3,2,1].includes(left))Audio.sfx(mode==='crown'&&left<=3?'crown-countdown':'count');
  }
  if(score!==(row?.score??0)&&(!['bomb','crown','floor'].includes(mode)||score<0||g.finished||t-lastScoreAt>=400||(row?.score??0)-score>=20)){
   lastScoreAt=t;const prev=score;score=row?.score??0;q('score').textContent=format(score);
   if(prev>=0&&prev!==score&&!g.finished&&mode!=='vote'&&(!['bomb','crown','floor'].includes(mode)||Math.abs(score-prev)>=20)){
     const delta=q('delta');delta.textContent=(score>prev?'+':'−')+format(Math.abs(score-prev));delta.className=score>prev?'rush-gain':'rush-loss';if(!reduced){delta.getAnimations?.().forEach(a=>a.cancel());delta.animate?.([{opacity:1,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-7px)'}],{duration:1000,fill:'forwards'});}
   }
   if(target!==null){const mark=challengeResult(score,target);q('target-text').textContent=mark.kind==='beat'?'¡Marca superada!':mark.kind==='tie'?'¡Marca igualada!':'Faltan '+format(-mark.delta)+' pts';q('target-bar').style.width=(target===0?100:Math.min(100,Math.max(0,score/target*100)))+'%';}
  }
  const rankText=mode==='vote'?'Votos anónimos':g.ranking.length>1?'Puesto '+rank+((mode==='cross'&&g.crossRules===3?g.ranking.filter(p=>row&&compareCrossRank(p,row,g.startAt)===0).length>1:['fruit','tower','odd','snake-online'].includes(mode)&&g.ranking.filter(p=>p.score===(row?.score||0)).length>1)?' (empate)':'')+' / '+g.ranking.length:mode==='cross'?'Cruza 24 tramos':target!==null?'Reto de un amigo':'Bate tu récord';if(q('rank').textContent!==rankText)q('rank').textContent=rankText;
  if(meta.family==='skill'&&g.ranking.length>1){
   const top=g.ranking.slice(0,3),key=top.map(p=>p.id+':'+p.score).join('|');
   if(key!==leadersKey){leadersKey=key;q('leaders').hidden=false;q('leaders').innerHTML=top.map((p,i)=>`<span class="${p.id===current.me?'rush-own-rank':''}"><i>${['fruit','tower'].includes(mode)?skillRank(g.ranking,p.id):i+1}</i><img src="${esc(avatarThumbnail(p.look))}" alt=""><b>${p.id===current.me?'Tú':esc(p.name)}${p.bot?' · CPU':''}</b><strong>${format(p.score)}</strong></span>`).join('');}
  }
  if(g.finished){finishOrWait();return;}
  startView();
  if(count!==lastCount){const crossLineup=mode==='cross'&&g.crossFair===true;if(count>0){overlay.hidden=crossLineup;overlay.innerHTML=`<b>${count}</b><span>¡Prepárate!</span>`;Audio.sfx('tap');}else if(lastCount>0){overlay.hidden=crossLineup;overlay.innerHTML='<b>¡YA!</b><span>¡Vamos!</span>';Audio.sfx('correct');overlay.style.pointerEvents="none";setTimeout(()=>{if(!closed&&now()>=g.startAt)overlay.hidden=true},350);}else overlay.hidden=true;lastCount=count;}
  frame=requestAnimationFrame(paint);
 }
 paint();
 return {update(s){current=s;g=s.rush;if(g.finished){finishOrWait();return;}if(!view)startView();else view.update(g);},destroy(){closed=true;cancelAnimationFrame(frame);view?.destroy();view=null;}};
}
