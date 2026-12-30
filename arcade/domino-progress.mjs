import {DOMINO_FORMATS,DOMINO_VARIANTS,DOMINO_SKILLS,DOMINO_THEMES,modernDominoTiles,dominoHandSize} from './domino-modern.mjs';
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const count=f=>f==='single'?1:f==='three'?3:5;
export function normalizeDominoStats(v){
 if(v?.rules!==2||![6,9,10].includes(v.max)||!Object.hasOwn(DOMINO_FORMATS,v.format)||!Object.hasOwn(DOMINO_VARIANTS,v.variant)||!Object.hasOwn(DOMINO_SKILLS,v.difficulty)||!Object.hasOwn(DOMINO_THEMES,v.theme)||![2,3,4].includes(v.seats)||v.variant==='teams'&&v.seats!==4||!['solo','online'].includes(v.kind)||![true,false].includes(v.ended)||![true,false].includes(v.completed)||![null,true,false].includes(v.win)||v.completed&&!v.ended||v.win!==null&&!v.completed||!Array.isArray(v.records)||!v.records.length||v.records.length>count(v.format)||v.completed&&v.records.length!==count(v.format))return null;
 const maxTiles=modernDominoTiles(v.max).length,allPips=v.max*maxTiles,records=[],s={score:0,played:0,manual:0,draws:0,passes:0,doubles:0,twoEnds:0,unloaded:0,auto:0,blocked:0,wins:0};
 for(const [i,r] of v.records.entries()){
  if(!r||r.round!==i+1||!['empty','blocked'].includes(r.reason)||typeof r.won!=='boolean'||!int(r.points,0,allPips)||!r.won&&r.points!==0||!int(r.pips,0,allPips)||!int(r.count,0,maxTiles))return null;
  const keys=['played','manual','draws','passes','doubles','twoEnds','unloaded','auto'];
  if(!keys.every(k=>int(r[k],0,k==='unloaded'?allPips:k==='manual'||k==='auto'||k==='passes'?maxTiles*5:maxTiles))||r.manual+r.auto!==r.played+r.draws+r.passes||r.doubles>r.played||r.twoEnds>r.played||r.unloaded>r.played*2*v.max||r.pips>r.count*2*v.max||r.reason==='blocked'&&r.count===0)return null;
  if(v.variant!=='draw'&&r.draws||r.count!==dominoHandSize(v.max)+r.draws-r.played||r.count===0&&!r.won)return null;
  const out={round:r.round,reason:r.reason,points:r.points,pips:r.pips,count:r.count,won:r.won,...Object.fromEntries(keys.map(k=>[k,r[k]]))};records.push(out);s.score+=r.points;s.wins+=Number(r.won);s.blocked+=Number(r.reason==='blocked'&&r.won);for(const k of keys)s[k]+=r[k];
 }
 if(!s.manual||v.win===true&&!s.wins)return null;
 return {rules:2,max:v.max,format:v.format,variant:v.variant,difficulty:v.difficulty,theme:v.theme,seats:v.seats,kind:v.kind,ended:v.ended,completed:v.completed,win:v.win,records,...s};
}
export function dominoStatsOf(state){
 const d=state.domino,c=d?.settings,seat=d?.seats?.find(s=>s.id===state.me);if(!c||!seat||!d.records.length)return null;
 return normalizeDominoStats({rules:2,max:d.max,format:c.dominoFormat,variant:c.dominoVariant,difficulty:c.dominoDifficulty,theme:c.dominoTheme,seats:d.seats.length,kind:state.code==='SOLO'?'solo':'online',ended:d.finished,completed:d.finished&&d.reason==='completed',win:d.finished&&d.reason==='completed'&&d.outcome?.competitive&&!seat.left?(d.outcome.tied&&d.winners.includes(state.me)?null:d.winners.includes(state.me)):null,
 records:d.records.filter(r=>r.me).map(r=>({round:r.round,reason:r.reason,points:r.me.points,pips:r.me.pips,count:r.me.count,won:r.me.won,...r.me.stats}))});
}
export function dominoProgressDetail(stats){const s=normalizeDominoStats(stats);return s?s.records.length+'/'+count(s.format)+' rondas · '+s.played+(s.played===1?' ficha · ':' fichas · ')+s.wins+(s.wins===1?' ganada':' ganadas')+(s.ended&&!s.completed?' · Retirada':''):''}
export function accumulateDominoStats(g,row){const s=normalizeDominoStats(row.dominoStats);if(!s)return g;g.dominoPlayed=(g.dominoPlayed||0)+s.played;g.dominoDoubles=(g.dominoDoubles||0)+s.doubles;g.dominoWins=(g.dominoWins||0)+s.wins;g.dominoBlocked=(g.dominoBlocked||0)+s.blocked;g.dominoClean=(g.dominoClean||0)+Number(s.completed&&!s.auto);g.dominoPairWins=(g.dominoPairWins||0)+Number(s.completed&&s.variant==='teams'&&s.win===true);g.dominoBigWins=(g.dominoBigWins||0)+Number(s.completed&&s.max===10&&s.win===true);return g}
export function dominoAchievementMedals(g,pending=false){return [['🀱','Primeras 25 fichas',g.dominoPlayed>=25],['🎲','Maestro del doble',g.dominoDoubles>=10],['🏆','Cinco rondas ganadas',g.dominoWins>=5],['🔒','Mesa cerrada',g.dominoBlocked>=1],['🧠','Sin turnos automáticos',g.dominoClean>=1],['🤝','Pareja ganadora',g.dominoPairWins>=1],['💎','Rey del Chancho 10',g.dominoBigWins>=1]].filter(x=>pending||x[2]).map(([mark,name,earned])=>({mark,name,earned:!!earned}))}
