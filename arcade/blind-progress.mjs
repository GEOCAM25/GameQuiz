import {BLIND_RULES,BLIND_DIFFICULTIES} from './blind-content.mjs'
const scoreFor=ms=>500+Math.max(0,500-Math.floor(Math.max(0,ms)/60))
export function normalizeBlindStats(v){
 if(!v||v.rules!==BLIND_RULES||v.completed!==true||!Object.hasOwn(BLIND_DIFFICULTIES,v.difficulty)||!['rounds','race'].includes(v.variant)||!Number.isInteger(v.correct)||v.correct<0||v.correct>5||!Number.isInteger(v.mistakes)||v.mistakes<0||v.mistakes>1200||!Number.isInteger(v.chars)||v.chars<0||v.chars>300||v.correct===0&&v.chars!==0||v.correct>0&&v.chars<v.correct||!Number.isInteger(v.activeMs)||v.activeMs<0||v.activeMs>(v.variant==='race'?180000:300000)||!Array.isArray(v.times)||v.times.length!==v.correct||!v.times.every(t=>Number.isInteger(t)&&t>=0&&t<=(v.variant==='race'?180000:60000))||![true,false,null].includes(v.win))return null;
 const attempts=v.correct+v.mistakes,total=v.times.reduce((n,t)=>n+t,0),score=v.times.reduce((n,t)=>n+scoreFor(t),0);
 if(!attempts||total>v.activeMs||v.points!==score)return null;
 const wpm=v.activeMs>0?Math.min(999,Math.round(v.chars*12000/v.activeMs)):0,accuracy=Math.round(v.correct*100/attempts);
 return{rules:BLIND_RULES,difficulty:v.difficulty,variant:v.variant,correct:v.correct,mistakes:v.mistakes,chars:v.chars,activeMs:v.activeMs,times:v.times.slice(),attempts,accuracy,wpm,bestMs:v.times.length?Math.min(...v.times):null,points:score,win:v.win,completed:true}
}
export function blindStatsOf(state){
 const g=state?.blind;if(g?.rules!==BLIND_RULES||state.phase!=='results')return null;
 const row=g.board?.find(r=>r.id===state.me),m=g.metrics;if(!row||!m||m.attempts<=0)return null;
 let win=null;if(state.code!=='SOLO'){const leaders=g.board.filter(r=>r.rank===1&&(g.variant==='rounds'?r.correct>0:r.finish));if(leaders.length)win=leaders.some(r=>r.id===state.me)?leaders.length===1?true:null:false}
 else win=state.settings.target!=null?row.score===+state.settings.target?null:row.score>+state.settings.target:row.correct===5;
 return normalizeBlindStats({rules:BLIND_RULES,difficulty:g.difficulty,variant:g.variant,correct:row.correct,mistakes:m.mistakes,chars:m.chars,activeMs:m.activeMs,times:g.rows.filter(r=>r.correct).map(r=>Math.round(r.elapsed)),points:row.score,win,completed:true})
}
export function blindProgressDetail(v){const s=normalizeBlindStats(v);return s?s.correct+'/5 retos · '+s.wpm+' ppm · '+s.accuracy+'% precisión':''}
export function accumulateBlindStats(a,row){const s=row?.completed?normalizeBlindStats(row.blindStats):null;if(!s)return a;a.blindGames=(a.blindGames||0)+1;a.blindCorrect=(a.blindCorrect||0)+s.correct;a.blindBestWpm=Math.max(a.blindBestWpm||0,s.wpm);if(s.attempts>=3)a.blindBestAccuracy=Math.max(a.blindBestAccuracy||0,s.accuracy);a.blindPerfect=(a.blindPerfect||0)+Number(s.correct===5&&s.mistakes===0);a.blindDifficulties=[...new Set([...(a.blindDifficulties||[]),s.difficulty])];a.blindDifficultyCount=a.blindDifficulties.length;return a}
export function blindAchievementMedals(g,pending=false){if(g?.mode!=='blind')return[];return[{mark:'⌨️',name:'Dedos rápidos · 40 ppm',earned:g.blindBestWpm>=40},{mark:'🎯',name:'Precisión · 95% intentos',earned:g.blindBestAccuracy>=95},{mark:'✨',name:'Teclado perfecto · 5 sin error',earned:g.blindPerfect>=1},{mark:'🧩',name:'Tres dificultades',earned:g.blindDifficultyCount>=3},{mark:'🏆',name:'Colección · 50 retos acertados',earned:g.blindCorrect>=50}].filter(m=>pending||m.earned)}

// Personal records compare the same version, difficulty and modality only.
export function blindPersonalRecords(rows,variant,difficulty){
 const record={solo:null,online:null};
 for(const row of Array.isArray(rows)?rows:[]){
  if(row?.mode!=='blind'||row.cup||!row.completed||!Object.hasOwn(record,row.kind))continue;
  const v=normalizeBlindStats(row.blindStats);
  if(!v||v.variant!==variant||v.difficulty!==difficulty)continue;
  const prior=record[row.kind]||{points:0,wpm:0,played:0,perfect:0};
  record[row.kind]={points:Math.max(prior.points,v.points),wpm:Math.max(prior.wpm,v.wpm),played:prior.played+1,perfect:prior.perfect+Number(v.correct===5&&v.mistakes===0)};
 }
 return record;
}
