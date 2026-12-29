import {esc,icon} from './ui.mjs'
const goals=[
 ['Debut','Termina 1 partida','play',s=>s.completed>=1],
 ['Triunfador','Gana 3 partidas','zap',s=>s.wins>=3],
 ['Explorador','Juega 5 juegos','grid',s=>s.games>=5],
 ['Estrella','Alcanza nivel 5','sparkles',s=>s.level>=5],
 ['Veterano','Termina 30 partidas','gamepad',s=>s.completed>=30],
 ['Leyenda','Alcanza nivel 20','cup',s=>s.level>=20]
]
export function journey({completed=0,wins=0,games=0}){
 const xp=completed*100+wins*50,level=1+Math.floor(xp/300)
 const medals=goals.map(([name,hint,mark,test])=>({name,hint,mark,earned:test({completed,wins,games,level})}))
 return {xp,level,remaining:300-xp%300,medals}
}
export function levelsHTML(stats){
 const {level,xp,remaining,medals}=journey(stats)
 return `<section class="level-panel"><div class="level-head"><div class="level-star">${level}</div><div><small>EXPERIENCIA · ${xp.toLocaleString('es-CL')} XP</small><h2>Nivel ${level}</h2></div></div>
 <progress max="300" value="${300-remaining}" aria-label="Experiencia del nivel"></progress>
 <b>Faltan ${remaining} XP para el nivel ${level+1}</b><p>+100 XP por terminar una partida · +50 por ganar</p></section>
 <section class="panel medal-case"><div><h2>Medallas</h2><b>${medals.filter(m=>m.earned).length} / ${medals.length}</b></div><ul>${medals.map(m=>`<li class="${m.earned?'earned':''}"><span aria-hidden="true">${icon(m.mark)}</span><strong>${esc(m.name)}</strong><small>${esc(m.hint)}</small><em>${m.earned?'Ganada':'Pendiente'}</em></li>`).join('')}</ul></section>`
}
