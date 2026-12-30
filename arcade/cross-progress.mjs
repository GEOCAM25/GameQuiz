import {CROSS_ROUTES,CROSS_PACES} from './cross-modern.mjs';
const int=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):null;
export function normalizeCrossStats(v){
 if(!v||typeof v!=='object'||v.rules!==3||!Object.hasOwn(CROSS_ROUTES,v.route)||!Object.hasOwn(CROSS_PACES,v.pace))return null;
 const best=int(v.best,24),misses=int(v.misses,300),safe=int(v.safe,300),road=int(v.road,300),river=int(v.river,300),near=int(v.near,300),checkpoint=int(v.checkpoint,24),clean=int(v.clean,300),finishMs=v.finishMs===null?null:int(v.finishMs,60000);
 if([best,misses,safe,road,river,near,checkpoint,clean].includes(null))return null;
 return {rules:3,route:v.route,pace:v.pace,best,misses,safe,road:Math.min(safe,road),river:Math.min(safe,river),near:Math.min(road,near),checkpoint:Math.min(best,checkpoint),clean:Math.min(safe,clean),finishMs:best===24&&finishMs!==null?finishMs:null,forfeit:v.forfeit===true};
}
export function crossProgressDetail(v){const s=normalizeCrossStats(v);return s?CROSS_ROUTES[s.route].name+' · '+s.best+'/24 · '+s.misses+' '+(s.misses===1?'caída':'caídas')+(s.finishMs!==null?' · '+(s.finishMs/1000).toFixed(1)+' s':'')+(s.forfeit?' · Carrera interrumpida':''):''}
export function accumulateCrossStats(a,row){
 const s=row?.completed?normalizeCrossStats(row.crossStats):null;if(!s||s.forfeit)return a;
 a.crossBest=Math.max(a.crossBest||0,s.best);a.crossSafe=(a.crossSafe||0)+s.safe;a.crossBestClean=Math.max(a.crossBestClean||0,s.clean);a.crossNear=(a.crossNear||0)+s.near;
 if(s.finishMs!==null){a.crossFastestMs=a.crossFastestMs==null?s.finishMs:Math.min(a.crossFastestMs,s.finishMs);a.crossFlawless=!!a.crossFlawless||s.misses===0;a.crossRoutes=[...new Set([...(a.crossRoutes||[]),s.route])].sort();a.crossRouteCount=a.crossRoutes.length;}
 return a;
}
export function crossAchievementMedals(g,pending=false){if(g?.mode!=='cross')return[];return[
 {mark:'🏁',name:'Llegué a la meta · 24 tramos',earned:g.crossBest>=24},
 {mark:'💨',name:'Corredor relámpago · menos de 30 s',earned:g.crossFastestMs!=null&&g.crossFastestMs<30000},
 {mark:'🛡️',name:'Intacto · meta sin caídas',earned:!!g.crossFlawless},
 {mark:'🗺️',name:'Explorador urbano · 3 rutas',earned:g.crossRouteCount>=3}
].filter(m=>pending||m.earned)}
