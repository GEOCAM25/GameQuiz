import {esc,storage} from './ui.mjs';

const KEY='gq-tournament-tool-v1';
const MAX_PLAYERS=32;
const MAX_POINTS=9999;
const canonical=name=>String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
export function parsePlayers(text){
 const names=String(text??'').split(/\r?\n/).map(n=>n.trim().replace(/\s+/g,' ')).filter(Boolean);
 if(names.length<2||names.length>MAX_PLAYERS)throw Error('Escribe entre 2 y 32 participantes, uno por línea.');
 if(names.some(n=>n.length>48))throw Error('Cada nombre puede tener hasta 48 caracteres.');
 const seen=new Set();
 for(const name of names){const key=canonical(name);if(seen.has(key))throw Error(`El nombre «${name}» está repetido. Diferencia los participantes con un apellido o apodo.`);seen.add(key);}
 return names;
}
export function seedPositions(size){
 if(![2,4,8,16,32].includes(size))throw Error('Tamaño de torneo no válido.');
 let list=[1,2];
 while(list.length<size){const n=list.length*2;list=list.flatMap(x=>[x,n+1-x]);}
 return list;
}
export function createTournament(names,bestOf=1){
 const players=parsePlayers(Array.isArray(names)?names.join('\n'):names);
 if(![1,3].includes(bestOf))throw Error('Elige un duelo único o al mejor de tres.');
 return {names:players,bestOf,scores:{}};
}
function cleanScore(score,goal){
 if(!Array.isArray(score)||score.length!==2||score.some(n=>!Number.isInteger(n)||n<0||n>goal)||score.every(n=>n===goal))return [0,0];
 return score.slice();
}
export function bracketFor(tournament){
 const {names,bestOf,scores}=tournament;
 const size=2**Math.ceil(Math.log2(names.length));
 const goal=(bestOf+1)/2;
 const entrants=seedPositions(size).map(i=>names[i-1]??null);
 let previous=[];
 const rounds=[];
 for(let r=0,n=size/2;n>=1;n/=2,r++){
  const matches=[];
  for(let i=0;i<n;i++){
   const id=`${r}:${i}`;
   const sources=r===0?[null,null]:[previous[i*2],previous[i*2+1]];
   const sides=r===0?[entrants[i*2],entrants[i*2+1]]:sources.map(m=>m.winner??null);
   const settled=r===0?[true,true]:sources.map(m=>m.complete);
   const ready=settled.every(Boolean)&&sides.every(Boolean);
   const bye=settled.every(Boolean)&&!ready;
   const score=ready?cleanScore(scores?.[id],goal):[0,0];
   const winner=bye?(sides.find(Boolean)??null):ready?(score[0]===goal?sides[0]:score[1]===goal?sides[1]:null):null;
   matches.push({id,round:r,index:i,sides,settled,ready,bye,score,goal,winner,complete:bye||winner!==null,sources:sources.map(m=>m?.id??null)});
  }
  rounds.push(matches);previous=matches;
 }
 return {rounds,size,goal,champion:previous[0]?.winner??null};
}
export function updateMatchScore(tournament,id,side,delta){
 if(![0,1].includes(side)||![1,-1].includes(delta))throw Error('Marcador inválido.');
 const match=bracketFor(tournament).rounds.flat().find(m=>m.id===id);
 if(!match?.ready||match.complete)throw Error('Este duelo todavía no está listo o ya terminó.');
 const score=match.score.slice();score[side]=Math.max(0,Math.min(match.goal,score[side]+delta));
 return {...tournament,scores:{...tournament.scores,[id]:score}};
}
// Reabrir un duelo borra únicamente los resultados que dependen de él.
export function reopenMatch(tournament,id){
 const bracket=bracketFor(tournament),match=bracket.rounds.flat().find(m=>m.id===id);
 if(!match?.ready||!match.complete)throw Error('Solo puedes corregir un duelo terminado.');
 const scores={...tournament.scores};
 const score=match.score.slice();score[score[0]===match.goal?0:1]--;
 scores[id]=score;
 for(let r=match.round+1,i=Math.floor(match.index/2);r<bracket.rounds.length;r++,i=Math.floor(i/2))delete scores[`${r}:${i}`];
 return {...tournament,scores};
}
export function scoreboardUpdate(scores,side,delta){
 if(!Array.isArray(scores)||scores.length!==2||scores.some(n=>!Number.isInteger(n)||n<0||n>MAX_POINTS)||![0,1].includes(side)||!Number.isInteger(delta)||Math.abs(delta)>3)throw Error('Marcador inválido.');
 const next=scores.slice();next[side]=Math.max(0,Math.min(MAX_POINTS,next[side]+delta));return next;
}
function cleanSaved(raw){
 const state={tab:'tournament',draft:'',bestOf:1,tournament:null,board:{labels:['Equipo A','Equipo B'],scores:[0,0],step:1}};
 if(raw?.tab==='scoreboard')state.tab='scoreboard';
 if(typeof raw?.draft==='string')state.draft=raw.draft.slice(0,2048);
 if([1,3].includes(raw?.bestOf))state.bestOf=raw.bestOf;
 if(raw?.tournament){try{
   const t=createTournament(raw.tournament.names,raw.tournament.bestOf);
   // Rehydrate in chronological order, only trusting scores for ready matches.
   for(const round of bracketFor(t).rounds)for(const {id} of round){
    const m=bracketFor(t).rounds.flat().find(m=>m.id===id);
    if(m.ready&&raw.tournament.scores?.[id]!==undefined)t.scores[id]=cleanScore(raw.tournament.scores[id],m.goal);
   }
   state.tournament=t;
  }catch{}}
 if(Array.isArray(raw?.board?.labels)&&raw.board.labels.length===2)state.board.labels=raw.board.labels.map((v,i)=>String(v??'').slice(0,48)||`Equipo ${i===0?'A':'B'}`);
 if(Array.isArray(raw?.board?.scores)&&raw.board.scores.length===2&&raw.board.scores.every(n=>Number.isInteger(n)&&n>=0&&n<=MAX_POINTS))state.board.scores=raw.board.scores.slice();
 if([1,2,3].includes(raw?.board?.step))state.board.step=raw.board.step;
 return state;
}
function roundName(matchCount){return ({1:'Final',2:'Semifinales',4:'Cuartos de final',8:'Octavos de final',16:'Dieciseisavos de final'})[matchCount];}
export function tournamentSummary(tournament){
 const b=bracketFor(tournament),lines=[`🏆 Torneo · ${tournament.names.length} participantes · ${tournament.bestOf===1?'Duelo único':'Mejor de 3'}`];
 for(const round of b.rounds){lines.push('',roundName(round.length));for(const m of round){
  const a=m.sides[0]??(m.settled[0]?'Libre':'Por definir'),z=m.sides[1]??(m.settled[1]?'Libre':'Por definir');
  lines.push(m.bye?`${m.winner} avanza (pase libre)`:`${a} ${m.ready?`${m.score[0]} – ${m.score[1]}`:'vs.'} ${z}${m.winner?` · Gana ${m.winner}`:''}`);
 }}
 lines.push('',b.champion?`🥇 Campeón: ${b.champion}`:'Torneo en curso');return lines.join('\n');
}
function boardSummary(board){const [a,b]=board.labels,[x,y]=board.scores;return `🎯 Marcador · GameQuiz\n${a}: ${x}\n${b}: ${y}${x===y?'\nEmpate':`\nLidera: ${x>y?a:b}`}`;}
function statusFor(match){return match.bye?'Pase libre':match.complete?'Finalizado':match.ready?'Listo para jugar':'Por definir';}
function matchHTML(m){
 return `<article class="tt-match ${m.complete?'tt-completed':m.ready?'tt-ready':'tt-pending'}" aria-label="Duelo ${m.index+1}, ${statusFor(m)}">
 <div class="tt-match-top"><span>Duelo ${m.index+1}</span><span class="tt-pill">${statusFor(m)}</span></div>
 ${m.sides.map((side,i)=>`<div class="tt-player ${m.winner===side&&side?'tt-winner':''}"><span class="tt-player-name">${side?esc(side):m.settled[i]?'Pase libre':'Por definir'}${side&&m.winner===side?' <span aria-label="Ganador">✓</span>':''}</span>${m.ready?`<span class="tt-match-score"><button type="button" data-point="${m.id}" data-side="${i}" data-delta="-1" aria-label="Restar punto de serie a ${esc(side)}" ${m.complete||m.score[i]===0?'disabled':''}>−</button><b>${m.score[i]}</b><button type="button" data-point="${m.id}" data-side="${i}" data-delta="1" aria-label="Sumar punto de serie a ${esc(side)}" ${m.complete?'disabled':''}>+</button></span>`:''}</div>`).join('')}
 ${m.complete&&m.ready?`<button type="button" class="tt-link" data-reopen="${m.id}">Corregir resultado</button>`:''}
 </article>`;
}

