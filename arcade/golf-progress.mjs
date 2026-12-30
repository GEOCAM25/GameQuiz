import {modernGolfSettings,modernGolfRoute,modernGolfPoints,GOLF_WORLDS,GOLF_SKILLS,GOLF_GUIDES,GOLF_FORMATS} from './golf-modern.mjs';
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
export function normalizeGolfStats(v){
 if(v?.rules!==2||!Object.hasOwn(GOLF_WORLDS,v.world)||!Object.hasOwn(GOLF_SKILLS,v.difficulty)||!Object.hasOwn(GOLF_GUIDES,v.guide)||!Object.hasOwn(GOLF_FORMATS,v.holes)||![60,90,120].includes(v.clock)||!['solo','online'].includes(v.kind)||typeof v.ended!=='boolean'||typeof v.completed!=='boolean'||v.completed&&!v.ended||![true,false,null].includes(v.win)||v.win!==null&&!v.completed||typeof v.competitive!=='boolean'||v.kind==='solo'&&v.competitive||v.kind==='online'&&!v.competitive&&v.win!==null||!Array.isArray(v.records)||!v.records.length||v.records.length>v.holes)return null;
 const course=modernGolfRoute({golfHoles:v.holes,golfWorld:v.world,golfDifficulty:v.difficulty,golfGuide:v.guide,golfClock:v.clock}),records=[];
 let score=0,manual=0,strokes=0,penalties=0,banks=0,portals=0,sunk=0,ones=0,birdies=0,eagles=0,pars=0,net=0;const worlds=new Set();
 for(const [i,r] of v.records.entries()){
  const c=course[i];if(!r||r.index!==i||r.id!==c.id||r.world!==c.world||r.par!==c.par||r.maxStrokes!==c.maxStrokes||!int(r.manual,0,c.maxStrokes)||!int(r.penalties,0,r.manual)||!int(r.strokes,0,c.maxStrokes)||r.strokes!==Math.min(c.maxStrokes,r.manual+r.penalties)||typeof r.sunk!=='boolean'||r.sunk&&!r.manual||!int(r.banks,0,r.manual*1584)||!int(r.portals,0,r.manual))return null;
  const safe={index:i,id:c.id,world:c.world,par:c.par,maxStrokes:c.maxStrokes,manual:r.manual,penalties:r.penalties,strokes:r.strokes,sunk:r.sunk,banks:r.banks,portals:r.portals};
  safe.points=modernGolfPoints(c,safe);records.push(safe);score+=safe.points;manual+=r.manual;strokes+=r.strokes;penalties+=r.penalties;banks+=r.banks;portals+=r.portals;sunk+=Number(r.sunk);ones+=Number(r.sunk&&r.strokes===1);birdies+=Number(r.sunk&&r.strokes===c.par-1);eagles+=Number(r.sunk&&r.strokes<=c.par-2);pars+=Number(r.sunk&&r.strokes===c.par);net+= (r.sunk?r.strokes:c.maxStrokes)-c.par;if(r.sunk)worlds.add(c.world);
 }
 if(!manual||v.completed!==!!(v.ended&&records.length===v.holes))return null;
 const maxMark=course.reduce((n,c)=>n+modernGolfPoints(c,{sunk:true,strokes:1}),0),target=int(v.target,0,maxMark)&&v.kind==='solo'?v.target:null;
 if(v.kind==='solo'&&v.completed){const expected=target!==null?(score===target?null:score>target):(sunk===v.holes?true:null);if(v.win!==expected)return null}
 return{rules:2,world:v.world,difficulty:v.difficulty,guide:v.guide,clock:v.clock,holes:v.holes,kind:v.kind,ended:v.ended,completed:v.completed,win:v.win,competitive:v.competitive,target,records,score,manual,strokes,penalties,banks,portals,sunk,ones,birdies,eagles,pars,net,worlds:[...worlds]};
}
export function golfStatsOf(state){
 if(state.settings.golfRules!==2)return null;const s=modernGolfSettings(state.settings),history=state.history||[],courses=modernGolfRoute(s),records=[];
 for(const [i,h] of history.entries()){
  const c=courses[i],g=h.mine?.golfStats;if(!c)return null;
  records.push(g?{index:i,...g}:{index:i,id:c.id,world:c.world,par:c.par,maxStrokes:c.maxStrokes,manual:0,penalties:0,strokes:0,sunk:false,banks:0,portals:0});
 }
 const ended=state.phase==='results',completed=ended&&records.length===s.golfHoles,kind=state.code==='SOLO'?'solo':'online',score=records.reduce((n,r,i)=>n+modernGolfPoints(courses[i],r),0),target=state.settings.target??null;
 let win=null;
 if(completed&&kind==='solo')win=target!=null?score===target?null:score>target:records.every(r=>r.sunk)?true:null;
 if(completed&&kind==='online'&&state.golfCompetitive&&state.players.length>1){const max=Math.max(...state.players.map(p=>p.score));win=score!==max?false:state.players.filter(p=>p.score===max).length===1?true:null;}
 return normalizeGolfStats({rules:2,world:s.golfWorld,difficulty:s.golfDifficulty,guide:s.golfGuide,clock:s.golfClock,holes:s.golfHoles,kind,ended,completed,win,competitive:kind==='online'&&!!state.golfCompetitive,target,records});
}
export const golfProgressDetail=s=>{s=normalizeGolfStats(s);return s?s.sunk+'/'+s.holes+' hoyos · '+s.strokes+' golpes · '+s.ones+' en uno · '+(s.net>=0?'+':'')+s.net+' al par':''};
export function accumulateGolfStats(g,row){const s=normalizeGolfStats(row.golfStats);if(!s)return g;g.golfHoles=(g.golfHoles||0)+s.sunk;g.golfOnes=(g.golfOnes||0)+s.ones;g.golfBirdies=(g.golfBirdies||0)+s.birdies;g.golfEagles=(g.golfEagles||0)+s.eagles;g.golfBank=(g.golfBank||0)+s.banks;g.golfPortal=(g.golfPortal||0)+s.portals;g.golfClean=(g.golfClean||0)+Number(s.completed&&s.sunk===s.holes&&!s.penalties);g.golfChamp=(g.golfChamp||0)+Number(s.completed&&s.sunk===12);g.golfWorlds=[...new Set([...(g.golfWorlds||[]),...s.worlds])];return g}
export function golfAchievementMedals(g,pending=false){return [['⛳','Hoyo en uno',g.golfOnes>=1],['🐦','Cinco birdies',g.golfBirdies>=5],['🦅','Águila',g.golfEagles>=1],['🎯','Diez hoyos',g.golfHoles>=10],['✨','Portal maestro',g.golfPortal>=3],['🧭','Tres mundos',g.golfWorlds?.length===3],['🛡️','Copa sin penalizaciones',g.golfClean>=1],['🏆','Campeonato completo',g.golfChamp>=1]].filter(x=>pending||x[2]).map(([mark,name,earned])=>({mark,name,earned:!!earned}))}
