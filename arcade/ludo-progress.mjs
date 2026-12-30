import {LUDO_RULES,LUDO_VARIANTS,LUDO_CPU,LUDO_THEMES,ludoParticipated} from './ludo-modern.mjs'
const counters=['humanRolls','humanMoves','autoMoves','autoRolls','sixes','exits','captures','captured','goals','blocked','bonuses','distance']
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
export function normalizeLudoStats(v){
 if(!v||v.rules!==LUDO_RULES||!Object.hasOwn(LUDO_VARIANTS,v.variant)||!Object.hasOwn(LUDO_CPU,v.difficulty)||!Object.hasOwn(LUDO_THEMES,v.theme)||!['solo','shared','online'].includes(v.kind)||typeof v.ended!=='boolean'||typeof v.wonSeat!=='boolean')return null
 const format=LUDO_VARIANTS[v.variant],pieces=v.pieces;if(!Array.isArray(pieces)||pieces.length!==format.pieces||pieces.some(p=>!integer(p,-1,56)))return null
 if(v.ended?!['goal','forfeit','no-contest','left'].includes(v.reason):v.reason!==null||v.wonSeat)return null
 const stats={};for(const k of counters){if(!integer(v[k],0,k==='distance'?120000:20000))return null;stats[k]=v[k]}
 if(!(stats.humanRolls||stats.humanMoves)||stats.goals!==pieces.filter(p=>p===56).length||stats.humanMoves+stats.autoMoves>stats.humanRolls+stats.autoRolls||stats.sixes>stats.humanRolls+stats.autoRolls||stats.exits>stats.humanMoves+stats.autoMoves||stats.bonuses>stats.humanMoves+stats.autoMoves||stats.distance>(stats.humanMoves+stats.autoMoves)*6)return null
 if(v.wonSeat&&(['no-contest','left'].includes(v.reason)||v.reason==='goal'&&stats.goals<format.target))return null
 const completed=v.ended&&!['no-contest','left'].includes(v.reason),win=completed&&v.kind!=='shared'?v.wonSeat:null
 const score=v.ended&&!['no-contest','left'].includes(v.reason)?(v.wonSeat?1500:0)+pieces.reduce((n,x)=>n+Math.max(0,x)*3,0)+Math.min(200,stats.captures*40):0
 return {rules:LUDO_RULES,variant:v.variant,difficulty:v.difficulty,theme:v.theme,kind:v.kind,ended:v.ended,reason:v.reason,wonSeat:v.wonSeat,pieces:pieces.slice(),target:format.target,blockades:v.blockades===true,threeSixes:v.threeSixes===true,completed,win,score,...stats}
}
export function ludoStatsOf(state){
 const g=state.ludo,seat=g?.seats?.find(s=>s.id===state.me);if(g?.rules!==LUDO_RULES||!ludoParticipated(seat))return null
 const ended=state.phase==='results'&&g.ended===true
 return normalizeLudoStats({rules:LUDO_RULES,variant:g.variant,difficulty:g.difficulty,theme:g.theme,kind:state.settings.pass?'shared':state.code==='SOLO'?'solo':'online',ended,reason:ended?g.reason:null,wonSeat:ended&&g.winner===state.me,pieces:seat.pieces,blockades:g.blockades,threeSixes:g.threeSixes,...seat.stats})
}
// An explicit exit preserves the moves already played but cannot award a completed game.
export function ludoAbandonState(state){if(state?.phase!=='ludo'||state.ludo?.rules!==LUDO_RULES||!ludoStatsOf(state))return null;return {...state,phase:'results',ludo:{...state.ludo,ended:true,winner:null,reason:'left'}}}
export function ludoProgressDetail(value){const s=normalizeLudoStats(value);return s?s.goals+'/'+s.target+' metas · '+s.captures+' capturas · '+s.humanRolls+' tiradas propias'+(s.autoRolls?' · '+s.autoRolls+' automáticas':''):''}
export function accumulateLudoStats(g,row){const s=normalizeLudoStats(row?.ludoStats);if(!s)return g;for(const [a,b] of [['ludoCaptures','captures'],['ludoGoals','goals'],['ludoRolls','humanRolls'],['ludoMoves','humanMoves'],['ludoSixes','sixes'],['ludoExits','exits']])g[a]=(g[a]||0)+s[b];g.ludoVariants??={};if(s.completed)g.ludoVariants[s.variant]=true;g.ludoVariantCount=Object.keys(g.ludoVariants).length;if(s.completed&&s.autoRolls===0&&s.autoMoves===0)g.ludoTimely=(g.ludoTimely||0)+1;if(s.completed&&s.blockades)g.ludoBarrierGames=(g.ludoBarrierGames||0)+1;return g}
export function ludoAchievementMedals(g={},all=false){return [['🎲','Primera tirada',g.ludoRolls>=1],['🎯','A la meta',g.ludoGoals>=4],['💥','Cazafichas',g.ludoCaptures>=10],['⏱️','Siempre presente',g.ludoTimely>=3],['🛡️','Maestro de barreras',g.ludoBarrierGames>=3],['🏆','Tres modalidades',g.ludoVariantCount>=3]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(x=>all||x.earned)}
