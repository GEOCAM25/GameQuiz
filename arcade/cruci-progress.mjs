import {CRUCI_VERSION,CRUCI_LEVEL_WORDS,cruciStars,cruciScore} from './cruci-core.mjs';
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
export function normalizeCruciStats(v){
 if(!v||v.rules!==CRUCI_VERSION||!integer(v.level,1,CRUCI_LEVEL_WORDS.length)||v.words!==CRUCI_LEVEL_WORDS[v.level-1]||!integer(v.hints,0,216)||!integer(v.checks,0,2000)||!integer(v.errors,0,v.checks)||!integer(v.elapsed,0,86400))return null;
 const s={rules:CRUCI_VERSION,level:v.level,words:v.words,hints:v.hints,checks:v.checks,errors:v.errors,elapsed:v.elapsed};s.stars=cruciStars(s);s.score=cruciScore(s);return s;
}
export function cruciRow(id,words,hints,stats,date=Date.now()){
 const clean=normalizeCruciStats(stats);if(!integer(id,1,CRUCI_LEVEL_WORDS.length)||words!==CRUCI_LEVEL_WORDS[id-1]||clean&&clean.level!==id||stats!=null&&!clean||!clean&&id>20)return null;
 return {id:'cruci-level:'+id,mode:'cruci',kind:'solo',key7:'cruci-level:'+id,date,score:clean?.score||0,total:words,correct:words,streak:0,completed:true,final:true,win:null,accuracy:false,detail:clean?cruciProgressDetail(clean):'Nivel '+id+' completado · '+Math.max(0,Math.floor(Number(hints)||0))+' ayudas previamente usadas',...(clean?{cruciStats:clean}:{})}
}
export function cruciProgressDetail(value){const s=normalizeCruciStats(value);return s?'Nivel '+s.level+' · '+s.words+' palabras · '+s.stars+'/3 estrellas · '+s.hints+' ayuda'+(s.hints===1?'':'s')+' · '+Math.floor(s.elapsed/60)+':'+String(s.elapsed%60).padStart(2,'0'):''}
export function validCruciRowId(row,stats){return !!stats&&row.id==='cruci-level:'+stats.level&&row.completed===true;}
export function preferCruciRecord(a,b){
 const x=normalizeCruciStats(a?.cruciStats),y=normalizeCruciStats(b?.cruciStats);if(!x&&!y)return null;
 if(!x)return b;if(!y)return a;if(x.level!==y.level)return a;
 // Earliest first completion wins, never combining two plays to invent perfect statistics.
 if(Number(a.date||Infinity)!==Number(b.date||Infinity))return Number(a.date||Infinity)<Number(b.date||Infinity)?a:b;
 const ak=JSON.stringify(x),bk=JSON.stringify(y);return ak<=bk?a:b;
}
export function accumulateCruciStats(g,r){
 if(!r?.completed||typeof r.id!=='string'||!/^cruci-level:\d+$/.test(r.id))return g;
 const id=+r.id.split(':')[1];if(!integer(id,1,CRUCI_LEVEL_WORDS.length)||r.total!==CRUCI_LEVEL_WORDS[id-1])return g;
 const s=normalizeCruciStats(r.cruciStats);g.cruciLevels=(g.cruciLevels||0)+1;g.cruciWords=(g.cruciWords||0)+CRUCI_LEVEL_WORDS[id-1];
 if(s&&s.level===id){g.cruciStars=(g.cruciStars||0)+s.stars;g.cruciPerfect=(g.cruciPerfect||0)+Number(s.stars===3);g.cruciHints=(g.cruciHints||0)+s.hints;g.cruciModern=(g.cruciModern||0)+1}
 return g;
}
export function cruciAchievementMedals(g={},all=false){
 return [['🗺️','Primer destino',g.cruciLevels>=1],['📚','Coleccionista de palabras',g.cruciWords>=100],['⛰️','Ruta de diez niveles',g.cruciLevels>=10],['🌟','Diez mapas perfectos',g.cruciPerfect>=10],['🇨🇱','Mitad de Chile',g.cruciLevels>=20],['🏅','Viaje completo',g.cruciLevels>=CRUCI_LEVEL_WORDS.length]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(m=>all||m.earned)
}
