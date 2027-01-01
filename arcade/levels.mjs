import {accumulateOrchardStats,orchardAchievementMedals} from './snake-orchard-core.mjs'
import {accumulateOracleStats,oracleAchievementMedals} from './oracle-chance-core.mjs'
import {accumulateCentralStats,centralAchievementMedals} from './central-routes-core.mjs'
import {accumulateTrainStats,trainAchievementMedals} from './train-case-core.mjs'
import {accumulateAuroraStats,auroraAchievementMedals} from './aurora-core.mjs'
import {accumulateNightStats,nightAchievementMedals} from './night-delivery-progress.mjs'
import {accumulateMeadowStats,meadowAchievementMedals} from './meadow-magic-progress.mjs'
import {accumulatePizzaFestivalStats,pizzaFestivalAchievementMedals} from './pizza-festival-progress.mjs'
import {accumulatePenaltyCupStats,penaltyCupAchievementMedals} from './penalty-cup-progress.mjs'
import {accumulateTriviaStats,triviaAchievementMedals} from './trivia-progress.mjs';
import {accumulatePartyStats,partyAchievementMedals} from './party-progress.mjs';
import {accumulateBalanceStats,balanceAchievementMedals} from './balance-progress.mjs';
import {accumulateStroopStats,stroopAchievementMedals} from './stroop-progress.mjs';
import {accumulateSpyStats,spyAchievementMedals} from './impostor-progress.mjs';
import {accumulateGolfStats,golfAchievementMedals} from './golf-progress.mjs'
import {accumulatePoolStats,poolAchievementMedals} from './pool-progress.mjs'
import {accumulateDominoStats,dominoAchievementMedals} from './domino-progress.mjs'
import {accumulateBowlingStats,bowlingAchievementMedals} from './bowling-progress.mjs'
import {accumulateSaltoStats,saltoAchievementMedals} from './salto-progress.mjs'
import {accumulateBachStats,bachAchievementMedals} from './bach-progress.mjs'
import {accumulateBingoStats,bingoAchievementMedals} from './bingo-progress.mjs'
import {accumulateCruciStats,cruciAchievementMedals} from './cruci-progress.mjs'
import {accumulateLudoStats,ludoAchievementMedals} from './ludo-progress.mjs'
import {accumulateMotorStats,motorAchievementMedals} from './motor-progress.mjs'
import {accumulateFootballStats,footballAchievementMedals} from './football-progress.mjs'
import {accumulateBlindStats,blindAchievementMedals} from './blind-progress.mjs'
import {accumulateGalleryStats,galleryAchievementMedals} from './gallery-progress.mjs'
import {accumulatePartsStats,partsAchievementMedals} from './parts-progress.mjs'
import {accumulateRetroStats,retroAchievementMedals} from './snake-retro-progress.mjs'
import {accumulateFormulaStats,formulaAchievementMedals} from './formula-progress.mjs'
import {accumulateHockeyStats,hockeyAchievementMedals} from './hockey-progress.mjs'
import {accumulateCrossStats,crossAchievementMedals} from './cross-progress.mjs'
import {accumulateSerpentStats,serpentAchievementMedals} from './serpent-progress.mjs'
import {accumulateVoteStats,voteAchievementMedals} from './vote-progress.mjs'
import {accumulateOddStats,oddAchievementMedals} from './odd-progress.mjs'
import {esc,icon} from './ui.mjs'
import {accumulateFruitStats,fruitAchievementMedals} from './fruit-progress.mjs'
import {accumulateTowerStats,towerAchievementMedals} from './tower-progress.mjs'
import {accumulateFloorStats,floorAchievementMedals} from './floor-progress.mjs'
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

