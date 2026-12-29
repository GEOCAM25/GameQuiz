import {RUSH_GAMES} from './rush-meta.mjs'
import {arenaRushView} from './rush-arena-view.mjs'
import {skillRushView} from './rush-skill-view.mjs'
import {socialRushView} from './rush-social-view.mjs'
import {crossRushView} from './rush-cross-view.mjs'
import {avatarThumbnail} from './characters.mjs'
import {esc} from './ui.mjs'
import {Audio} from './audio.mjs'
const views={arena:arenaRushView,skill:skillRushView,social:socialRushView,cross:crossRushView}
export function rushView(root,state,{send,onExit,now,reduced=false}){
 let current=state,g=state.rush,mode=g.mode,meta=RUSH_GAMES[mode],view=null,frame,closed=false,result=false,lastCount=-1,score=-1,clock=-1;
 root.innerHTML=`<section class="rush-screen rush-${mode}" aria-label="${esc(meta.name)}"><header class="rush-top"><button type="button" id="rush-exit" aria-label="Salir">×</button><div><small>GAMEQUIZ · EXPRÉS</small><h1>${esc(meta.name)}</h1></div><div class="rush-clock" aria-label="Tiempo restante"><span>⏱</span><b id="rush-clock">${meta.seconds}</b><small>s</small></div></header><div class="rush-hud"><div class="rush-meter" aria-hidden="true"><i id="rush-meter"></i></div><div class="rush-numbers"><span><b id="rush-score">0</b> pts</span><span id="rush-rank"></span></div></div><div class="rush-play-wrap"><div id="rush-game" aria-label="Zona de juego"></div><div id="rush-count" class="rush-count" role="status"></div></div><div id="rush-end" hidden></div><p id="rush-notice" class="rush-notice" role="status"></p></section>`;
 const q=id=>root.querySelector('#rush-'+id),body=q('game'),overlay=q('count');
 q('exit').onclick=onExit;
 const emit=async input=>{if(closed||g.finished||now()<g.startAt||now()>=g.endAt)return;try{await send({type:'rush',roundId:g.roundId,input});if(!closed&&q('notice'))q('notice').textContent='';}catch(e){if(!closed)q('notice').textContent=e?.message||'No se pudo confirmar la jugada.'}};
 function startView(){if(!view&&!g.finished)view=views[meta.family](body,g,{id:current.me,send:emit,now,reduced});}
 function awards(){
  if(result)return;result=true;cancelAnimationFrame(frame);view?.destroy();view=null;body.hidden=true;overlay.hidden=true;
  const row=g.ranking.find(p=>p.id===current.me),won=g.ranking.length>1&&g.winners.includes(current.me),tie=g.winners.length>1&&won,party=mode==='vote',standings=g.ranking;
  const recap=party&&Array.isArray(g.recap)?'<div class="rush-recap"><h3>Así votó el grupo</h3>'+g.recap.map(r=>'<article><b>'+esc(r.prompt)+'</b><p>'+((r.leaders||[]).map(id=>esc(standings.find(p=>p.id===id)?.name||'Participante')).join(' y ')||'Sin votos')+(r.counts?.length?' · '+Math.max(0,...r.counts.map(x=>x.count))+' votos':'')+'</p></article>').join('')+'</div>':'';
  q('clock').textContent='0';q('meter').style.width='0%';q('score').textContent=(row?.score||0).toLocaleString('es-CL');
  q('rank').textContent=party?'Votos revelados':won?(tie?'Empate':'¡Victoria!'):'Finalizado';
  Audio.sfx(won&&!tie?'win':'tap');
  q('end').hidden=false;q('end').innerHTML=`<div class="rush-result"><div class="rush-result-medal">${party?'🎉':won?'🏆':'⭐'}</div><h2>${party?'¡Eso estuvo divertido!':tie?'¡Empate!':won?'¡Victoria!':'¡Partida terminada!'}</h2><p>${party?'La próxima ronda será aún más divertida.':won?'¡Excelente partida!':'¿Puedes superar tu marca?'}</p><strong class="rush-big-score">${(row?.score||0).toLocaleString('es-CL')} puntos</strong>${party?recap:`<ol>${standings.map((p,i)=>`<li><span class="rush-place">${['🥇','🥈','🥉'][i]||i+1}</span><img src="${esc(avatarThumbnail(p.look))}" alt=""><b>${esc(p.name)}${p.id===current.me?' · tú':''}</b><strong>${p.score} pts</strong></li>`).join('')}</ol>`}<div class="rush-end-actions">${current.code==='SOLO'||current.hostId===current.me?'<button class="btn btn-primary full" id="rush-replay">Jugar otra vez</button>':'<p>El anfitrión puede iniciar la revancha.</p>'}<button class="btn btn-outline" data-dare="${mode}">Compartir juego</button><button class="btn btn-outline" id="rush-finish">Salir al menú</button></div></div>`;
  q('finish').onclick=onExit;const replay=q('replay');if(replay)replay.onclick=async()=>{replay.disabled=true;try{await send({type:'replay'})}catch(e){q('notice').textContent=e.message;replay.disabled=false}};
 }
 function paint(){
  if(closed)return;
  const t=now(),left=Math.max(0,Math.ceil((g.endAt-Math.max(t,g.startAt))/1000)),count=Math.max(0,Math.ceil((g.startAt-t)/1000)),row=g.ranking.find(p=>p.id===current.me),rank=1+g.ranking.filter(p=>p.score>(row?.score||0)).length;
  if(left!==clock){clock=left;q('clock').textContent=left;q('meter').style.width=(100*left/meta.seconds)+'%';q('clock').parentElement.classList.toggle('rush-clock-low',left<=10);}
  if(score!==row?.score){score=row?.score;q('score').textContent=(score||0).toLocaleString('es-CL');}
  const rankText=mode==='vote'?'Votos anónimos':mode==='cross'?'Cruza 24 tramos':g.ranking.length>1?'Puesto '+rank+' / '+g.ranking.length:'Bate tu récord';if(q('rank').textContent!==rankText)q('rank').textContent=rankText;
  if(g.finished){awards();return;}
  startView();
  if(count!==lastCount){if(count>0){overlay.hidden=false;overlay.innerHTML=`<b>${count}</b><span>¡Prepárate!</span>`;Audio.sfx('tap');}else if(lastCount>0){overlay.hidden=false;overlay.innerHTML='<b>¡YA!</b><span>¡Vamos!</span>';Audio.sfx('correct');setTimeout(()=>{if(!closed&&now()>=g.startAt)overlay.hidden=true},600);}else overlay.hidden=true;lastCount=count;}
  frame=requestAnimationFrame(paint);
 }
 paint();
 return {update(s){current=s;g=s.rush;if(g.finished){awards();return;}if(!view)startView();else view.update(g);},destroy(){closed=true;cancelAnimationFrame(frame);view?.destroy();view=null;}};
}
