export const REEF_ITEMS=Object.freeze({
 chest:{name:'Cofre',icon:'🧰',type:'treasure',color:'#f8c849',fact:'Un buen explorador observa y protege el arrecife.'},
 coin:{name:'Moneda dorada',icon:'🪙',type:'treasure',color:'#ffcc43',fact:'Esta moneda es un tesoro ficticio del juego.'},
 gem:{name:'Gema violeta',icon:'💎',type:'treasure',color:'#bf83ee',fact:'Las gemas del juego son imaginarias.'},
 pearl:{name:'Perla',icon:'⚪',type:'treasure',color:'#fff3da',fact:'Las perlas naturales se forman dentro de ciertos moluscos.'},
 plastic:{name:'Botella plástica',icon:'🧴',type:'trash',bin:'plastic',color:'#60e9df',fact:'Una botella plástica se separa del vidrio y del metal.'},
 can:{name:'Lata de bebida',icon:'🥫',type:'trash',bin:'metal',color:'#fb837c',fact:'Las latas de aluminio son residuos metálicos.'},
 glass:{name:'Botella de vidrio',icon:'🍾',type:'trash',bin:'glass',color:'#9fe37e',fact:'El vidrio se separa de los envases plásticos.'},
 boot:{name:'Bota vieja',icon:'🥾',type:'trash',bin:'other',color:'#dba66a',fact:'El calzado viejo requiere un punto de reutilización o disposición adecuada.'},
 net:{name:'Red abandonada',icon:'🪢',type:'trash',bin:'other',color:'#f3cc7a',fact:'Las redes abandonadas pueden atrapar animales marinos.'},
 clown:{name:'Pez payaso',icon:'🐠',type:'animal',color:'#ff9a59',fact:'Los peces payaso suelen vivir asociados a anémonas.'},
 bluefish:{name:'Pez azul',icon:'🐟',type:'animal',color:'#77b8ff',fact:'Los peces usan sus aletas para desplazarse y orientarse.'},
 turtle:{name:'Tortuga marina',icon:'🐢',type:'animal',color:'#85df94',fact:'Las tortugas marinas respiran aire y suben a la superficie.'},
 seahorse:{name:'Caballito de mar',icon:'🐴',type:'animal',color:'#ffc65a',fact:'Los caballitos de mar se desplazan con su pequeña aleta dorsal.'},
 octopus:{name:'Pulpo',icon:'🐙',type:'animal',color:'#d68dfc',fact:'Los pulpos tienen ocho brazos.'},
 ray:{name:'Raya',icon:'🐟',type:'animal',color:'#8ebfff',fact:'Las rayas tienen aletas pectorales anchas.'},
 starfish:{name:'Estrella de mar',icon:'⭐',type:'animal',color:'#ff97b7',fact:'Las estrellas de mar no son peces; pertenecen a los equinodermos.'}
});
export const REEF_BINS=Object.freeze({plastic:{name:'Plástico',icon:'♻️',color:'#eae357'},metal:{name:'Metal',icon:'♻️',color:'#bbc9db'},glass:{name:'Vidrio',icon:'♻️',color:'#73d18a'},other:{name:'Otros residuos',icon:'🗑️',color:'#cfacd5'}});
export const REEF_MODES=Object.freeze({expedition:{name:'Expedición completa',icon:'🧭'},treasure:{name:'Busca tesoros',icon:'💎'},cleanup:{name:'Rescata el arrecife',icon:'♻️'},photo:{name:'Safari fotográfico',icon:'📸'}});
export const REEF_LEVELS=Object.freeze({easy:{name:'Explorador',speed:.075,radius:.117},normal:{name:'Buzo',speed:.115,radius:.095},hard:{name:'Capitán',speed:.155,radius:.077}});
export const REEF_LENGTHS=Object.freeze({quick:{name:'Exprés',seconds:45,mixed:6,single:4},normal:{name:'Normal',seconds:75,mixed:9,single:6},long:{name:'Expedición',seconds:110,mixed:12,single:9}});
export const REEF_WORLDS=Object.freeze({coral:{name:'Arrecife coral',colors:['#23bcd0','#147799','#102c62']},kelp:{name:'Bosque marino',colors:['#31c99d','#168779','#123c59']},night:{name:'Bahía nocturna',colors:['#645cbb','#314287','#100f3c']}});
export const REEF_ROWS=[.30,.55,.80];
const IDs=Object.keys(REEF_ITEMS),byType=t=>IDs.filter(id=>REEF_ITEMS[id].type===t),TYPES=['treasure','trash','animal'];
const choose=(v,o,d)=>Object.hasOwn(o,v)?v:d,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),int=(v,a,b)=>Number.isFinite(+v)?clamp(Math.floor(+v),a,b):a;
export function reefConfig(v={}){return {mode:choose(v?.mode,REEF_MODES,'expedition'),level:choose(v?.level,REEF_LEVELS,'easy'),length:choose(v?.length,REEF_LENGTHS,'quick'),world:choose(v?.world,REEF_WORLDS,'coral'),school:v?.school===true}}
export function reefRng(seed){let x=Number(seed)>>>0;return n=>Math.floor((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296*n)}
function chooseMission(g){
 const r=g.random,type=g.cfg.mode==='expedition'?TYPES[g.completed%3]:g.cfg.mode==='cleanup'?'trash':g.cfg.mode==='photo'?'animal':'treasure',list=byType(type);
 let target=null;if(type!=='trash'){let pool=list.filter(id=>!g.targetHistory.has(id));if(!pool.length){for(const id of list)g.targetHistory.delete(id);pool=list}target=pool[r(pool.length)];g.targetHistory.add(target)}
 g.mission={type,target,errors:0};
 const fill=Array.from({length:12},()=>IDs[r(IDs.length)]);
 // At least two correct targets in different depths and educational variety in other slots.
 const row=r(3),row2=(row+1+r(2))%3,protectedSlots=new Set([row*4+1+r(2),row2*4+1+r(2)]);
 const reservedTrash=type==='trash'?list.filter(id=>!g.recycled.has(id)):[];const trashPool=reservedTrash.length?reservedTrash:list;let previousTrash=null;for(const i of protectedSlots){if(target)fill[i]=target;else{const choices=trashPool.filter(id=>id!==previousTrash),pool=choices.length?choices:list;fill[i]=pool[r(pool.length)];previousTrash=fill[i]}}
 let i=0;
 for(const category of TYPES){const present=fill.findIndex(id=>REEF_ITEMS[id].type===category);if(present>=0)protectedSlots.add(present)}
 for(const category of TYPES){if(!fill.some(id=>REEF_ITEMS[id].type===category)){while(protectedSlots.has(i))i++;const candidates=byType(category);fill[i]=candidates[r(candidates.length)];protectedSlots.add(i++)}}
 g.objects=Array.from({length:12},(_,j)=>{const row=Math.floor(j/4),index=j%4;return {uid:g.completed*12+j,id:fill[j],row,offset:index*.31+row*.072,direction:row===1?-1:1,speed:REEF_LEVELS[g.cfg.level].speed*(1+row*.12)}});
 g.boardAt=g.elapsed;g.pending=null;g.feedback=null;g.aim=.5;g.row=1;g.phase='active';return g.mission;
}
export function createReef(raw={},seed=Date.now()){const cfg=reefConfig(raw),len=REEF_LENGTHS[cfg.length],g={cfg,random:reefRng(seed),elapsed:0,boardAt:0,phase:'countdown',countdown:3000,time:len.seconds*1000,limit:len.seconds*1000,total:cfg.mode==='expedition'?len.mixed:len.single,completed:0,score:0,attempts:0,correct:0,wrong:0,wrongSort:0,perfect:0,streak:0,bestStreak:0,serial:0,objects:[],mission:null,pending:null,feedback:null,result:null,photos:new Set(),recycled:new Set(),targetHistory:new Set()};chooseMission(g);g.phase='countdown';return g}
export function reefObjectX(g,o,at=g.elapsed){const v=o.offset+o.direction*o.speed*Math.max(0,at-g.boardAt)/1000;return ((v%1.24+1.24)%1.24)-.12}
export function reefObjects(g,at=g.elapsed){return g.objects.map(o=>({...o,x:reefObjectX(g,o,at),y:REEF_ROWS[o.row]}))}
export function reefAim(g,x,row=g?.row){if(!g||g.phase!=='active'||g.pending||!Number.isFinite(x)||!Number.isInteger(row)||row<0||row>2)return false;g.aim=clamp(x,.06,.94);g.row=row;return true}
const fallMs=row=>380+row*175;
export function reefImpactTime(g){return g.elapsed+(g.mission.type==='animal'?180:fallMs(g.row))}
function nearest(g,x,row,at){const radius=REEF_LEVELS[g.cfg.level].radius;return reefObjects(g,at).filter(o=>o.row===row&&o.x>=-.04&&o.x<=1.04&&Math.abs(o.x-x)<=radius).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)||a.uid-b.uid)[0]||null}
export function reefTargetMatches(g,item){if(!g||!item||!REEF_ITEMS[item.id])return false;return g.mission.type==='trash'?REEF_ITEMS[item.id].type==='trash':item.id===g.mission.target}
export function reefPreview(g){if(!g||g.phase!=='active'||g.pending)return null;const o=nearest(g,g.aim,g.row,reefImpactTime(g));return {item:o?.id||null,correct:reefTargetMatches(g,o)}}
// Optional access support in untimed school play. This only aims; it never triggers or scores.
export function reefAssist(g){if(!g?.cfg.school||g.phase!=='active'||g.pending)return false;
 const candidates=[];
 for(let row=0;row<3;row++){const at=g.elapsed+(g.mission.type==='animal'?180:fallMs(row));for(const o of reefObjects(g,at)){if(o.row!==row||!reefTargetMatches(g,o)||o.x<.06||o.x>.94)continue;candidates.push(o)}}
 candidates.sort((a,b)=>Math.abs(a.x-g.aim)+Math.abs(a.row-g.row)*.12-Math.abs(b.x-g.aim)-Math.abs(b.row-g.row)*.12||a.uid-b.uid);
 const target=candidates[0];if(!target)return false;return reefAim(g,target.x,target.row);
}
function end(g){if(g.phase==='done')return;g.phase='done';g.pending=null;const actions=g.attempts+g.wrongSort,accuracy=actions?Math.round((g.correct/actions)*100):0;const timeBonus=!g.cfg.school&&g.completed===g.total?Math.ceil(g.time/1000)*2:0;g.score+=timeBonus;g.result={score:g.score,completed:g.completed,total:g.total,correct:g.correct,attempts:g.attempts,wrong:g.wrong,accuracy:clamp(accuracy,0,100),perfect:g.perfect,bestStreak:g.bestStreak,photos:[...g.photos],recycled:[...g.recycled],timeBonus,stars:g.completed===g.total&&accuracy>=85?3:g.completed===g.total||g.completed>=Math.ceil(g.total*.6)?2:g.completed?1:0};g.serial++}
function error(g,text){g.wrong++;g.streak=0;g.mission.errors++;g.feedback={ok:false,text};g.serial++}
function success(g,item){g.correct++;g.completed++;g.streak++;g.bestStreak=Math.max(g.bestStreak,g.streak);let points=120+Math.min(100,(g.streak-1)*12);if(!g.mission.errors){g.perfect++;points+=50}g.score+=points;const def=REEF_ITEMS[item.id];if(def.type==='animal')g.photos.add(item.id);if(def.type==='trash')g.recycled.add(item.id);g.feedback={ok:true,text:((def.type==='animal'?'¡Foto perfecta! ':def.type==='trash'?'¡Residuo clasificado! ':'¡Tesoro encontrado! ')+def.name),fact:def.fact,points,item:item.id};g.phase='feedback';g.serial++;if(g.completed>=g.total)end(g)}
export function reefAction(g){if(!g||g.phase!=='active'||g.pending)return false;g.attempts++;const kind=g.mission.type==='animal'?'photo':'drop',impact=reefImpactTime(g);g.pending={kind,start:g.elapsed,impact,end:impact,x:g.aim,row:g.row,item:null};g.feedback=null;g.serial++;return true}
function resolveImpact(g){const p=g.pending,item=nearest(g,p.x,p.row,p.impact);p.item=item;
 if(p.kind==='drop'){p.kind='rise';p.start=p.impact;p.end=p.impact+fallMs(p.row)*.87;return}
 g.pending=null;
 if(item&&reefTargetMatches(g,item))success(g,item);else error(g,item?'Buscabas '+REEF_ITEMS[g.mission.target].name+'. Observa su forma.':'No había un animal en el visor. Alinea el encuadre y prueba otra vez.')
}
function resolveRise(g){const p=g.pending,item=p.item;g.pending=null;if(!item){error(g,'La pinza volvió vacía. Alinea el objetivo y el nivel.');return}
 if(!reefTargetMatches(g,item)){const def=REEF_ITEMS[item.id];error(g,def.type==='animal'?'¡Déjalo nadar! Observa la vida marina sin atraparla.':'Busca el objetivo de la misión, no '+def.name+'.');return}
 if(g.mission.type==='trash'){g.phase='sort';g.sortItem=item;g.feedback={ok:true,text:'¡Rescataste '+REEF_ITEMS[item.id].name+'! ¿En qué grupo va?',item:item.id};g.serial++;return}
 success(g,item)
}
export function reefSort(g,bin){if(!g||g.phase!=='sort'||!Object.hasOwn(REEF_BINS,bin)||!g.sortItem)return false;const item=g.sortItem,def=REEF_ITEMS[item.id];if(bin!==def.bin){g.wrongSort=(g.wrongSort||0)+1;error(g,'Pista: '+def.fact);return false}g.sortItem=null;success(g,item);return true}
export function reefNext(g){if(g?.phase!=='feedback')return false;chooseMission(g);g.serial++;return true}
export function reefTick(g,dt){if(!g||!Number.isFinite(dt)||dt<=0||g.phase==='done')return;let d=dt;if(g.phase==='countdown'){const q=Math.min(d,g.countdown);g.countdown-=q;d-=q;if(g.countdown<=0){g.phase='active';g.serial++}}if(g.phase!=='active'||d<=0)return;
 let budget=g.cfg.school?d:Math.min(d,g.time);while(budget>0&&g.phase==='active'){
 const next=g.pending?Math.max(0,g.pending.end-g.elapsed):Infinity,step=Math.min(budget,next);
 if(step){g.elapsed+=step;if(!g.cfg.school)g.time=Math.max(0,g.time-step);budget-=step}
 if(!g.cfg.school&&g.time<=0){end(g);return}
 if(g.pending&&g.elapsed+1e-6>=g.pending.end){if(g.pending.kind==='rise')resolveRise(g);else resolveImpact(g)}else break
 }
}
export function reefHook(g){if(!g.pending)return {x:g.aim,y:.12,kind:'idle',item:null,row:g.row};const p=g.pending,k=clamp((g.elapsed-p.start)/Math.max(1,p.end-p.start),0,1),y=REEF_ROWS[p.row];return {x:p.x,y:p.kind==='photo'?y:p.kind==='drop'?.12+(y-.12)*k:y+(.12-y)*k,kind:p.kind,item:p.item?.id||null,row:p.row}}
export function reefScope(v){return typeof v==='string'&&/^[a-zA-Z0-9_:-]{1,120}$/.test(v)?v:'guest'}
export function reefKey(cfg){const c=reefConfig(cfg);return [c.mode,c.level,c.length,c.school?'school':'speed'].join(':')}
export function reefRecords(raw){const out={};if(raw&&typeof raw==='object')for(const mode of Object.keys(REEF_MODES))for(const level of Object.keys(REEF_LEVELS))for(const length of Object.keys(REEF_LENGTHS))for(const school of [false,true]){const k=reefKey({mode,level,length,school}),v=raw[k];if(v&&typeof v==='object')out[k]={score:int(v.score,0,1000000),stars:int(v.stars,0,3),plays:int(v.plays,0,99999),best:int(v.best,0,12)}}return out}
export function reefSave(raw,g){const r=reefRecords(raw);if(g?.phase!=='done'||!g.result)return r;const k=reefKey(g.cfg),o=r[k]||{score:0,stars:0,plays:0,best:0};r[k]={score:Math.max(o.score,g.result.score),stars:Math.max(o.stars,g.result.stars),plays:Math.min(99999,o.plays+1),best:Math.max(o.best,g.completed)};return r}
