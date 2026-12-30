// Maestro del Frío. Arcade de fantasía: ninguna acción describe cableado,
// refrigerantes, presiones, tensiones ni un procedimiento real de climatización.
export const FRIO_MODES={
 install:{label:'Instalación',steps:['inspect','place','level','mount','match','test'],seconds:90},
 service:{label:'Mantención',steps:['inspect','filter','coil','drain','test'],seconds:85},
 mix:{label:'Servicio completo',steps:['inspect','place','level','mount','match','filter','coil','drain','test'],seconds:130}
};
export const FRIO_LEVELS={easy:{name:'Aprendiz',time:1.3,tolerance:7,bolts:4,patterns:3,dirt:1,drops:4},normal:{name:'Técnico',time:1,tolerance:5,bolts:5,patterns:4,dirt:2,drops:5},hard:{name:'Maestro',time:.82,tolerance:3,bolts:6,patterns:5,dirt:2,drops:6}};
export const FRIO_ROOMS={
 living:{label:'Casa al sol',client:'Familia',caption:'¡El living parece un horno!',wall:'#f4cc9a',floor:'#8ba9ad',accent:'#ec866d',heat:32},
 cafe:{label:'Cafetería',client:'Clientes',caption:'¡El café sí, el calor no!',wall:'#f0d8a8',floor:'#8b776a',accent:'#90bfb1',heat:30},
 workshop:{label:'Taller creativo',client:'Equipo',caption:'¡Necesitamos aire fresco para trabajar!',wall:'#afc8d7',floor:'#61748a',accent:'#ffd270',heat:34}
};
export const FRIO_STEPS={
 inspect:{title:'Inspección de juego',hint:'Toca el escudo de seguridad virtual para preparar tu estación.',success:'Estación lista',icon:'🛡️'},
 place:{title:'Coloca la unidad',hint:'Arrastra el equipo desde abajo hasta el soporte marcado en el muro.',success:'¡Unidad en su lugar!',icon:'🏗️'},
 level:{title:'Nivel perfecto',hint:'Desliza el control hasta centrar la burbuja; luego confirma.',success:'¡Quedó derechito!',icon:'📐'},
 mount:{title:'Montaje de precisión',hint:'Toca el perno que se ilumina. Sigue las estrellas del montaje.',success:'Equipo firme',icon:'🔩'},
 match:{title:'Encaja las fichas',hint:'Copia el símbolo brillante del tablero. Es un rompecabezas ficticio.',success:'Patrón completo',icon:'🧩'},
 filter:{title:'Limpia el filtro',hint:'Arrastra por las casillas con polvo o tócalas hasta quedar limpias.',success:'Filtro impecable',icon:'🧽'},
 coil:{title:'Quita la suciedad',hint:'Pasa el cepillo virtual por cada aleta sucia. ¡No dejes manchas!',success:'¡Brilla de limpio!',icon:'✨'},
 drain:{title:'Atrapa gotas',hint:'Toca la gota azul que aparece en cada casilla del laberinto.',success:'Gotas recogidas',icon:'💧'},
 test:{title:'Prueba de confort',hint:'Haz coincidir los indicadores del encargo y toca Probar.',success:'¡Ambiente fresquito!',icon:'❄️'}
};
export const FRIO_SYMBOLS=[{name:'Copo',glyph:'❄',color:'#2a90d6'},{name:'Estrella',glyph:'★',color:'#ed9d33'},{name:'Círculo',glyph:'●',color:'#32a887'},{name:'Triángulo',glyph:'▲',color:'#b678d4'}];
const keys=Object.keys;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const integer=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
export function frioRandom(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const randomInt=(rng,n)=>Math.floor(rng()*n);
const shuffle=(rng,list)=>{let a=[...list];for(let i=a.length-1;i>0;i--){let j=randomInt(rng,i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
export function normalizeFrioConfig(cfg={}){cfg=cfg&&typeof cfg==='object'?cfg:{};return {mode:Object.hasOwn(FRIO_MODES,cfg.mode)?cfg.mode:'mix',level:Object.hasOwn(FRIO_LEVELS,cfg.level)?cfg.level:'normal',room:Object.hasOwn(FRIO_ROOMS,cfg.room)?cfg.room:'random'};}
function dataFor(phase,rng,level,room){
 switch(phase){
 case 'inspect':return {};
 case 'place':return {x:50,y:76,targetX:48+randomInt(rng,17)-8,targetY:32+randomInt(rng,9)-4,tolerance:level.tolerance+4};
 case 'level':{const offset=(randomInt(rng,2)?1:-1)*(13+randomInt(rng,16));return {offset,value:0,tolerance:level.tolerance}};
 case 'mount':return {order:shuffle(rng,[0,1,2,3,4,5]).slice(0,level.bolts),completed:0};
 case 'match':{const seq=[];for(let i=0;i<level.patterns;i++){let v=randomInt(rng,4);if(i&&v===seq[i-1])v=(v+1+randomInt(rng,3))%4;seq.push(v)}return {sequence:seq,completed:0}};
 case 'filter':case 'coil':return {cells:Array.from({length:12},()=>1+randomInt(rng,level.dirt)),sweeps:0};
 case 'drain':{const order=[];for(let i=0;i<level.drops;i++){let v=randomInt(rng,6);if(i&&v===order[i-1])v=(v+1+randomInt(rng,5))%6;order.push(v)}return {order,completed:0}};
 case 'test':return {temperature:room.heat-1,target:22+randomInt(rng,3),fan:0,targetFan:1+randomInt(rng,3),passed:false};
 default:throw Error('Etapa desconocida');
 }
}
export function createFrioGame(config={},seed=1){
 const c=normalizeFrioConfig(config),rng=frioRandom(seed),level=FRIO_LEVELS[c.level],contract=FRIO_MODES[c.mode],room=c.room==='random'?keys(FRIO_ROOMS)[randomInt(rng,keys(FRIO_ROOMS).length)]:c.room;
 const stages=contract.steps.map(id=>({id,data:dataFor(id,rng,level,FRIO_ROOMS[room]),done:false,points:0,mistakes:0}));
 const limit=Math.round(contract.seconds*level.time)*1000;
 return {rules:1,seed:seed>>>0,config:c,room,stages,index:0,status:'play',time:limit,limit,elapsed:0,score:0,combo:0,bestCombo:0,mistakes:0,bonus:0,result:null};
}
export const frioStage=g=>g.stages[g.index]||null;
export function frioProgress(g){
 const s=frioStage(g);if(!s)return {done:0,total:1};const d=s.data;
 if(s.done)return {done:1,total:1};
 switch(s.id){case 'mount':case 'drain':return {done:d.completed,total:d.order.length};case 'match':return {done:d.completed,total:d.sequence.length};case 'filter':case 'coil':return {done:12-d.cells.filter(x=>x>0).length,total:12};case 'place':return {done:Math.abs(d.x-d.targetX)<=d.tolerance&&Math.abs(d.y-d.targetY)<=d.tolerance?1:0,total:1};case 'level':return {done:Math.abs(d.offset+d.value)<=d.tolerance?1:0,total:1};case 'test':return {done:Number(d.temperature===d.target)+Number(d.fan===d.targetFan),total:2};default:return {done:0,total:1}}
}
function finish(g,reason){
 if(g.status==='done')return;
 g.status='done';const success=g.stages.every(s=>s.done),bonus=success?Math.floor(g.time/1000)*8:0;
 g.bonus=bonus;const good=g.stages.filter(s=>s.done).length,quality=success?Math.max(0,100-g.mistakes*7):Math.round(100*good/g.stages.length);
 g.score+=bonus;
 g.result={completed:success,reason,score:g.score,bonus,mistakes:g.mistakes,bestCombo:g.bestCombo,stages:good,total:g.stages.length,stars:success?(g.mistakes<=1&&g.time>=g.limit*.12?3:g.mistakes<=4?2:1):0,quality,seconds:Math.ceil(g.elapsed/1000)};
}
export function frioTick(g,dt){if(g.status!=='play')return false;if(typeof dt!=='number'||!Number.isFinite(dt)||dt<=0)return false;const spent=Math.min(g.time,dt);g.time-=spent;g.elapsed+=spent;if(g.time<=0){finish(g,'time');return true}return false}
function award(g,s,points){const p=points+Math.min(30,g.combo*3);g.score+=p;s.points+=p;g.combo++;g.bestCombo=Math.max(g.bestCombo,g.combo);return p}
function mistake(g,s){g.combo=0;g.mistakes++;s.mistakes++;frioTick(g,1800);return {changed:true,ok:false,message:'¡Con calma! −1,8 s'}}
function complete(g,s,points){const p=award(g,s,points);s.done=true;if(g.index>=g.stages.length-1)finish(g,'complete');else g.status='between';return {changed:true,ok:true,completed:true,points:p,message:FRIO_STEPS[s.id].success}}
export function frioNext(g){if(g.status!=='between'||!frioStage(g)?.done)return false;g.index++;g.status='play';return true}
export function frioAction(g,type,value){
 if(g.status!=='play')return {changed:false};const s=frioStage(g),d=s.data;
 const okSmall=(amount,msg)=>({changed:true,ok:true,points:award(g,s,amount),message:msg});
 if(s.id==='inspect'){if(type==='safe')return complete(g,s,160);if(type==='skip')return mistake(g,s)}
 if(s.id==='place'){
  if(type==='position'&&Array.isArray(value)&&value.length===2&&value.every(v=>integer(v,0,100))){d.x=clamp(value[0],15,85);d.y=clamp(value[1],13,87);return {changed:true,quiet:true}}
  if(type==='place'){if(Math.abs(d.x-d.targetX)<=d.tolerance&&Math.abs(d.y-d.targetY)<=d.tolerance)return complete(g,s,240);return mistake(g,s)}
 }
 if(s.id==='level'){
  if(type==='adjust'&&integer(value,-36,36)){d.value=value;return {changed:true,quiet:true}}
  if(type==='confirm'){if(Math.abs(d.offset+d.value)<=d.tolerance)return complete(g,s,220);return mistake(g,s)}
 }
 if(s.id==='mount'&&type==='bolt'&&integer(value,0,5)){
  if(d.order.slice(0,d.completed).includes(value))return {changed:false};if(value!==d.order[d.completed])return mistake(g,s);d.completed++;
  return d.completed===d.order.length?complete(g,s,160):okSmall(65,'¡Perno listo!');
 }
 if(s.id==='match'&&type==='symbol'&&integer(value,0,3)){
  if(value!==d.sequence[d.completed])return mistake(g,s);d.completed++;
  return d.completed===d.sequence.length?complete(g,s,170):okSmall(65,'¡Encajó!');
 }
 if(['filter','coil'].includes(s.id)&&type==='clean'&&integer(value,0,11)){
  if(d.cells[value]===0)return {changed:false};d.cells[value]--;d.sweeps++;
  if(d.cells.every(x=>x===0))return complete(g,s,200);
  return okSmall(d.cells[value]===0?24:11,d.cells[value]===0?'¡Limpio!':'Sigue cepillando');
 }
 if(s.id==='drain'&&type==='drop'&&integer(value,0,5)){
  if(value!==d.order[d.completed])return mistake(g,s);d.completed++;
  return d.completed===d.order.length?complete(g,s,180):okSmall(45,'¡Gota atrapada!');
 }
 if(s.id==='test'){
  if(type==='temperature'&&integer(value,18,34)){d.temperature=value;return {changed:true,quiet:true}}
  if(type==='fan'&&integer(value,1,3)){d.fan=value;return {changed:true,quiet:true}}
  if(type==='try'){if(d.temperature===d.target&&d.fan===d.targetFan){d.passed=true;return complete(g,s,280)}return mistake(g,s)}
 }
 return {changed:false};
}
export function frioRecordKey(c){return normalizeFrioConfig(c).mode+':'+normalizeFrioConfig(c).level}
export function sanitizeFrioRecords(raw){const out={};if(!raw||typeof raw!=='object')return out;for(const m of keys(FRIO_MODES))for(const l of keys(FRIO_LEVELS)){const k=m+':'+l,x=raw[k];if(x&&integer(x.score,0,50000)&&integer(x.stars,1,3)&&integer(x.seconds,0,300)&&integer(x.completed,1,100000))out[k]={score:x.score,stars:x.stars,seconds:x.seconds,completed:x.completed}}return out}
export function saveFrioRecord(raw,g){const out=sanitizeFrioRecords(raw);if(g?.status!=='done'||!g.result?.completed)return out;const k=frioRecordKey(g.config),old=out[k],r=g.result;out[k]={score:Math.max(old?.score||0,r.score),stars:Math.max(old?.stars||0,r.stars),seconds:Math.min(old?.seconds??300,r.seconds),completed:Math.min(100000,(old?.completed||0)+1)};return out}