export function renderTournamentTool(root){
 let state=cleanSaved(storage.get(KEY,null));
 let active=true;
 const save=()=>storage.set(KEY,state);
 const q=s=>root.querySelector(s);
 const message=(text,error=false)=>{const el=q('#tt-message');if(el){el.textContent=text;el.classList.toggle('tt-error',error);}};
 function render(){
  if(!active)return;
  const t=state.tournament,b=t?bracketFor(t):null;
  root.innerHTML=`<section class="tt-card" aria-labelledby="tt-title"><header class="tt-head"><span class="tt-icon" aria-hidden="true">🏆</span><div><small>UTILIDADES · GAMEQUIZ</small><h2 id="tt-title">Torneos y marcadores</h2><p>Organiza duelos con amigos o cuenta puntos al instante.</p></div><span class="tt-offline">✓ Sin conexión</span></header>
  <div class="tt-switch" role="group" aria-label="Modo de herramienta"><button type="button" data-tab="tournament" aria-pressed="${state.tab==='tournament'}">🏆 Torneo</button><button type="button" data-tab="scoreboard" aria-pressed="${state.tab==='scoreboard'}">🔢 Marcador</button></div>
  ${state.tab==='tournament'?`<div class="tt-tourney"><form id="tt-form" class="tt-setup"><label for="tt-names">Participantes <small>2 a 32 · uno por línea</small></label><textarea id="tt-names" rows="5" maxlength="2048" placeholder="Valentina&#10;Ricardo&#10;Matías&#10;Fabián">${esc(state.draft)}</textarea><label for="tt-best">Reglas del duelo</label><select id="tt-best"><option value="1" ${state.bestOf===1?'selected':''}>Una victoria · duelo único</option><option value="3" ${state.bestOf===3?'selected':''}>Mejor de 3 · dos victorias</option></select><button class="tt-primary" type="submit">${t?'Crear un nuevo torneo':'Crear torneo'}</button><p class="tt-note">Las parejas se organizan según el orden escrito. Si faltan jugadores para llenar el cuadro, se asignan pases libres automáticamente.</p></form>${b?`<div class="tt-bracket"><div class="tt-bracket-header"><div><small>CUADRO DEL TORNEO</small><h3>${t.names.length} participantes</h3><p>${t.bestOf===1?'Una victoria para avanzar':'Dos victorias para avanzar'}</p></div><span class="tt-count">${b.rounds.flat().filter(m=>m.ready&&m.complete).length}/${t.names.length-1} duelos</span></div>${b.champion?`<div class="tt-champion"><span aria-hidden="true">🥇</span><div><small>CAMPEÓN</small><strong>${esc(b.champion)}</strong></div></div>`:''}<div class="tt-rounds">${b.rounds.map(round=>`<section class="tt-round"><h4>${roundName(round.length)}</h4>${round.map(matchHTML).join('')}</section>`).join('')}</div><p class="tt-note">La puntuación es por victorias del duelo; el ganador pasa automáticamente a la siguiente fase.</p><button class="tt-outline" id="tt-share" type="button">Compartir resultados</button></div>`:'<div class="tt-empty"><span aria-hidden="true">🥊</span><h3>¡Prepara el campeonato!</h3><p>Escribe los nombres y elige las reglas. Aparecerá el cuadro de duelos.</p></div>'}</div>`:`<div class="tt-scoreboard"><div class="tt-score-top"><small>MARCADOR EN VIVO</small><label>Puntos por toque <select id="tt-step">${[1,2,3].map(x=>`<option value="${x}" ${state.board.step===x?'selected':''}>${x}</option>`).join('')}</select></label></div><div class="tt-board-grid">${state.board.labels.map((label,i)=>`<div class="tt-team tt-team-${i}"><label class="tt-name-label" for="tt-team-${i}">Nombre del equipo ${i===0?'A':'B'}</label><input id="tt-team-${i}" data-label="${i}" maxlength="48" value="${esc(label)}" placeholder="Equipo ${i===0?'A':'B'}"><b class="tt-big-score" id="tt-score-${i}">${state.board.scores[i]}</b><div class="tt-team-controls"><button data-board="${i}" data-delta="-1" type="button" aria-label="Restar puntos al equipo ${i===0?'A':'B'}" ${state.board.scores[i]===0?'disabled':''}>−</button><button data-board="${i}" data-delta="1" type="button" aria-label="Sumar puntos al equipo ${i===0?'A':'B'}">+${state.board.step}</button></div></div>`).join('')}</div><p id="tt-leading" class="tt-leading"></p><div class="tt-board-actions"><button class="tt-outline" id="tt-reset-board" type="button">Reiniciar puntos</button><button class="tt-primary" id="tt-share" type="button">Compartir marcador</button></div></div>`}
  <p class="tt-message" id="tt-message" role="status"></p><textarea id="tt-share-fallback" readonly hidden aria-label="Resumen para copiar"></textarea><p class="tt-local"><span aria-hidden="true">🔒</span> Se guarda solo en este dispositivo. Los nombres y resultados no se envían a un servidor.</p></section>`;
  root.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{state.tab=btn.dataset.tab;save();render();});
  if(state.tab==='tournament'){
   q('#tt-names').oninput=e=>{state.draft=e.target.value;save();};
   q('#tt-best').onchange=e=>{state.bestOf=+e.target.value;save();};
   q('#tt-form').onsubmit=e=>{e.preventDefault();try{
    const next=createTournament(state.draft,state.bestOf);
    if(state.tournament&&!window.confirm('¿Crear un torneo nuevo? Se reemplazará el torneo guardado en este dispositivo.'))return;
    state.tournament=next;save();render();message('¡Torneo creado!');
   }catch(err){message(err.message,true);}};
   root.querySelectorAll('[data-point]').forEach(btn=>btn.onclick=()=>{try{
    state.tournament=updateMatchScore(state.tournament,btn.dataset.point,+btn.dataset.side,+btn.dataset.delta);save();render();
   }catch(err){message(err.message,true);}});
   root.querySelectorAll('[data-reopen]').forEach(btn=>btn.onclick=()=>{
    if(!window.confirm('¿Reabrir este duelo? Se borrarán solamente los resultados de rondas siguientes que dependan de él.'))return;
    try{state.tournament=reopenMatch(state.tournament,btn.dataset.reopen);save();render();message('Duelo reabierto; ya puedes corregirlo.');}catch(err){message(err.message,true);}
   });
  }else{
   const lead=()=>{const [a,b]=state.board.scores;q('#tt-leading').textContent=a===b?'🤝 Empate':`👑 Lidera ${state.board.labels[a>b?0:1]||'el equipo'}`;};
   root.querySelectorAll('[data-label]').forEach(input=>{input.oninput=()=>{state.board.labels[+input.dataset.label]=input.value;save();lead();};input.onblur=()=>{const i=+input.dataset.label;state.board.labels[i]=input.value.trim()||`Equipo ${i===0?'A':'B'}`;input.value=state.board.labels[i];save();lead();};});
   q('#tt-step').onchange=e=>{state.board.step=+e.target.value;save();render();};
   root.querySelectorAll('[data-board]').forEach(btn=>btn.onclick=()=>{const i=+btn.dataset.board;try{
     state.board.scores=scoreboardUpdate(state.board.scores,i,+btn.dataset.delta*state.board.step);save();
     q(`#tt-score-${i}`).textContent=state.board.scores[i];root.querySelectorAll(`[data-board="${i}"][data-delta="-1"]`).forEach(b=>b.disabled=state.board.scores[i]===0);lead();
   }catch(err){message(err.message,true);}});
   q('#tt-reset-board').onclick=()=>{if(state.board.scores.some(Boolean)&&!window.confirm('¿Volver los dos marcadores a cero?'))return;state.board.scores=[0,0];save();render();};lead();
  }
  const share=q('#tt-share');if(share)share.onclick=async()=>{
   const text=state.tab==='scoreboard'?boardSummary(state.board):tournamentSummary(state.tournament);
   try{if(typeof navigator.share==='function'){await navigator.share({title:'GameQuiz · Resultados',text});return;}}catch(err){if(err?.name==='AbortError')return;}
   try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);if(active)message('✓ Resultados copiados.');return;}}catch{}
   if(active){const area=q('#tt-share-fallback');if(area){area.hidden=false;area.value=text;area.focus();area.select();message('Selecciona y copia el resumen para compartirlo.');}}
  };
 }
 render();return {destroy(){active=false;}};
}
