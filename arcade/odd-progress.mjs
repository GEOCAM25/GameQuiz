import {ODD_THEMES,oddAccuracy} from './odd-puzzles.mjs';
// This schema preserves only bounded aggregates. No answer locations, time
// series, seed, room IDs, or individual puzzle history are uploaded.
const int=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):null;
export function normalizeOddStats(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||v.rules!==3)return null;
 const correct=int(v.correct,125),wrong=int(v.wrong,47),streak=int(v.streak,125),clean=int(v.clean,125),bonus=int(v.bonus,25);
 if([correct,wrong,streak,clean,bonus].includes(null))return null;
 const themes=Array.isArray(v.themes)?ODD_THEMES.map(t=>t.id).filter(t=>v.themes.includes(t)).slice(0,correct):[];
 const cleanBoards=Math.min(correct,clean),fast=cleanBoards?int(v.fastestMs,30000):null;
 return {rules:3,correct,wrong,streak:Math.min(correct,streak),clean:cleanBoards,bonus:Math.min(Math.floor(correct/5),bonus),themes,fastestMs:fast,accuracy:oddAccuracy(correct,wrong)};
}
export function oddProgressDetail(raw){
 const s=normalizeOddStats(raw);if(!s)return '';
 return s.correct+' aciertos · '+(s.accuracy==null?'sin intentos':s.accuracy+'% precisión')+' · ×'+s.streak+' racha · '+s.themes.length+'/8 familias';
}
export function accumulateOddStats(aggregate,row){
 const s=row?.completed?normalizeOddStats(row.oddStats):null;if(!s)return aggregate;
 aggregate.oddBestCorrect=Math.max(aggregate.oddBestCorrect||0,s.correct);
 aggregate.oddBestStreak=Math.max(aggregate.oddBestStreak||0,s.streak);
 aggregate.oddBestBonus=Math.max(aggregate.oddBestBonus||0,s.bonus);
 if(s.correct>=8)aggregate.oddBestAccuracy=Math.max(aggregate.oddBestAccuracy||0,s.accuracy);
 aggregate.oddFamilies=[...new Set([...(aggregate.oddFamilies||[]),...s.themes])].sort();
 aggregate.oddFamilyCount=aggregate.oddFamilies.length;
 return aggregate;
}
export function oddAchievementMedals(s,includePending=false){
 if(s?.mode!=='odd')return [];
 return [
  {mark:'🔎',name:'Detective · 8 aciertos',earned:s.oddBestCorrect>=8},
  {mark:'🎯',name:'Vista precisa · 8 aciertos sin errores',earned:s.oddBestAccuracy===100},
  {mark:'✨',name:'Cazador de oro · 3 retos dobles',earned:s.oddBestBonus>=3},
  {mark:'🧩',name:'Coleccionista · 8 familias',earned:s.oddFamilyCount>=8}
 ].filter(x=>includePending||x.earned);
}
