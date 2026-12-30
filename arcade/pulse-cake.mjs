export const CAKE_LEVELS=Object.freeze([
 {name:'Fresa',goal:50,color:'#ed4d82'},
 {name:'Glaciar',goal:160,color:'#3eb6cf'},
 {name:'Mora',goal:350,color:'#9a56c1'},
 {name:'Galaxia',goal:600,color:'#4a83df'}
]);
const max=CAKE_LEVELS.at(-1).goal,cap=64;
const integer=(v,lo,hi)=>Number.isFinite(+v)?Math.min(hi,Math.max(lo,Math.floor(+v))):lo;
export function cakeState(raw={}){
 const total=integer(raw?.total,0,max),points=integer(raw?.points,0,total),power=2**Math.min(6,Math.max(0,Math.floor(Math.log2(integer(raw?.power,1,cap)))));
 return {total,points,power,best:Math.max(total,integer(raw?.best,0,max)),wins:integer(raw?.wins,0,9999)};
}
export function cakeInfo(state){
 const s=cakeState(state),stage=CAKE_LEVELS.findIndex(l=>s.total<l.goal),finished=stage<0,index=finished?CAKE_LEVELS.length-1:stage,level=CAKE_LEVELS[index],prior=index?CAKE_LEVELS[index-1].goal:0;
 return {...s,index,level,finished,remaining:Math.max(0,level.goal-s.total),fraction:finished?1:(s.total-prior)/(level.goal-prior),cost:s.power*10,canUpgrade:!finished&&s.power<cap&&s.points>=s.power*10};
}
export function cakeBite(state){const s=cakeState(state),before=cakeInfo(s);if(before.finished)return s;const n=Math.min(s.power,max-s.total);s.total+=n;s.points+=n;s.best=Math.max(s.best,s.total);if(s.total===max)s.wins=Math.min(9999,s.wins+1);return s}
export function cakeUpgrade(state){const s=cakeState(state),i=cakeInfo(s);if(i.canUpgrade){s.points-=i.cost;s.power*=2}return s}
export function cakeRestart(state){const s=cakeState(state);return {total:0,points:0,power:1,best:s.best,wins:s.wins}}
