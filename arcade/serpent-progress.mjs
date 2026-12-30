import {SERPENT_MAPS,SERPENT_SPEEDS} from './serpent-modern.mjs';
const int=(n,max)=>typeof n==='number'&&Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):null;
export function normalizeSerpentStats(s){
 if(!s||typeof s!=='object'||s.rules!==2||!Object.hasOwn(SERPENT_MAPS,s.theme)||!Object.hasOwn(SERPENT_SPEEDS,s.speed))return null;
 const food=int(s.food,800),gold=int(s.gold,160),lives=int(s.lives,3),length=int(s.length,384),steps=int(s.steps,800),walls=int(s.walls,48);
 if([food,gold,lives,length,steps,walls].includes(null))return null;
 return {rules:2,theme:s.theme,speed:s.speed,food,gold:Math.min(food,gold),lives,length:Math.max(4,length),steps,walls,forfeit:!!s.forfeit};
}
export function serpentProgressDetail(s){s=normalizeSerpentStats(s);return s?SERPENT_MAPS[s.theme].name+' · '+s.food+' '+(s.food===1?'fruta':'frutas')+' · '+s.gold+' '+(s.gold===1?'dorada':'doradas')+' · '+s.lives+' '+(s.lives===1?'vida':'vidas')+(s.forfeit?' · Duelo interrumpido':''):''}
export function accumulateSerpentStats(a,row){const s=row?.completed?normalizeSerpentStats(row.serpentStats):null;if(!s||s.forfeit)return a;
 a.serpentBestFood=Math.max(a.serpentBestFood||0,s.food);a.serpentGold=(a.serpentGold||0)+s.gold;a.serpentBestLength=Math.max(a.serpentBestLength||4,s.length);a.serpentBestSteps=Math.max(a.serpentBestSteps||0,s.steps);a.serpentFlawless=!!a.serpentFlawless||(s.lives===3&&s.steps>=20&&row.win===true);
 a.serpentMaps=[...new Set([...(a.serpentMaps||[]),s.theme])].sort();a.serpentMapCount=a.serpentMaps.length;return a;
}
export function serpentAchievementMedals(m,pending=false){if(m?.mode!=='snake-online')return [];return[
 {mark:'🍎',name:'Rey de la cosecha · 10 frutas',earned:m.serpentBestFood>=10},
 {mark:'⭐',name:'Cazador dorado · 3 doradas',earned:m.serpentGold>=3},
 {mark:'🐍',name:'Escamas intactas · victoria sin perder vidas',earned:!!m.serpentFlawless},
 {mark:'🗺️',name:'Explorador de arenas · 3 mapas',earned:m.serpentMapCount>=3}
].filter(x=>pending||x.earned)}
