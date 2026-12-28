import {MODES} from './catalog.mjs';
import {avatarThumbnail,sanitizeLook} from './characters.mjs';
import {esc,icon} from './ui.mjs';
const modes=[...MODES,{id:'duel',name:'Duelo en mesa'}].sort((a,b)=>a.name.localeCompare(b.name,'es'));
const format=n=>Math.max(0,Math.floor(Number(n)||0)).toLocaleString('es-CL');
const label=mode=>modes.find(m=>m.id===mode)?.name||'Juego';
export function rankingHTML(mode='trivia'){
 return `<section class="panel leaderboard" aria-labelledby="leaderboard-title"><header class="ranking-heading"><div class="ranking-trophy">${icon('cup')}</div><div><h2 id="leaderboard-title">Top 20 mundial</h2><p>Los mejores jugadores de cada juego</p></div></header><label class="field ranking-select">Clasificación por juego<select id="ranking-game">${modes.map(m=>`<option value="${esc(m.id)}" ${mode===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label><div class="ranking-caption"><strong id="ranking-name">${esc(label(mode))}</strong><button type="button" class="btn-text" id="ranking-refresh">Actualizar</button></div><div id="ranking-results" role="status" aria-live="polite"><p class="ranking-empty">Cargando clasificación…</p></div><p class="hint ranking-note">Puntos acumulados de partidas sincronizadas. En empates cuentan las victorias y las partidas terminadas. Incluye partidas locales y online; las marcas locales no se verifican contra trampas. Solo perfiles que permiten compartir su progreso.</p></section>`;
}
export function rankingRowsHTML(data,ownName=''){
 const list=Array.isArray(data?.players)?data.players.slice(0,20):[];
 if(!list.length)return '<div class="ranking-empty"><span aria-hidden="true">🏆</span><b>Aún no hay jugadores en este ranking</b><p>¡Juega, sincroniza tu progreso y sé de los primeros!</p></div>';
 return `<ol class="ranking-list" aria-label="Los 20 mejores jugadores">${list.map((p,i)=>{
  const self=String(p.name)===ownName,rank=i+1,medal=['🥇','🥈','🥉'][i];
  return `<li class="ranking-row ${rank<=3?'ranking-podium':''} ${self?'ranking-self':''}"><span class="rank-no" aria-label="Puesto ${rank}">${medal||rank}</span><img src="${esc(avatarThumbnail(sanitizeLook(p.look)))}" alt="" width="46" height="46" loading="lazy"><div class="ranking-player"><b>${esc(p.name)}${self?' <span class="rank-you">Tú</span>':''}</b><small>${format(p.wins)} victorias · ${format(p.completed)} partidas terminadas</small></div><div class="ranking-points"><b>${format(p.score)}</b><small>pts</small></div></li>`;
 }).join('')}</ol><p class="ranking-count">${list.length} de 20 puestos ocupados</p>`;
}
export function wireRanking({root,request,mode='trivia',ownName='',onMode=()=>{},online=()=>globalThis.navigator?.onLine!==false}){
 const select=root.querySelector('#ranking-game'),refresh=root.querySelector('#ranking-refresh'),results=root.querySelector('#ranking-results'),heading=root.querySelector('#ranking-name');
 let generation=0;
 async function update(){
  const selected=select.value||mode,id=++generation;onMode(selected);heading.textContent=label(selected);
  if(!online()){refresh.disabled=false;results.innerHTML='<div class="ranking-empty"><b>Sin conexión</b><p>Puedes seguir jugando. Tus puntos se sincronizarán al recuperar señal.</p></div>';return;}
  refresh.disabled=true;results.innerHTML='<p class="ranking-empty">Cargando clasificación…</p>';
  try {const data=await request('profile/leaderboard?mode='+encodeURIComponent(selected));if(id!==generation||!results.isConnected)return;results.innerHTML=rankingRowsHTML(data,ownName);}
  catch {if(id===generation&&results.isConnected)results.innerHTML='<div class="ranking-empty"><b>No se pudo cargar la clasificación.</b><p>Intenta actualizar cuando tengas señal.</p></div>';}
  finally{if(id===generation)refresh.disabled=false;}
 }
 select.addEventListener('change',update);refresh.addEventListener('click',update);update();return update;
}
