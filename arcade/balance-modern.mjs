// Balanza mental v2: original, deterministic mathematical equivalences with physical masses.
export const BALANCE_RULES=2;
export const BALANCE_MODES={mixed:'Desafíos variados',weights:'Peso equivalente',unknown:'Peso desconocido',operations:'Operaciones'};
export const BALANCE_THEMES={wood:'Taller de madera',lab:'Laboratorio',orbit:'Estación espacial'};
export const BALANCE_SKILLS={easy:{name:'Suave',choices:4,min:5,max:18,parts:2},normal:{name:'Normal',choices:4,min:10,max:42,parts:3},hard:{name:'Experto',choices:6,min:18,max:90,parts:3}};
export const BALANCE_FORMATS=[8,12,16,24];
export const BALANCE_TIMES=[10,15,25,40];
export function modernBalanceSettings(s={}){
 return {balanceRules:2,balanceMode:Object.hasOwn(BALANCE_MODES,s.balanceMode)?s.balanceMode:'mixed',balanceTheme:Object.hasOwn(BALANCE_THEMES,s.balanceTheme)?s.balanceTheme:'wood',balanceDifficulty:Object.hasOwn(BALANCE_SKILLS,s.balanceDifficulty)?s.balanceDifficulty:'normal',balanceCount:BALANCE_FORMATS.includes(+s.balanceCount)?+s.balanceCount:12,balanceTime:BALANCE_TIMES.includes(+s.balanceTime)?+s.balanceTime:15}
}
export function balanceRandom(seed){let x=seed>>>0;return()=>{x+=0x6D2B79F5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const range=(lo,hi,r)=>lo+Math.min(hi-lo,Math.floor(r()*(hi-lo+1)));
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=range(0,i,r);[a[i],a[j]]=[a[j],a[i]]}return a}
export const sumMasses=a=>a.reduce((n,v)=>n+v,0);
function splitMass(total,parts,r){
 parts=Math.max(1,Math.min(parts,total));const a=[];let left=total;
 for(let i=parts;i>1;i--){const room=left-(i-1),v=range(1,room,r);a.push(v);left-=v}
 a.push(left);return shuffle(a,r)
}
function makeChoice(total,mode,skill,r){
 if(mode==='unknown')return {label:String(total)+' u',masses:[total],total,op:'missing'};
 if(mode==='weights'){
  const parts=total>=3&&skill.parts>=3&&r()<.45?3:2,weights=splitMass(total,Math.min(parts,total),r);
  return {label:weights.join(' + ')+' u',masses:weights,total,op:'sum'};
 }
 const factors=[];for(let i=2;i<=12;i++)if(total%i===0&&total/i>=2&&total/i<=12)factors.push([i,total/i]);
 const roll=r();
 if(skill===BALANCE_SKILLS.hard&&factors.length&&roll<.46){const [a,b]=pick(factors,r);return {label:a+' × '+b,masses:[total],total,op:'multiply'}}
 if(skill!==BALANCE_SKILLS.easy&&roll<.72){const b=range(2,skill===BALANCE_SKILLS.hard?20:12,r);return {label:(total+b)+' − '+b,masses:[total],total,op:'subtract'}}
 const weights=splitMass(total,total>=3&&skill.parts===3&&r()<.5?3:2,r);
 return {label:weights.join(' + '),masses:weights,total,op:'sum'};
}
function modeDeck(count,mode,r){if(mode!=='mixed')return Array(count).fill(mode);const a=['weights','unknown','operations'],blocks=[];while(blocks.length<count){let b=shuffle(a,r);if(blocks.at(-1)===b[0])[b[0],b[1]]=[b[1],b[0]];blocks.push(...b)}return blocks.slice(0,count)}
function wrongTotals(correct,mode,skill,r){
 const radius=skill===BALANCE_SKILLS.easy?5:skill===BALANCE_SKILLS.normal?9:15;
 const candidates=shuffle(Array.from({length:radius*2+1},(_,i)=>correct+i-radius).filter(v=>v>0&&v!==correct),r);
 return candidates.slice(0,skill.choices-1)
}
export function makeModernBalance(settings,rng){
 const s=modernBalanceSettings(settings),skill=BALANCE_SKILLS[s.balanceDifficulty],modes=modeDeck(s.balanceCount,s.balanceMode,rng),qs=[],used=new Set();let lastTarget=-1,lastPosition=-1,run=0;
 for(let i=0;i<s.balanceCount;i++){
  const mode=modes[i],targets=Array.from({length:skill.max-skill.min+1},(_,j)=>skill.min+j).filter(x=>x!==lastTarget),fresh=targets.filter(x=>!used.has(mode+':'+x)),target=pick(fresh.length?fresh:targets,rng);used.add(mode+':'+target);lastTarget=target;
  let left=mode==='operations'?[target]:splitMass(target,mode==='weights'?range(1,skill.parts,rng):Math.min(skill.parts,2),rng);
  let fixed=[];
  if(mode==='unknown'){const mass=range(1,target-2,rng);fixed=splitMass(mass,mass>=3&&skill===BALANCE_SKILLS.hard?2:1,rng)}
  const missing=target-sumMasses(fixed),correctChoice=makeChoice(missing,mode,skill,rng);
  let choices=shuffle([correctChoice,...wrongTotals(missing,mode,skill,rng).map(n=>makeChoice(n,mode,skill,rng))],rng);let answer=choices.findIndex(c=>c.total===missing);
  if(run>=2&&answer===lastPosition){const j=pick(choices.map((_,j)=>j).filter(j=>j!==answer),rng);[choices[answer],choices[j]]=[choices[j],choices[answer]];answer=j}
  run=answer===lastPosition?run+1:1;lastPosition=answer;
  const prompt=mode==='unknown'?'¿Qué peso falta para equilibrar?':mode==='operations'?'¿Qué operación deja la balanza nivelada?':'¿Qué conjunto pesa lo mismo?';
  const explanation=mode==='unknown'?'Lado izquierdo: '+left.join(' + ')+' = '+target+' u. En el derecho ya hay '+sumMasses(fixed)+' u; faltan '+missing+' u porque '+target+' − '+sumMasses(fixed)+' = '+missing+'.':correctChoice.label.replace(' u','')+' = '+target+' u. Los dos platillos quedan con el mismo peso.';
  qs.push({kind:'balance',balanceRules:2,balanceMode:mode,balanceSeries:s.balanceMode,balanceTheme:s.balanceTheme,balanceDifficulty:s.balanceDifficulty,balanceTime:s.balanceTime,balanceLeft:left,balanceFixed:fixed,balanceTarget:target,balanceChoices:choices,balanceOperation:correctChoice.op,prompt,options:choices.map(c=>c.label),answer,emoji:'⚖',explanation,subtitle:'Todas las pesas se miden en unidades (u).'});
 }
 return qs
}
export function balanceAttempt(q,value,elapsed,correct,points){
 const total=sumMasses(q.balanceFixed)+q.balanceChoices[value].total,difference=total-q.balanceTarget;
 return {rules:2,mode:q.balanceMode,theme:q.balanceTheme,difficulty:q.balanceDifficulty,operation:q.balanceOperation,responded:true,correct:!!correct,elapsed:Math.max(0,Math.round(elapsed)),difference,points:Math.max(0,Math.round(points||0))}
}
export function balanceMiss(q){return {rules:2,mode:q.balanceMode,theme:q.balanceTheme,difficulty:q.balanceDifficulty,operation:q.balanceOperation,responded:false,correct:false,elapsed:q.balanceTime*1000,difference:null,points:0}}
export function balanceResult(q,value){if(!Number.isInteger(value)||value<0||value>=q.balanceChoices.length)return null;const choice=q.balanceChoices[value],right=[...q.balanceFixed,...choice.masses],leftTotal=sumMasses(q.balanceLeft),rightTotal=sumMasses(right),delta=rightTotal-leftTotal;return {leftTotal,rightTotal,delta,right,choice,angle:Math.max(-14,Math.min(14,delta===0?0:Math.sign(delta)*(4+Math.abs(delta)*.8)))}}
