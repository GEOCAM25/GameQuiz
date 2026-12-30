import {POOL_VARIANTS,POOL_CPU,POOL_FORMATS} from './pool-modern.mjs';
import {POOL_CLOTH,POOL_THEME} from './pool-modern-physics.mjs';
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
export function normalizePoolStats(v){
 if(v?.rules!==2||!Object.hasOwn(POOL_VARIANTS,v.variant)||!Object.hasOwn(POOL_FORMATS,v.series)||!Object.hasOwn(POOL_CPU,v.difficulty)||!Object.hasOwn(POOL_CLOTH,v.cloth)||!Object.hasOwn(POOL_THEME,v.theme)||!['solo','online'].includes(v.kind)||!['full','short','off'].includes(v.guide)||typeof v.call!=='boolean'||typeof v.strict!=='boolean'||typeof v.ended!=='boolean'||typeof v.completed!=='boolean'||v.completed&&!v.ended||![null,true,false].includes(v.win)||v.win!==null&&!v.completed||!Array.isArray(v.records)||!v.records.length||v.records.length>v.series)return null;
 const bmax=v.variant==='normal'?15:v.variant==='nine'?9:7,needed=(v.series+1)/2,records=[],sum={shots:0,manual:0,legal:0,potted:0,fouls:0,scratches:0,banks:0,breakPotted:0,maxRun:0,placements:0,called:0,timeouts:0,wins:0,losses:0,ties:0,clean:0};
 const keys=['shots','manual','legal','potted','fouls','scratches','banks','breakPotted','maxRun','placements','called','timeouts'];
 for(const [i,r] of v.records.entries()){
  if(!r||r.frame!==i+1||!['me','rival','tie'].includes(r.winner)||sum.wins>=needed||sum.losses>=needed||!keys.every(k=>int(r[k],0,['potted','banks','breakPotted','maxRun'].includes(k)?bmax:k==='called'?1:5000)))return null;
  if(r.manual>r.shots||r.scratches>r.fouls||r.legal+r.fouls!==r.shots+r.timeouts||r.banks>r.potted||r.breakPotted>r.potted||r.maxRun>r.potted||r.called&&(v.variant!=='normal'||!v.call||r.winner!=='me'))return null;
  const safe={frame:r.frame,winner:r.winner,...Object.fromEntries(keys.map(k=>[k,r[k]]))};records.push(safe);for(const k of keys)sum[k]=k==='maxRun'?Math.max(sum[k],r[k]):sum[k]+r[k];
  sum.wins+=Number(r.winner==='me');sum.losses+=Number(r.winner==='rival');sum.ties+=Number(r.winner==='tie');sum.clean+=Number(r.fouls===0&&r.manual>0);
 }
 if(!sum.manual||v.completed!==(v.ended&&(records.length===v.series||sum.wins>=needed||sum.losses>=needed))||v.win!==null&&(v.win!==(sum.wins>sum.losses)||sum.wins===sum.losses))return null;
 return {rules:2,variant:v.variant,series:v.series,difficulty:v.difficulty,cloth:v.cloth,theme:v.theme,guide:v.guide,call:v.call,strict:v.strict,kind:v.kind,ended:v.ended,completed:v.completed,win:v.win,records,...sum,score:sum.wins*1000+sum.potted*100};
}
export function poolStatsOf(state){
 const g=state.pool,c=g?.settings,idx=g?.ids?.indexOf(state.me);if(!c||idx==null||idx<0||!g.records.length)return null;
 const end=g.finished,complete=end&&g.outcome?.reason==='completed',win=complete&&g.outcome.competitive&&g.winner!==-1?g.winner===idx:null;
 return normalizePoolStats({rules:2,variant:g.variant,series:g.series,difficulty:c.poolCPU,cloth:c.poolCloth,theme:c.poolTheme,guide:c.poolGuide,call:c.poolCall,strict:c.poolStrictBreak,kind:state.code==='SOLO'?'solo':'online',ended:!!end,completed:!!complete,win,
 records:g.records.map(r=>({frame:r.frame,winner:r.winner===-1?'tie':r.winner===idx?'me':'rival',...r.stats[idx]}))});
}
export const poolProgressDetail=s=>{s=normalizePoolStats(s);return s?s.records.length+'/'+s.series+' mesas · '+s.potted+' bolas · '+s.fouls+' faltas · '+s.wins+' ganadas'+(s.ended&&!s.completed?' · Retirada':''):''}
export function accumulatePoolStats(g,row){const s=normalizePoolStats(row.poolStats);if(!s)return g;g.poolBalls=(g.poolBalls||0)+s.potted;g.poolBank=(g.poolBank||0)+s.banks;g.poolBreak=Math.max(g.poolBreak||0,...s.records.map(r=>r.breakPotted));g.poolRun=Math.max(g.poolRun||0,s.maxRun);g.poolClean=(g.poolClean||0)+s.clean;g.poolCalled=(g.poolCalled||0)+s.called;g.poolNine=(g.poolNine||0)+Number(s.variant==='nine'&&s.win===true);g.poolSeriesWin=(g.poolSeriesWin||0)+Number(s.series>=3&&s.win===true);return g}
export function poolAchievementMedals(g,pending=false){return [['🎱','Diez bolas embocadas',g.poolBalls>=10],['🎯','Tres tiros a banda',g.poolBank>=3],['💥','Saque triple',g.poolBreak>=3],['🔥','Racha de cuatro',g.poolRun>=4],['🛡️','Mesa sin faltas',g.poolClean>=1],['📍','Tronera anunciada',g.poolCalled>=1],['9️⃣','Maestro de bola 9',g.poolNine>=1],['🏆','Serie ganadora',g.poolSeriesWin>=1]].filter(x=>pending||x[2]).map(([mark,name,earned])=>({mark,name,earned:!!earned}))}