// Every game gets its own medals; no comparing incomparable game scores.
const gameGoals=[['🥉','Debut',s=>s.completed>=1],['🥈','Constancia',s=>s.completed>=5],['🥇','Campeón',s=>s.wins>=3],['🏆','Maestro',s=>s.completed>=20&&s.wins>=10]]
export function gameMedals(stats={}){const completed=Math.max(0,Number(stats.completed)||0),wins=Math.max(0,Number(stats.wins)||0);return [...gameGoals.map(([mark,name,earned])=>({mark,name,earned:earned({completed,wins})})).filter(m=>m.earned),...orchardAchievementMedals(stats),...oracleAchievementMedals(stats),...centralAchievementMedals(stats),...trainAchievementMedals(stats),...auroraAchievementMedals(stats),...nightAchievementMedals(stats),...meadowAchievementMedals(stats),...pizzaFestivalAchievementMedals(stats),...penaltyCupAchievementMedals(stats),...floorAchievementMedals(stats),...fruitAchievementMedals(stats),...towerAchievementMedals(stats),...oddAchievementMedals(stats),...voteAchievementMedals(stats),...serpentAchievementMedals(stats),...crossAchievementMedals(stats),...hockeyAchievementMedals(stats),...formulaAchievementMedals(stats),...retroAchievementMedals(stats),...partsAchievementMedals(stats),...galleryAchievementMedals(stats),...blindAchievementMedals(stats),...footballAchievementMedals(stats),...motorAchievementMedals(stats),...saltoAchievementMedals(stats),...bowlingAchievementMedals(stats),...dominoAchievementMedals(stats),...poolAchievementMedals(stats),...triviaAchievementMedals(stats),...partyAchievementMedals(stats),...balanceAchievementMedals(stats),...stroopAchievementMedals(stats),...spyAchievementMedals(stats),...golfAchievementMedals(stats),...ludoAchievementMedals(stats),...bingoAchievementMedals(stats),...bachAchievementMedals(stats),...cruciAchievementMedals(stats)]}
export function gameMedalsHTML(stats={}){const medals=gameMedals(stats),level=journey({completed:Math.max(0,Number(stats.completed)||0),wins:Math.max(0,Number(stats.wins)||0)}).level;return '<span class="game-medals" aria-label="Nivel y medallas del juego"><small class="badge">Nivel '+level+'</small> '+medals.map(m=>'<span title="'+esc(m.name)+'" aria-label="'+esc(m.name)+'">'+m.mark+'</span>').join('')+'</span>'}
export function progressGameMedals(rows=[]){const map=new Map();for(const r of rows){if(!r?.mode)continue;const g=map.get(r.mode)||{mode:r.mode,completed:0,wins:0,score:0,played:0};g.completed+=Number(r.completed===true);g.wins+=Number(r.win===true);g.score+=Number(r.score)||0;g.played++;if(r.mode==='snake-mini')accumulateOrchardStats(g,r);if(r.mode==='luck')accumulateOracleStats(g,r);if(r.mode==='central')accumulateCentralStats(g,r);if(r.mode==='casefile')accumulateTrainStats(g,r);if(r.mode==='aurora')accumulateAuroraStats(g,r);if(r.mode==='road')accumulateNightStats(g,r);if(r.mode==='meadow')accumulateMeadowStats(g,r);if(r.mode==='pizza')accumulatePizzaFestivalStats(g,r);if(r.mode==='penales')accumulatePenaltyCupStats(g,r);if(r.mode==='floor')accumulateFloorStats(g,r);if(r.mode==='fruit')accumulateFruitStats(g,r);if(r.mode==='tower')accumulateTowerStats(g,r);if(r.mode==='odd')accumulateOddStats(g,r);if(r.mode==='vote')accumulateVoteStats(g,r);if(r.mode==='snake-online')accumulateSerpentStats(g,r);if(r.mode==='cross')accumulateCrossStats(g,r);if(r.mode==='hockey')accumulateHockeyStats(g,r);if(r.mode==='formula')accumulateFormulaStats(g,r);if(r.mode==='snake')accumulateRetroStats(g,r);if(r.mode==='partes')accumulatePartsStats(g,r);if(r.mode==='galeria')accumulateGalleryStats(g,r);if(r.mode==='blind')accumulateBlindStats(g,r);if(r.mode==='football')accumulateFootballStats(g,r);if(r.mode==='motor')accumulateMotorStats(g,r);if(r.mode==='race')accumulateSaltoStats(g,r);if(r.mode==='bowling')accumulateBowlingStats(g,r);if(r.mode==='domino')accumulateDominoStats(g,r);if(r.mode==='pool')accumulatePoolStats(g,r);if(r.mode==='trivia')accumulateTriviaStats(g,r);if(r.mode==='party')accumulatePartyStats(g,r);if(r.mode==='balance')accumulateBalanceStats(g,r);if(r.mode==='stroop')accumulateStroopStats(g,r);if(r.mode==='impostor')accumulateSpyStats(g,r);if(r.mode==='golf')accumulateGolfStats(g,r);if(r.mode==='ludo')accumulateLudoStats(g,r);if(r.mode==='bingo')accumulateBingoStats(g,r);if(r.mode==='bachillerato')accumulateBachStats(g,r);if(r.mode==='cruci')accumulateCruciStats(g,r);map.set(r.mode,g)}return [...map.values()].sort((a,b)=>b.wins-a.wins||b.completed-a.completed||a.mode.localeCompare(b.mode))}
