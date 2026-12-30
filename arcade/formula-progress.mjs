import {tracks,circuit} from './formula.mjs'
import {GP_RACE_MODES,gpDifficulty,gpClockText,gpResultScore} from './formula-modern.mjs'
// Plausibility checks use the same track geometry as the race. These are
// basic validation, not anti-cheat: local results are still self-reported.
const lengths=new Map();
function minLap(track){if(!lengths.has(track))lengths.set(track,circuit(tracks[track]).length);return Math.floor(lengths.get(track)/103*1000)-3}
const int=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):null;
export function normalizeFormulaStats(v){
 if(!v||v.rules!==2||v.participated!==true||!Object.hasOwn(GP_RACE_MODES,v.mode)||gpDifficulty(v.difficulty)!==v.difficulty||!Number.isInteger(v.track)||!tracks[v.track])return null;
 const cfg=GP_RACE_MODES[v.mode],laps=int(v.laps,5),timeMs=int(v.timeMs,1800000),bestLapMs=int(v.bestLapMs,1800000),opponents=int(v.opponents,5),position=int(v.position,6),cleanLaps=int(v.cleanLaps,5),collisions=int(v.collisions,10000),offMs=int(v.offMs,1800000),peakKmh=int(v.peakKmh,380),boostMs=int(v.boostMs,1800000),overtakes=int(v.overtakes,10000);
 if([laps,timeMs,bestLapMs,opponents,position,cleanLaps,collisions,offMs,peakKmh,boostMs,overtakes].includes(null)||laps!==cfg.laps||timeMs<1000||bestLapMs<1000||position<1||opponents!==(cfg.rivals?5:0)||position>opponents+1)return null;
 const sectors=Array.isArray(v.sectors)&&v.sectors.length===3?v.sectors.map(x=>int(x,timeMs)):null;if(!sectors||sectors.some(x=>x===null))return null;
 const minimum=minLap(v.track);
 if(timeMs<minimum*laps||bestLapMs<minimum||bestLapMs*laps>timeMs+laps*2||sectors.some(x=>x<Math.floor(minimum/3)-2)||sectors.reduce((sum,x)=>sum+x,0)>bestLapMs+3)return null;
 if(laps===1&&Math.abs(sectors.reduce((sum,x)=>sum+x,0)-timeMs)>3)return null;
 const win=cfg.rivals?position===1:null,score=gpResultScore(v.mode,laps,timeMs,position);
 return {rules:2,participated:true,mode:v.mode,difficulty:v.difficulty,track:v.track,cup:v.cup===true&&v.mode==='standard',laps,timeMs,bestLapMs:Math.min(timeMs,bestLapMs),position,cleanLaps:Math.min(laps,cleanLaps),collisions,offMs:Math.min(offMs,timeMs),peakKmh,boostMs:Math.min(boostMs,timeMs),overtakes,opponents,sectors,win,score};
}
export function formulaProgressDetail(v){const s=normalizeFormulaStats(v);return s?tracks[s.track].name+' · '+(s.cup?'Copa':({sprint:'Sprint',standard:'Gran Premio',endurance:'Resistencia',time:'Crono'})[s.mode])+' · '+(s.mode==='time'?'Tiempo':s.position+'º')+' · '+gpClockText(s.timeMs/1000)+' · '+s.cleanLaps+'/'+s.laps+' limpias':''}
export function accumulateFormulaStats(a,row){const s=row?.completed?normalizeFormulaStats(row.formulaStats):null;if(!s)return a;a.formulaPeak=Math.max(a.formulaPeak||0,s.peakKmh);a.formulaClean=(a.formulaClean||0)+s.cleanLaps;a.formulaCleanRace=!!a.formulaCleanRace||s.laps>=3&&s.cleanLaps===s.laps&&s.collisions===0;a.formulaWins=(a.formulaWins||0)+Number(s.win===true);a.formulaOvertakes=(a.formulaOvertakes||0)+s.overtakes;a.formulaTracks=[...new Set([...(a.formulaTracks||[]),s.track])].sort();a.formulaTrackCount=a.formulaTracks.length;return a;}
export function formulaAchievementMedals(g,pending=false){if(g?.mode!=='formula')return[];return [{mark:'🏁',name:'Piloto limpio · 3 vueltas sin contactos',earned:!!g.formulaCleanRace},{mark:'🏆',name:'Bandera dorada · 3 victorias',earned:g.formulaWins>=3},{mark:'🗺️',name:'Gran tour GP · 4 circuitos',earned:g.formulaTrackCount>=4},{mark:'⚡',name:'Punta de velocidad · 320 km/h',earned:g.formulaPeak>=320}].filter(m=>pending||m.earned)}
