import {netSnake} from './snake-duel.mjs'
import {RUSH_GAMES} from './rush-meta.mjs'
import {arenaRushView} from './rush-arena-view.mjs'
import {skillRushView} from './rush-skill-view.mjs'
import {socialRushView} from './rush-social-view.mjs'
import {crossRushView} from './rush-cross-view.mjs'
import {avatarThumbnail} from './characters.mjs'
import {esc} from './ui.mjs'
import {Audio} from './audio.mjs'
import {challengeResult} from './challenge.mjs'
const views={serpent:netSnake,arena:arenaRushView,skill:skillRushView,social:socialRushView,cross:crossRushView}
export function rushView(root,state,{send,onExit,now,reduced=false}){
 let current=state,g=state.rush,mode=g.mode,meta=RUSH_GAMES[mode],view=null,frame,closed=false,result=false,lastCount=-1,score=-1,clock=-1,leadersKey='';
 const target=state.code==='SOLO'&&Number.isSafeInteger(state.settings?.target)&&state.settings.target>=0?state.settings.target:null;
 const format=value=>(Number(value)||0).toLocaleString('es-CL');
 root.innerHTML=`<section class="rush-screen rush-${mode}" aria-label="${esc(meta.name)}"><header class="rush-top"><button type="button" id="rush-exit" aria-label="Salir">×</button><div><small>GAMEQUIZ · EXPRÉS</small><h1>${esc(meta.name)}</h1></div><div class="rush-clock" aria-label="Tiempo restante"><span>⏱</span><b id="rush-clock">${meta.seconds}</b><small>s</small></div></header><div class="rush-hud"><div class="rush-meter" aria-hidden="true"><i id="rush-meter"></i></div><div class="rush-numbers"><span class="rush-scoreline"><b id="rush-score">0</b> pts <em id="rush-delta" aria-hidden="true"></em></span><span id="rush-rank"></span></div><div id="rush-leaders" class="rush-leaders" hidden></div>${target!==null?`<div class="rush-target" role="status"><div><span>🎯 Marca del amigo</span><b id="rush-target-text">${format(target)} pts</b></div><div class="rush-target-track"><i id="rush-target-bar"></i></div></div>`:''}</div><div class="rush-play-wrap"><div id="rush-game" aria-label="Zona de juego"></div><div id="rush-count" class="rush-count" role="status"></div></div><div id="rush-end" hidden></div><p id="rush-notice" class="rush-notice" role="status"></p></section>`;
 const q=id=>root.querySelector('#rush-'+id),body=q('game'),overlay=q('count');
 q('exit').onclick=onExit;
 const emit=async input=>{if(closed||g.finished||now()<g.startAt||now()>=g.endAt)return;try{await send({type:'rush',roundId:g.roundId,input});if(!closed&&q('notice'))q('notice').textContent='';}catch(e){if(!closed)q('notice').textContent=e?.message||'No se pudo confirmar la jugada.'}};
 function startView(){if(!view&&!g.finished)view=views[meta.family](body,g,{id:current.me,send:emit,now,reduced});}
 function awards(){
  if(result)return;result=true;cancelAnimationFrame(frame);view?.destroy();view=null;body.hidden=true;overlay.hidden=true;body.closest('.rush-screen').classList.add('rush-ended');
  const row=g.ranking.find(p=>p.id===current.me),won=g.ranking.length>1&&g.winners.includes(current.me),tie=g.winners.length>1&&won,party=mode==='vote',standings=g.ranking;
  const finishAt=g.endedAt||(g.event?.kind==='finish'?g.event.at:g.endAt);
  const points=row?.score||0,challenge=target!==null?challengeResult(points,target):null,player=g.players?.find(p=>p.id===current.me)||{},lane=g.lane||{};
  const stats=mode==='fruit'?[[lane.fruit??player.detail??0,'Frutas'],[lane.bestCombo??player.bestStreak??0,'Mejor combo'],[lane.bombs??0,'Bombas']]:
    mode==='tower'?[[Math.max(0,(lane.floor??1)-1),'Pisos'],[lane.perfect??0,'Perfectos'],[lane.bestCombo??0,'Mejor racha']]:
    mode==='snake-online'?[[(g.match?.lives||[])[g.players.indexOf(player)]??0,'Vidas'],[player.correct||0,'Frutas']]:
    mode==='odd'?[[player.correct??0,'Aciertos'],[player.bestStreak??0,'Mejor racha'],[player.wrong??0,'Errores']]:
    mode==='cross'?[[player.best??0,'Tramos'],[player.misses??0,'Caídas'],[player.finishAt?'Sí':'No','Meta']]:
    mode==='bomb'?[[player.passes??0,'Pases'],[Math.max(0,Math.round(((player.eliminatedAt||finishAt)-g.startAt)/1000))+' s','Supervivencia']]:
    mode==='crown'?[[Math.round((player.carryMs??0)/1000)+' s','Con corona'],[points,'Puntos de corona']]:
    mode==='floor'?[[Math.max(0,Math.round(((player.eliminatedAt||finishAt)-g.startAt)/1000))+' s','Supervivencia'],[player.touched??0,'Losetas activadas']]:[];
  const recap=party&&Array.isArray(g.recap)?'<div class="rush-recap"><h3>Así votó el grupo</h3>'+g.recap.map(r=>'<article><b>'+esc(r.prompt)+'</b><p>'+((r.leaders||[]).map(id=>esc(standings.find(p=>p.id===id)?.name||'Participante')).join(' y ')||'Sin votos')+(r.counts?.length?' · '+Math.max(0,...r.counts.map(x=>x.count))+' votos':'')+'</p></article>').join('')+'</div>':'';
  const statsHTML=stats.length?'<dl class="rush-result-stats">'+stats.map(([value,label])=>`<div><dt>${esc(label)}</dt><dd>${esc(String(value))}</dd></div>`).join('')+'</dl>':'';
  const challengeHTML=challenge?`<div class="rush-challenge-result rush-mark-${challenge.kind}"><span>🎯 Reto compartido · ${format(target)} pts</span><strong>${challenge.delta>0?'+'+format(challenge.delta)+' puntos sobre la marca':challenge.delta===0?'Misma puntuación':format(-challenge.delta)+' puntos para igualar'}</strong></div>`:'';
  q('clock').textContent='0';q('meter').style.width='0%';q('score').textContent=format(points);q('leaders').hidden=true;if(target!==null)q('target-text').closest('.rush-target').hidden=true;
  q('rank').textContent=party?'Votos revelados':challenge?challenge.title:won?(tie?'Empate':'¡Victoria!'):'Finalizado';
  const victory=challenge?challenge.kind==='beat':won&&!tie;
  Audio.sfx(victory?'win':'tap');
  const title=party?'¡Eso estuvo divertido!':challenge?challenge.title:tie?'¡Empate!':won?'¡Victoria!':'¡Partida terminada!';
  q('end').hidden=false;q('end').innerHTML=`<div class="rush-result ${victory?'rush-victory':''}"><div class="rush-result-medal">${party?'🎉':victory?'🏆':challenge?.kind==='tie'?'🤝':'⭐'}</div><h2>${title}</h2><p>${party?'La próxima ronda será aún más divertida.':challenge?'Misma serie, nueva oportunidad.':won?'¡Excelente partida!':'¿Puedes superar tu marca?'}</p><strong class="rush-big-score">${format(points)} puntos</strong>${challengeHTML}${statsHTML}${party?recap:`<ol>${standings.map((p,i)=>`<li class="${p.id===current.me?'rush-own-rank':''}"><span class="rush-place">${['🥇','🥈','🥉'][i]||i+1}</span><img src="${esc(avatarThumbnail(p.look))}" alt=""><b>${esc(p.name)}${p.id===current.me?' · tú':''}</b><strong>${format(p.score)} pts</strong></li>`).join('')}</ol>`}<div class="rush-end-actions">${current.code==='SOLO'||current.hostId===current.me?'<button class="btn btn-primary full" id="rush-replay">'+(challenge?'Revancha · misma serie':'Jugar otra vez')+'</button>':'<p>El anfitrión puede iniciar la revancha.</p>'}<button class="btn btn-outline" data-dare="${mode}" aria-label="Compartir juego">${['fruit','tower','odd','cross'].includes(mode)&&current.code==='SOLO'?'Retar a un amigo':'Compartir juego'}</button><button class="btn btn-outline" id="rush-finish">Salir al menú</button></div></div>`;
  q('finish').onclick=onExit;const replay=q('replay');if(replay)replay.onclick=async()=>{replay.disabled=true;try{await send({type:'replay'})}catch(e){q('notice').textContent=e.message;replay.disabled=false}};
 }
 function paint(){
  if(closed)return;
  const t=now(),left=Math.max(0,Math.ceil((g.endAt-Math.max(t,g.startAt))/1000)),count=Math.max(0,Math.ceil((g.startAt-t)/1000)),row=g.ranking.find(p=>p.id===current.me),rank=1+g.ranking.filter(p=>p.score>(row?.score||0)).length;
  if(left!==clock){const previous=clock;clock=left;q('clock').textContent=left;q('meter').style.width=(100*left/meta.seconds)+'%';q('clock').parentElement.classList.toggle('rush-clock-low',left<=10);
   if(count===0&&!g.finished&&previous>left&&[10,3,2,1].includes(left))Audio.sfx('count');
  }
  if(score!==(row?.score??0)){
   const prev=score;score=row?.score??0;q('score').textContent=format(score);
   if(prev>=0&&prev!==score&&!g.finished&&mode!=='vote'){
     const delta=q('delta');delta.textContent=(score>prev?'+':'−')+format(Math.abs(score-prev));delta.className=score>prev?'rush-gain':'rush-loss';if(!reduced){delta.getAnimations?.().forEach(a=>a.cancel());delta.animate?.([{opacity:1,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-7px)'}],{duration:1000,fill:'forwards'});}
   }
   if(target!==null){const mark=challengeResult(score,target);q('target-text').textContent=mark.kind==='beat'?'¡Marca superada!':mark.kind==='tie'?'¡Marca igualada!':'Faltan '+format(-mark.delta)+' pts';q('target-bar').style.width=(target===0?100:Math.min(100,Math.max(0,score/target*100)))+'%';}
  }
  const rankText=mode==='vote'?'Votos anónimos':g.ranking.length>1?'Puesto '+rank+' / '+g.ranking.length:mode==='cross'?'Cruza 24 tramos':target!==null?'Reto de un amigo':'Bate tu récord';if(q('rank').textContent!==rankText)q('rank').textContent=rankText;
  if(meta.family==='skill'&&g.ranking.length>1){
   const top=g.ranking.slice(0,3),key=top.map(p=>p.id+':'+p.score).join('|');
   if(key!==leadersKey){leadersKey=key;q('leaders').hidden=false;q('leaders').innerHTML=top.map((p,i)=>`<span class="${p.id===current.me?'rush-own-rank':''}"><i>${i+1}</i><img src="${esc(avatarThumbnail(p.look))}" alt=""><b>${p.id===current.me?'Tú':esc(p.name)}${p.bot?' · CPU':''}</b><strong>${format(p.score)}</strong></span>`).join('');}
  }
  if(g.finished){awards();return;}
  startView();
  if(count!==lastCount){if(count>0){overlay.hidden=false;overlay.innerHTML=`<b>${count}</b><span>¡Prepárate!</span>`;Audio.sfx('tap');}else if(lastCount>0){overlay.hidden=false;overlay.innerHTML='<b>¡YA!</b><span>¡Vamos!</span>';Audio.sfx('correct');overlay.style.pointerEvents="none";setTimeout(()=>{if(!closed&&now()>=g.startAt)overlay.hidden=true},350);}else overlay.hidden=true;lastCount=count;}
  frame=requestAnimationFrame(paint);
 }
 paint();
 return {update(s){current=s;g=s.rush;if(g.finished){awards();return;}if(!view)startView();else view.update(g);},destroy(){closed=true;cancelAnimationFrame(frame);view?.destroy();view=null;}};
}
