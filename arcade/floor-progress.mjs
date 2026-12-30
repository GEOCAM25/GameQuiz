// Privacy-safe achievements and sync payload for Piso que desaparece.
// Keep only bounded game metrics; never copy player names, room codes or notes.
import {FLOOR_THEMES,floorTheme} from './rush-arena.mjs';
const bounded=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):null;
export function normalizeFloorStats(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!Object.hasOwn(FLOOR_THEMES,value.map))return null;
 const survivalMs=bounded(value.survivalMs,60000),tiles=bounded(value.tiles,361),jumps=bounded(value.jumps,43),landings=bounded(value.landings,43);
 if([survivalMs,tiles,jumps,landings].includes(null))return null;
 return {map:value.map,survivalMs,tiles,jumps,landings:Math.min(landings,jumps),forfeit:value.forfeit===true};
}
export function floorProgressDetail(value){
 const s=normalizeFloorStats(value);if(!s)return '';
 return floorTheme(s.map).name+' · '+(s.survivalMs/1000).toFixed(1)+' s en pie · '+s.tiles+(s.tiles===1?' loseta':' losetas')+' · '+s.landings+(s.landings===1?' aterrizaje':' aterrizajes')+(s.forfeit?' · abandono':'');
}
export function accumulateFloorStats(aggregate,row){
 const s=row?.completed?normalizeFloorStats(row.floorStats):null;if(!s||s.forfeit)return aggregate;
 aggregate.floorBestMs=Math.max(aggregate.floorBestMs||0,s.survivalMs);
 aggregate.floorBestLandings=Math.max(aggregate.floorBestLandings||0,s.landings);
 aggregate.floorMaps=[...new Set([...(aggregate.floorMaps||[]),s.map])].sort();
 aggregate.floorMapsCount=aggregate.floorMaps.length;
 return aggregate;
}
export function floorAchievementMedals(stats,includePending=false){
 if(!stats||stats.mode!=='floor')return [];
 return [
  {mark:'🧊',name:'Superviviente · 20 segundos',earned:Number(stats.floorBestMs)>=20000},
  {mark:'🦘',name:'Saltador · 3 aterrizajes en una partida',earned:Number(stats.floorBestLandings)>=3},
  {mark:'🗺️',name:'Explorador · 3 arenas distintas',earned:Number(stats.floorMapsCount)>=3}
 ].filter(m=>includePending||m.earned);
}
