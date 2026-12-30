// Private per-match construction metrics only. No coordinates, player names,
// room identifiers, timestamps for gestures, or raw events are synced.
import {TOWER_STYLES,towerStyle} from './rush-skill.mjs';
const bounded=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):null;
export function normalizeTowerStats(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||![1,2].includes(value.rules))return null;
 const floors=bounded(value.floors,120),perfect=bounded(value.perfect,120),streak=bounded(value.streak,120),width=bounded(value.width,100);
 if([floors,perfect,streak,width].includes(null))return null;
 const stats={rules:value.rules,floors,perfect:Math.min(floors,perfect),streak:Math.min(floors,perfect,streak),width,failed:value.failed===true};
 if(value.rules===2){
  const precision=floors?bounded(value.precision,100):null;
  if((floors&&precision===null)||!Object.hasOwn(TOWER_STYLES,value.style))return null;
  return {...stats,precision,style:value.style};
 }
 return stats;
}
export function towerProgressDetail(value){
 const s=normalizeTowerStats(value);if(!s)return '';
 return (s.rules===2?towerStyle(s.style).name+' · ':'')+s.floors+' '+(s.floors===1?'piso':'pisos')+' · '+s.perfect+' '+(s.perfect===1?'perfecto':'perfectos')+' · '+s.width+'% ancho'+(s.failed?' · sin apoyo':'');
}
export function accumulateTowerStats(aggregate,row){
 const s=row?.completed?normalizeTowerStats(row.towerStats):null;if(!s)return aggregate;
 aggregate.towerBestHeight=Math.max(aggregate.towerBestHeight||0,s.floors);
 aggregate.towerBestPerfect=Math.max(aggregate.towerBestPerfect||0,s.perfect);
 aggregate.towerBestStreak=Math.max(aggregate.towerBestStreak||0,s.streak);
 if(s.floors>=10)aggregate.towerStableWidth=Math.max(aggregate.towerStableWidth||0,s.width);
 if(s.rules===2){
  if(s.floors>=5)aggregate.towerBestPrecision=Math.max(aggregate.towerBestPrecision||0,s.precision);
  // Finishing a round with at least one real block qualifies for a style.
  if(s.floors>0){aggregate.towerStyles=[...new Set([...(aggregate.towerStyles||[]),s.style])].sort();aggregate.towerStylesCount=aggregate.towerStyles.length}
 }
 return aggregate;
}
export function towerAchievementMedals(stats,includePending=false){
 if(!stats||stats.mode!=='tower')return [];
 return [
  {mark:'🏗️',name:'Arquitecto · 12 pisos',earned:Number(stats.towerBestHeight)>=12},
  {mark:'⚡',name:'Pulso perfecto · 5 perfectos seguidos',earned:Number(stats.towerBestStreak)>=5},
  {mark:'🛡️',name:'Cimientos firmes · 10 pisos y 75% de anchura',earned:Number(stats.towerStableWidth)>=75},
  {mark:'🗼',name:'Rascacielos · 20 pisos',earned:Number(stats.towerBestHeight)>=20}
 ].filter(m=>includePending||m.earned);
}
