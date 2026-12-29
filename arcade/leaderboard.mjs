import {MODES} from './catalog.mjs';
import {avatarThumbnail,sanitizeLook} from './characters.mjs';
import {levelsHTML} from './levels.mjs';
import {esc,icon,modal} from './ui.mjs';
const modes=[...MODES,{id:'duel',name:'Duelo en mesa'}].sort((a,b)=>a.name.localeCompare(b.name,'es'));
const format=n=>Math.max(0,Math.floor(Number(n)||0)).toLocaleString('es-CL');
const label=mode=>modes.find(m=>m.id===mode)?.name||'Juego';
export function rankingHTML(mode='trivia'){
 return `<section class="panel leaderboard" aria-labelledby="leaderboard-title"><header class="ranking-heading"><div class="ranking-trophy">${icon('cup')}</div><div><h2 id="leaderboard-title">Top 20 mundial</h2><p>Toca un nombre para ver sus medallas.</p></div></header><label class="field ranking-select">Clasificación por juego<select id="ranking-game">${modes.map(m=>`<option value="${esc(m.id)}" ${mode===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label><div class="ranking-caption"><strong id="ranking-name">${esc(label(mode))}</strong><button type="button" class="btn-text" id="ranking-refresh">Actualizar</button></div><div id="personal-rank"></div><div id="ranking-results" role="status" aria-live="polite"><p class="ranking-empty">Cargando clasificación…</p></div><p class="hint ranking-note">Puntos acumulados de partidas sincronizadas. En empates cuentan las victorias y las partidas terminadas. Incluye partidas locales y online; las marcas locales no se verifican contra trampas. Solo perfiles que permiten compartir su progreso.</p><form class="rank-search"><label class="field">Ver el progreso de otra persona<input class="input" name="player" placeholder="Nombre exacto del perfil" required maxlength="20"></label><button class="btn btn-outline">Buscar</button></form></section>`;
}
export function rankingRowsHTML(data,ownName=''){
 const list=Array.isArray(data?.players)?data.players.slice(0,20):[];
 if(!list.length)return '<div class="ranking-empty"><span aria-hidden="true">🏆</span><b>Aún no hay jugadores en este ranking</b><p>¡Juega, sincroniza tu progreso y sé de los primeros!</p></div>';
 return `<ol class="ranking-list" aria-label="Los 20 mejores jugadores">${list.map((p,i)=>{
  const self=!!ownName&&String(p.name)===ownName,rank=i+1,medal=['🥇','🥈','🥉'][i];
  return `<li><button type="button" data-player="${esc(p.name)}" class="ranking-row ${rank<=3?'ranking-podium':''} ${self?'ranking-self':''}"><span class="rank-no" aria-label="Puesto ${rank}">${medal||rank}</span><img src="${esc(avatarThumbnail(sanitizeLook(p.look)))}" alt="" width="46" height="46" loading="lazy"><div class="ranking-player"><b>${esc(p.name)}${self?' <span class="rank-you">Tú</span>':''}</b><small>${format(p.wins)} victorias · ${format(p.completed)} partidas terminadas</small></div><div class="ranking-points"><b>${format(p.score)}</b><small>pts</small></div></button></li>`;
 }).join('')}</ol><p class="ranking-count">${list.length} de 20 puestos ocupados</p>`;
}
export function personalHTML(data,rows,selected,cloud){
 const own=rows.filter(r=>r.mode===selected&&(r.score>0||r.total>0||r.completed))
 const score=own.reduce((n,r)=>n+Number(r.score||0),0)
 const shared=cloud.configured&&cloud.profile.shareProgress!==false&&!cloud.nameConflict
 const mine=shared&&data?.mine
 const message=!cloud.configured?'Guarda tu perfil y activa «Mostrar mi progreso» para entrar al Top.':cloud.nameConflict?'Elige un nombre disponible para sincronizar.':!shared?'Tu perfil es privado. Activa «Mostrar mi progreso» si quieres aparecer.':
 !own.length&&!mine?'Juega una partida para entrar en la clasificación.':
 !data?'Tu marca está guardada en este dispositivo.':!mine||score!==mine.score||own.length!==mine.played?'Hay resultados pendientes. Pulsa Actualizar para sincronizar.':'Puntos sincronizados'
 return `<div class="rank-card"><div><strong>${mine?'Tu puesto · #'+format(mine.rank):'En este dispositivo'}</strong><b>${format(mine?mine.score:score)} pts</b></div>
 ${mine&&score!==mine.score?`<small>En este dispositivo · ${format(score)} pts</small>`:''}<small>${message}</small>
 ${shared?'':'<button class="btn-text" data-action="customize-room">Configurar perfil</button>'}</div>`
}
function publicHTML({look,summary:s,name}){
 return `<div class="public-stats"><img src="${esc(avatarThumbnail(sanitizeLook(look)))}" width="64" height="64" alt=""><div><strong>${esc(name)}</strong><br>${format(s.completed)} terminadas · ${format(s.wins)} victorias</div></div>
 ${levelsHTML({...s,games:s.bestGames.length})}<h3>Progreso por juego</h3>${s.bestGames.map(g=>`<div class="public-game"><strong>${esc(label(g.mode))}</strong> · ${format(g.score)} pts<br><small>${format(g.completed)} terminadas · ${format(g.wins)} victorias</small></div>`).join('')||'<p>Aún no hay partidas.</p>'}`
}
export function wireRanking({root,request,mode='trivia',cloud,rows,onMode=()=>{},syncFirst=false,online=()=>globalThis.navigator?.onLine!==false}){
 const select=root.querySelector('#ranking-game'),refresh=root.querySelector('#ranking-refresh'),results=root.querySelector('#ranking-results'),heading=root.querySelector('#ranking-name'),personal=root.querySelector('#personal-rank')
 let generation=0
 async function show(name){
  const dialog=modal('Progreso público','<div id="public-summary" role="status">Buscando perfil…</div>')
  const slot=dialog.querySelector('#public-summary')
  try{slot.innerHTML=publicHTML(await request('profile/public?name='+encodeURIComponent(name.trim())))}
  catch(e){slot.textContent=e.status===404?'No encontramos un perfil público con ese nombre.':'No pudimos abrir este perfil. Revisa tu conexión.'}
 }
 root.querySelector('.rank-search').onsubmit=e=>{e.preventDefault();show(e.target.elements.player.value)}
 results.onclick=e=>{const b=e.target.closest('[data-player]');if(b)show(b.dataset.player)}
 async function update(sync=false){
  const selected=select.value||mode,id=++generation;onMode(selected);heading.textContent=label(selected)
  personal.innerHTML=personalHTML(null,rows,selected,cloud)
  if(!online()){refresh.disabled=false;results.innerHTML='<div class="ranking-empty"><b>Sin conexión</b><p>Tus puntos se guardan en este dispositivo.</p></div>';return}
  refresh.disabled=true;results.innerHTML='<p class="ranking-empty">Cargando clasificación…</p>'
  try {
   if(sync&&cloud.configured)await cloud.refresh()
   if(id!==generation||!results.isConnected)return
   const data=await request('profile/leaderboard?mode='+encodeURIComponent(selected),cloud.credential||null)
   if(id!==generation||!results.isConnected)return
   personal.innerHTML=personalHTML(data,rows,selected,cloud)
   results.innerHTML=rankingRowsHTML(data,data.mine?.name||'')
  }catch{if(id===generation&&results.isConnected)results.innerHTML='<div class="ranking-empty"><b>No se pudo cargar la clasificación.</b><p>Intenta actualizar cuando tengas señal.</p></div>'}
  finally{if(id===generation)refresh.disabled=false}
 }
 select.onchange=()=>update();refresh.onclick=()=>update(true);update(syncFirst);return update
}
