// Tinta traicionera v2: deterministic, balanced Stroop tasks for color and shape recognition.
export const STROOP_RULES=2;
export const STROOP_MODES={mixed:'Alterna al azar',word:'Solo palabra',ink:'Solo tinta / forma'};
export const STROOP_STYLES={color:'Colores',shape:'Figuras de alto contraste'};
export const STROOP_SKILLS={easy:{name:'Suave',choices:4,congruent:.25},normal:{name:'Normal',choices:4,congruent:.125},hard:{name:'Experto',choices:6,congruent:0}};
export const STROOP_FORMATS=[8,12,16,24];
export const STROOP_TIMES=[6,10,15,25];
export const STROOP_PALETTES={
 color:[{label:'Verde',hex:'#176d40',id:'green'},{label:'Azul',hex:'#215cc7',id:'blue'},{label:'Rojo',hex:'#be2444',id:'red'},{label:'Morado',hex:'#7938a5',id:'purple'},{label:'Naranjo',hex:'#a84700',id:'orange'},{label:'Turquesa',hex:'#006f86',id:'teal'}],
 shape:[{label:'Círculo',id:'circle'},{label:'Cuadrado',id:'square'},{label:'Triángulo',id:'triangle'},{label:'Rombo',id:'diamond'},{label:'Estrella',id:'star'},{label:'Hexágono',id:'hexagon'}]
};
export function modernStroopSettings(s={}){
 return {stroopRules:2,stroopMode:Object.hasOwn(STROOP_MODES,s.stroopMode)?s.stroopMode:'mixed',stroopStyle:Object.hasOwn(STROOP_STYLES,s.stroopStyle)?s.stroopStyle:'color',stroopDifficulty:Object.hasOwn(STROOP_SKILLS,s.stroopDifficulty)?s.stroopDifficulty:'normal',stroopCount:STROOP_FORMATS.includes(+s.stroopCount)?+s.stroopCount:12,stroopTime:STROOP_TIMES.includes(+s.stroopTime)?+s.stroopTime:10}
}
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.floor(r()*(i+1)));[a[i],a[j]]=[a[j],a[i]]}return a}
function maxRun(a){let max=0,n=0,last;for(const v of a){n=v===last?n+1:1;last=v;max=Math.max(max,n)}return max}
export function stroopRuleDeck(count,mode,rng){
 if(mode==='word'||mode==='ink')return Array(count).fill(mode==='word');
 const mixed=[...Array(Math.ceil(count/2)).fill(true),...Array(Math.floor(count/2)).fill(false)];
 for(let n=0;n<96;n++){const a=shuffle(mixed,rng);if(maxRun(a)<=3)return a}
 const first=rng()<.5;return Array.from({length:count},(_,i)=>i%2===0?first:!first)
}
export function makeModernStroop(settings,rng){
 const s=modernStroopSettings(settings),skill=STROOP_SKILLS[s.stroopDifficulty],palette=STROOP_PALETTES[s.stroopStyle].slice(0,skill.choices),rules=stroopRuleDeck(s.stroopCount,s.stroopMode,rng),congruent=shuffle(Array.from({length:s.stroopCount},(_,i)=>i<Math.round(s.stroopCount*skill.congruent)),rng);
 const pairBank=palette.flatMap((w,word)=>palette.map((x,ink)=>[word,ink])),questions=[],used=new Set();let sameAnswer=0,lastAnswer=-1,lastPosition=-1,samePosition=0,previous;
 for(let i=0;i<s.stroopCount;i++){
  const readWord=rules[i],key=([word,ink])=>Number(readWord)+':'+word+':'+ink,eligible=pairBank.filter(([word,ink])=>(word===ink)===congruent[i]&&(!previous||previous[0]!==word||previous[1]!==ink)&&!(sameAnswer>=2&&(readWord?word:ink)===lastAnswer)),fresh=eligible.filter(pair=>!used.has(key(pair)));
  const pair=pick(fresh.length?fresh:eligible.length?eligible:pairBank.filter(([w,k])=>(w===k)===congruent[i]),rng),[w,k]=pair,correct=readWord?w:k,options=shuffle(palette.map(x=>x.label),rng);let answer=options.indexOf(palette[correct].label);
  if(samePosition>=2&&answer===lastPosition){const j=pick(options.map((_,i)=>i).filter(i=>i!==answer),rng);[options[answer],options[j]]=[options[j],options[answer]];answer=j}
  samePosition=answer===lastPosition?samePosition+1:1;lastPosition=answer;sameAnswer=correct===lastAnswer?sameAnswer+1:1;lastAnswer=correct;previous=pair;used.add(key(pair));
  const shape=s.stroopStyle==='shape',word=palette[w].label,stimulus=palette[k].label;
  questions.push({kind:'stroop',stroopRules:2,stroopStyle:s.stroopStyle,stroopMode:s.stroopMode,stroopDifficulty:s.stroopDifficulty,readWord,switched:i>0&&readWord!==rules[i-1],congruent:w===k,prompt:readWord?'¿Qué palabra está escrita?':shape?'¿Qué forma ves alrededor?':'¿De qué color es la tinta?',word,ink:shape?'#24324c':palette[k].hex,stimulusId:palette[k].id,stimulusShape:shape?palette[k].id:null,options,answer,emoji:shape?'◆':'🎨',explanation:'Decía «'+word+'» '+(shape?'dentro de la figura '+stimulus.toLowerCase():'en tinta '+stimulus.toLowerCase())+'. '+(readWord?'La instrucción pedía leer la palabra.':shape?'La instrucción pedía reconocer la forma.':'La instrucción pedía identificar el color, no leer la palabra.'),stroopPrompt:readWord?'PALABRA':shape?'FIGURA':'TINTA',stroopTime:s.stroopTime})
 }
 return questions
}
export function stroopAttempt(q,value,elapsed,correct,points){
 return {rules:2,style:q.stroopStyle,difficulty:q.stroopDifficulty,rule:q.readWord?'word':'ink',switched:!!q.switched,congruent:!!q.congruent,responded:true,correct:!!correct,elapsed:Math.max(0,Math.round(elapsed)),points:Math.max(0,Math.round(points||0)),distractor:!correct&&!q.congruent&&q.options[value]===(q.readWord?STROOP_PALETTES[q.stroopStyle].find(x=>x.id===q.stimulusId)?.label:q.word)}
}
export function stroopMiss(q){
 return {rules:2,style:q.stroopStyle,difficulty:q.stroopDifficulty,rule:q.readWord?'word':'ink',switched:!!q.switched,congruent:!!q.congruent,responded:false,correct:false,elapsed:q.stroopTime*1000,points:0,distractor:false}
}
export function stroopRandom(seed){let x=seed>>>0;return()=>{x+=0x6D2B79F5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
export function stroopQuickBest(value,legacy,style,difficulty){
 const score=x=>Number.isSafeInteger(+x)&&+x>=0?Math.min(8,+x):0;
 return Math.max(score(value),style==='color'&&difficulty==='normal'?score(legacy):0);
}
export function stroopMedian(times){
 const a=times.filter(x=>Number.isFinite(x)&&x>=0).sort((x,y)=>x-y);
 return a.length?a.length%2?a[(a.length-1)/2]:Math.round((a[a.length/2-1]+a[a.length/2])/2):null;
}
