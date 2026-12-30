import {BINGO_FORMATS} from './bingo-modern.mjs'
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
export function normalizeBingoStats(v){
 if(!v||v.rules!==2||![30,75,90].includes(v.format)||![1,2,3].includes(v.cards)||!['solo','online'].includes(v.kind)||!['manual','auto'].includes(v.caller)||!['both','full'].includes(v.prize)||typeof v.ended!=='boolean'||typeof v.line!=='boolean'||typeof v.full!=='boolean'||typeof v.hasWinner!=='boolean'||typeof v.acted!=='boolean'||typeof v.claimed!=='boolean'||typeof v.competitive!=='boolean'||!v.acted)return null
 const f=BINGO_FORMATS[v.format]
 if(v.competitive&&v.kind!=='online')return null
 if(v.ended?!['claimed','exhausted','left'].includes(v.reason):v.reason!==null||v.full||v.hasWinner)return null
 if(!integer(v.called,0,v.format)||!integer(v.draws,0,v.called)||!integer(v.manual,0,v.cards*Math.min(v.called,f.numbers))||!integer(v.marked,0,v.cards*Math.min(v.called,f.numbers))||!integer(v.best,0,Math.min(v.called,f.numbers))||v.best>v.marked||v.marked>v.best*v.cards)return null
 if(v.caller==='auto'&&v.draws||v.line&&v.prize!=='both'||v.full&&(!v.hasWinner||v.best!==f.numbers)||v.hasWinner!==Boolean(v.ended&&v.reason==='claimed')||v.reason==='exhausted'&&v.called!==v.format)return null
 if((v.line||v.full)&&!v.claimed)return null
 if(v.claimed&&v.called<(v.prize==='full'?f.numbers:v.format===30?3:v.format===75?4:5))return null
 if(!v.manual&&!v.draws&&!v.line&&!v.full&&!v.claimed)return null
 const completed=v.ended&&v.reason!=='left',win=completed&&v.competitive&&v.hasWinner?v.full:null
 const score=300*Number(v.line)+1000*Number(v.full)
 return {rules:2,format:v.format,cards:v.cards,kind:v.kind,competitive:v.competitive,caller:v.caller,prize:v.prize,ended:v.ended,reason:v.reason,line:v.line,full:v.full,hasWinner:v.hasWinner,claimed:v.claimed===true,acted:true,called:v.called,draws:v.draws,manual:v.manual,marked:v.marked,best:v.best,completed,win,score}
}
export function bingoStatsOf(s){
 const b=s.bingo;if(b?.rules!==2||!b.acted)return null
 const ended=!!b.ended&&s.phase==='results',marks=b.marksByCard.map(m=>m.length)
 return normalizeBingoStats({rules:2,format:b.settings.bingoFormat,cards:b.cards.length,kind:s.code==='SOLO'?'solo':'online',competitive:!!b.competitive,caller:b.settings.bingoCaller,prize:b.settings.bingoPrize,ended,reason:ended?b.reason:null,line:b.lineWinners.includes(s.me),full:ended&&b.winners.includes(s.me),hasWinner:ended&&b.winners.length>0,claimed:!!b.claimed,acted:true,called:b.called.length,draws:b.draws,manual:b.manual,marked:marks.reduce((a,n)=>a+n,0),best:Math.max(0,...marks)})
}
export function bingoAbandonState(s){if(s?.phase!=='bingo'||s.bingo?.rules!==2||!bingoStatsOf(s))return null;return {...s,phase:'results',bingo:{...s.bingo,ended:true,reason:'left',winners:[],winner:null}}}
export function bingoProgressDetail(v){const s=normalizeBingoStats(v);if(!s)return '';return s.format+' bolitas · '+s.best+'/'+BINGO_FORMATS[s.format].numbers+' mejor cartón'+(s.line?' · Línea':'')+(s.full?' · Bingo':'')+(s.reason==='left'?' · Retirado':'')}
export function accumulateBingoStats(g,row){const s=normalizeBingoStats(row?.bingoStats);if(!s)return g;g.bingoManual=(g.bingoManual||0)+s.manual;g.bingoLines=(g.bingoLines||0)+Number(s.line);g.bingoFull=(g.bingoFull||0)+Number(s.full);g.bingoDraws=(g.bingoDraws||0)+s.draws;g.bingoFormats??={};if(s.completed)g.bingoFormats[s.format]=true;g.bingoFormatCount=Object.keys(g.bingoFormats).length;if(s.completed&&s.cards===3)g.bingoTriple=(g.bingoTriple||0)+1;return g}
export function bingoAchievementMedals(g={},all=false){return [['🎱','Primera marca',g.bingoManual>=1],['✨','¡Línea!',g.bingoLines>=1],['🏅','Cartón completo',g.bingoFull>=1],['🖐️','100 marcas propias',g.bingoManual>=100],['🎴','Triple cartón',g.bingoTriple>=3],['🌟','Tres modalidades',g.bingoFormatCount>=3]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(m=>all||m.earned)}
