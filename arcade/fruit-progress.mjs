// Only bounded, per-match facts; no room names, IDs inside fields, or raw
// gesture/event logs leave the device via profile synchronization.
const bounded=(v,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):null;
export function normalizeFruitStats(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||![1,2].includes(value.rules))return null;
 const total=bounded(value.total,150),cut=bounded(value.cut,150),bombs=bounded(value.bombs,40),combo=bounded(value.combo,150);
 if([total,cut,bombs,combo].includes(null)||total<1)return null;
 const safeCut=Math.min(total,cut),stats={rules:value.rules,total,cut:safeCut,bombs,combo:Math.min(safeCut,combo)};
 if(value.rules===2){
  const types=bounded(value.types,9),stars=bounded(value.stars,150),burst=bounded(value.burst,150);
  if([types,stars,burst].includes(null))return null;
  return {...stats,types:Math.min(safeCut,types),stars:Math.min(safeCut,stars),burst:Math.min(safeCut,burst)};
 }
 return stats;
}
export function fruitProgressDetail(value){
 const s=normalizeFruitStats(value);if(!s)return '';
 return s.cut+'/'+s.total+' frutas · ×'+s.combo+' combo · '+s.bombs+' '+(s.bombs===1?'bomba':'bombas')+(s.rules===2?' · '+s.types+'/9 tipos':'');
}
export function accumulateFruitStats(aggregate,row){
 const s=row?.completed?normalizeFruitStats(row.fruitStats):null;if(!s)return aggregate;
 aggregate.fruitBestCut=Math.max(aggregate.fruitBestCut||0,s.cut);
 aggregate.fruitBestCombo=Math.max(aggregate.fruitBestCombo||0,s.combo);
 aggregate.fruitBestCoverage=Math.max(aggregate.fruitBestCoverage||0,Math.round(100*s.cut/s.total));
 aggregate.fruitBestSafe=Math.max(aggregate.fruitBestSafe||0,s.bombs===0?s.cut:0);
 if(s.rules===2){
  aggregate.fruitBestTypes=Math.max(aggregate.fruitBestTypes||0,s.types);
  aggregate.fruitBestBurst=Math.max(aggregate.fruitBestBurst||0,s.burst);
 }
 return aggregate;
}
export function fruitAchievementMedals(stats,includePending=false){
 if(!stats||stats.mode!=='fruit')return [];
 return [
  {mark:'🍉',name:'Cosechador · 35 frutas',earned:Number(stats.fruitBestCut)>=35},
  {mark:'⚡',name:'Maestro del combo · ×15',earned:Number(stats.fruitBestCombo)>=15},
  {mark:'🛡️',name:'Pulso firme · 15 frutas sin bombas',earned:Number(stats.fruitBestSafe)>=15},
  {mark:'⭐',name:'Coleccionista · 9 tipos en una partida',earned:Number(stats.fruitBestTypes)>=9}
 ].filter(m=>includePending||m.earned);
}
