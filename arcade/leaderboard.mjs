import {motorAchievementMedals} from './motor-progress.mjs'
import {footballAchievementMedals} from './football-progress.mjs'
import {blindAchievementMedals} from './blind-progress.mjs'
import {galleryAchievementMedals} from './gallery-progress.mjs'
import {partsAchievementMedals} from './parts-progress.mjs'
import {retroAchievementMedals} from './snake-retro-progress.mjs'
import {formulaAchievementMedals} from './formula-progress.mjs'
import {hockeyAchievementMedals} from './hockey-progress.mjs'
import {crossAchievementMedals} from './cross-progress.mjs';
import {serpentAchievementMedals} from './serpent-progress.mjs';
import {voteAchievementMedals} from './vote-progress.mjs';
import {oddAchievementMedals} from './odd-progress.mjs';
import {MODES} from './catalog.mjs';
import {avatarThumbnail,sanitizeLook} from './characters.mjs';
import {levelsHTML,gameMedalsHTML} from './levels.mjs';
import {fruitAchievementMedals} from './fruit-progress.mjs';
import {towerAchievementMedals} from './tower-progress.mjs';
import {floorAchievementMedals} from './floor-progress.mjs';
import {esc,icon,modal,toast} from './ui.mjs';
import {cleanShareURL,tryNativeShare} from './share.mjs';
const modes=[...MODES,{id:'duel',name:'Duelo en mesa'}].sort((a,b)=>a.name.localeCompare(b.name,'es'));
const format=n=>Math.max(0,Math.floor(Number(n)||0)).toLocaleString('es-CL');
const label=mode=>modes.find(m=>m.id===mode)?.name||'Juego';
const motorExtra=(g,show=false)=>{if(g.mode!=='motor')return '';const summary=g.motorFinishes!=null?'<br><small>'+format(g.motorFinishes)+' metas · '+format(g.motorSpeed)+' km/h · '+format(g.motorSlides)+' derrapes · '+format(g.motorTours)+' grandes tours</small>':'';return summary+(show?'<div class="floor-achievements" aria-label="Logros de Costa Nitro">'+motorAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'')};
const footballExtra=(g,show=false)=>{if(g.mode!=='football')return '';const summary=g.footballGames!=null?'<br><small>'+format(g.footballGoals)+' goles · '+format(g.footballAssists)+' asistencias · '+format(g.footballSaves)+' atajadas · '+format(g.footballPitchCount)+'/3 estadios</small>':'';return summary+(show?'<div class="floor-achievements" aria-label="Logros especiales de Fútbol Arena 3D">'+footballAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'')};
const blindExtra=(g,show=false)=>{if(g.mode!=='blind')return '';const summary=g.blindGames!=null?'<br><small>'+format(g.blindBestWpm)+' ppm récord · '+format(g.blindCorrect)+' retos acertados · '+format(g.blindDifficultyCount)+'/3 dificultades</small>':'';return summary+(show?'<div class="floor-achievements" aria-label="Logros especiales de Teclado Ciego">'+blindAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'')};
const galleryExtra=(g,show=false)=>{if(g.mode!=='galeria')return '';const summary=g.galleryWorks!=null?'<br><small>'+format(g.galleryWorks)+' obras · Mejor nota '+(g.galleryBest/100).toFixed(2).replace('.',',')+'/5 · '+format(g.galleryModelCount)+'/18 modelos</small>':'';return summary+(show?'<div class="floor-achievements" aria-label="Logros especiales de Duelo de pinceles">'+galleryAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'')};
const partsExtra=(g,show=false)=>{if(g.mode!=='partes')return '';const r=g.partsWorks!=null?'<br><small>'+format(g.partsWorks)+' obras · '+format(g.partsPalette)+' colores · '+format(g.partsLessonCount)+'/12 modelos</small>':'';return r+(show?'<div class="floor-achievements" aria-label="Logros especiales de Dibujo sorpresa">'+partsAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'');};
const retroExtra=(g,show=false)=>{if(g.mode!=='snake')return '';const r=g.retroBest!=null?'<br><small>'+format(g.retroBest)+' frutas récord · '+format(g.retroGold)+' doradas · '+format(g.retroModeCount)+'/3 modos</small>':'';return r+(show?'<div class="floor-achievements" aria-label="Logros especiales de Serpiente retro">'+retroAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'');};
const formulaExtra=(g,show=false)=>{if(g.mode!=='formula')return '';const r=g.formulaPeak!=null?'<br><small>'+format(g.formulaPeak)+' km/h · '+format(g.formulaClean)+' vueltas limpias · '+format(g.formulaOvertakes)+' adelantamientos · '+format(g.formulaTrackCount)+'/4 circuitos</small>':'';return r+(show?'<div class="floor-achievements" aria-label="Logros especiales de Fórmula GP">'+formulaAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'');};
const hockeyExtra=(g,showGoals=false)=>{if(g.mode!=='hockey')return '';const r=g.hockeyGoals!=null?'<br><small>'+format(g.hockeyGoals)+' goles · '+format(g.hockeySaves)+' atajadas · '+format(g.hockeyBanks)+' de rebote · '+format(g.hockeyArenaCount)+'/3 pistas</small>':'';const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de Hockey">'+hockeyAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';return r+goals;};
const crossExtra=(g,showGoals=false)=>{
 if(g.mode!=='cross')return '';
 const record=g.crossBest!=null?'<br><small>Récord: '+format(g.crossBest)+'/24 · '+format(g.crossBestClean)+' saltos sin caer · '+format(g.crossRouteCount)+'/3 rutas'+(g.crossFastestMs!=null?' · '+(g.crossFastestMs/1000).toFixed(1)+' s':'')+'</small>':'';
 const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de Cruza el caos">'+crossAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';
 return record+goals;
};
const serpentExtra=(g,showGoals=false)=>{
 if(g.mode!=='snake-online')return '';
 const record=g.serpentBestFood!=null?'<br><small>Récord: '+format(g.serpentBestFood)+' frutas · '+format(g.serpentGold)+' doradas · '+format(g.serpentBestLength)+' de longitud · '+format(g.serpentMapCount)+'/3 arenas</small>':'';
 const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de Serpiente">'+serpentAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';
 return record+goals;
};
const voteExtra=(g,showGoals=false)=>{
 if(g.mode!=='vote')return '';
 const record=g.voteTotalParticipations!=null?'<br><small>Participación: '+format(g.voteTotalParticipations)+' votos válidos · '+format(g.votePackCount)+'/5 colecciones</small>':'';
 const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de votación">'+voteAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';
 return record+goals;
};
const oddExtra=(g,showGoals=false)=>{
 if(g.mode!=='odd')return '';
 const record=g.oddBestCorrect!=null?'<br><small>Récord: '+format(g.oddBestCorrect)+' aciertos · ×'+format(g.oddBestStreak)+' racha · '+format(g.oddFamilyCount)+'/8 familias'+(g.oddBestAccuracy!=null?' · '+format(g.oddBestAccuracy)+'% precisión (8+ aciertos)':'')+'</small>':'';
 const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de Encuentra al diferente">'+oddAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';
 return record+goals;
};
const towerExtra=(g,showGoals=false)=>{
 if(g.mode!=='tower')return '';
 const record=g.towerBestHeight!=null?'<br><small>Récord: '+format(g.towerBestHeight)+' pisos · ×'+format(g.towerBestStreak)+' perfectos seguidos'+(g.towerStableWidth!=null?' · '+format(g.towerStableWidth)+'% ancho a 10 pisos':'')+'</small>':'';
 const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de Torre">'+towerAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';
 return record+goals;
};
const fruitExtra=(g,showGoals=false)=>{
 if(g.mode!=='fruit')return '';
 const record=g.fruitBestCut!=null?'<br><small>Récord: '+format(g.fruitBestCut)+' frutas · ×'+format(g.fruitBestCombo)+' combo · '+format(g.fruitBestCoverage)+'% cosecha'+(g.fruitBestTypes!=null?' · '+format(g.fruitBestTypes)+'/9 tipos':'')+'</small>':'';
 const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de Corta frutas">'+fruitAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';
 return record+goals;
};
const floorExtra=(g,showGoals=false)=>{
 if(g.mode!=='floor')return '';
 const record=g.floorBestMs!=null?'<br><small>Récord: '+(Number(g.floorBestMs)/1000).toFixed(1)+' s · '+format(g.floorBestLandings)+(Number(g.floorBestLandings)===1?' aterrizaje':' aterrizajes')+' · '+format(g.floorMapsCount)+'/3 arenas</small>':'';
 const goals=showGoals?'<div class="floor-achievements" aria-label="Logros especiales de Piso">'+floorAchievementMedals(g,true).map(m=>'<span class="floor-achievement '+(m.earned?'earned':'')+'">'+m.mark+' '+esc(m.name)+' · '+(m.earned?'Ganado':'Pendiente')+'</span>').join('')+'</div>':'';
 return record+goals;
};
export function rankingHTML(mode='trivia'){
 return `<section class="panel leaderboard" aria-labelledby="leaderboard-title"><header class="ranking-heading"><div class="ranking-trophy">${icon('cup')}</div><div><h2 id="leaderboard-title">Top 20 mundial</h2><p>Toca un nombre para ver sus medallas.</p></div></header><label class="field ranking-select">Clasificación por juego<select id="ranking-game">${modes.map(m=>`<option value="${esc(m.id)}" ${mode===m.id?'selected':''}>${esc(m.name)}</option>`).join('')}</select></label><div class="ranking-caption"><strong id="ranking-name">${esc(label(mode))}</strong><button type="button" class="btn-text" id="ranking-refresh">Actualizar</button></div><div id="personal-rank"></div><div id="ranking-results" role="status" aria-live="polite"><p class="ranking-empty">Cargando clasificación…</p></div><p class="hint ranking-note">Puntos acumulados de partidas sincronizadas. En empates cuentan las victorias y las partidas terminadas. Incluye partidas locales y online; las marcas locales no se verifican contra trampas. Solo perfiles que permiten compartir su progreso.</p><form class="rank-search"><label class="field">Ver el progreso de otra persona<input class="input" name="player" placeholder="Nombre exacto del perfil" required maxlength="20"></label><button class="btn btn-outline">Buscar</button></form></section>`;
}
export function rankingRowsHTML(data,ownName=''){
 const list=Array.isArray(data?.players)?data.players.slice(0,20):[];
 if(!list.length)return '<div class="ranking-empty"><span aria-hidden="true">🏆</span><b>Aún no hay jugadores en este ranking</b><p>¡Juega, sincroniza tu progreso y sé de los primeros!</p></div>';
 return `<ol class="ranking-list" aria-label="Los 20 mejores jugadores">${list.map((p,i)=>{
  const self=!!ownName&&String(p.name)===ownName,rank=i+1,medal=['🥇','🥈','🥉'][i];
  return `<li><button type="button" data-player="${esc(p.name)}" class="ranking-row ${rank<=3?'ranking-podium':''} ${self?'ranking-self':''}"><span class="rank-no" aria-label="Puesto ${rank}">${medal||rank}</span><img src="${esc(avatarThumbnail(sanitizeLook(p.look)))}" alt="" width="46" height="46" loading="lazy"><div class="ranking-player"><b>${esc(p.name)}${self?' <span class="rank-you">Tú</span>':''}</b><small>${data?.mode==='vote'?format(p.completed)+(p.completed===1?' junta terminada':' juntas terminadas'):format(p.wins)+' victorias · '+format(p.completed)+' partidas terminadas'}</small></div><div class="ranking-points"><b>${format(p.score)}</b><small>${data?.mode==='vote'?'pts de participación':'pts'}</small></div></button></li>`;
 }).join('')}</ol><p class="ranking-count">${list.length} de 20 puestos ocupados</p>`;
}
export function gameMedalsSection(stats){return '<section class="panel medal-case"><h2>Medallas por juego</h2><p class="hint">Debut: 1 partida · Constancia: 5 partidas · Campeón: 3 victorias · Maestro: 20 partidas y 10 victorias.</p>'+ (stats.filter(x=>x.completed||x.wins).map(g=>'<div class="public-game"><strong>'+esc(label(g.mode))+'</strong> '+gameMedalsHTML(g)+'<br><small>'+format(g.completed)+' terminadas'+(g.mode==='vote'?' · Sin ganadores':' · '+format(g.wins)+' victorias')+'</small>'+floorExtra(g,true)+fruitExtra(g,true)+towerExtra(g,true)+oddExtra(g,true)+voteExtra(g,true)+serpentExtra(g,true)+crossExtra(g,true)+hockeyExtra(g,true)+formulaExtra(g,true)+retroExtra(g,true)+partsExtra(g,true)+galleryExtra(g,true)+blindExtra(g,true)+footballExtra(g,true)+motorExtra(g,true)+'</div>').join('')||'<p>Aún no tienes medallas por juego.</p>')+'</section>'}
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
export function profileShareURL(base,name){const u=cleanShareURL(base);u.searchParams.set('perfil',String(name).trim());return u.href}
export function publicHTML({look,summary:s,name}){
 if(!s||!Array.isArray(s.bestGames))return '<p>Este perfil no comparte su progreso.</p>';
 return `<div class="public-stats"><img src="${esc(avatarThumbnail(sanitizeLook(look)))}" width="64" height="64" alt=""><div><strong>${esc(name)}</strong><br>${format(s.completed)} terminadas · ${format(s.wins)} victorias</div></div>
 ${levelsHTML({...s,games:s.bestGames.length})}<h3>Progreso por juego</h3>${s.bestGames.map(g=>`<div class="public-game"><strong>${esc(label(g.mode))}</strong> ${gameMedalsHTML(g)} · ${format(g.score)} pts<br><small>${format(g.completed)} terminadas${g.mode==='vote'?' · Sin ganadores':' · '+format(g.wins)+' victorias'}</small>${floorExtra(g)}${fruitExtra(g)}${towerExtra(g)}${oddExtra(g)}${voteExtra(g)}${serpentExtra(g)}${crossExtra(g)}${hockeyExtra(g)}${formulaExtra(g)}${retroExtra(g)}${partsExtra(g)}${galleryExtra(g)}${blindExtra(g)+footballExtra(g)+motorExtra(g)}</div>`).join('')||'<p>Aún no hay partidas.</p>'}`
}
export function showPublicProfile(name,request){
 const dialog=modal('Progreso público','<div id="public-summary" role="status">Buscando perfil…</div>')
 const slot=dialog.querySelector('#public-summary')
 ;(async()=>{try{
  const data=await request('profile/public?name='+encodeURIComponent(String(name).trim()))
  if(!slot.isConnected)return
  slot.innerHTML=publicHTML(data)
  if(!data.summary)return
  const url=profileShareURL(location.href,data.name),button=document.createElement('button')
  button.className='btn btn-outline full';button.textContent='Compartir perfil'
  button.onclick=async()=>{const result=await tryNativeShare({title:data.name+' · GameQuiz',text:'Mi perfil y medallas en GameQuiz',url});if(result==='fallback'){try{await navigator.clipboard.writeText(url);toast('Enlace del perfil copiado.')}catch{const input=document.createElement('input');input.className='input';input.value=url;input.readOnly=true;input.setAttribute('aria-label','Enlace público');slot.append(input);input.focus();input.select()}}}
  slot.append(button)
 }catch(e){if(slot.isConnected)slot.textContent=e.status===404?'No encontramos un perfil público con ese nombre.':'No pudimos abrir este perfil. Revisa tu conexión.'}})()
 return dialog
}
export function wireRanking({root,request,mode='trivia',cloud,rows,onMode=()=>{},syncFirst=false,online=()=>globalThis.navigator?.onLine!==false}){
 const select=root.querySelector('#ranking-game'),refresh=root.querySelector('#ranking-refresh'),results=root.querySelector('#ranking-results'),heading=root.querySelector('#ranking-name'),personal=root.querySelector('#personal-rank')
 let generation=0
 const show=name=>showPublicProfile(name,request);
 root.querySelector('.rank-search').onsubmit=e=>{e.preventDefault();show(e.target.elements.player.value)}
 results.onclick=e=>{const b=e.target.closest('[data-player]');if(b)show(b.dataset.player)}
 async function update(sync=false){
  const selected=select.value||mode,id=++generation;onMode(selected);heading.textContent=label(selected);root.querySelector('.ranking-note').textContent=selected==='vote'?'Participación de juntas sincronizadas (10 puntos por voto válido en las nuevas rondas). No hay ganadores ni votos individuales públicos. Solo perfiles que permiten compartir su progreso.':selected==='blind'?'Clasificación general de puntos acumulados: combina dificultades y modalidades de todas las versiones. Para comparar una misma modalidad, mira tus récords individuales y en línea antes de jugar. Incluye resultados locales no verificados contra trampas.':'Puntos acumulados de partidas sincronizadas. En empates cuentan las victorias y las partidas terminadas. Incluye partidas locales y online; las marcas locales no se verifican contra trampas. Solo perfiles que permiten compartir su progreso.'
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
