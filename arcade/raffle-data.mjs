// Pure raffle data, fairness and validation; shared by the client and authenticated server.
export const MAX_RAFFLE_PARTICIPANTS=1000;
export const MAX_RAFFLE_WINNERS=100;
export const RAFFLE_STORAGE_KEY='gamequiz-raffle-v1';
export const RAFFLE_MODES=Object.freeze(['wheel','scratch','tombola','race']);
export const MAX_LABEL=100;
export const MAX_TEXT=50000;

export function cleanLabel(value){return String(value).trim().replace(/[\s\u00a0]+/g,' ');}
export function normalizedName(value){return cleanLabel(value).normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es');}

/** One person per non-empty line. Accents, case and repeated spaces do not
 * create an extra ticket. Keep the first spelling, with an explicit warning. */
export function parseRaffleNames(value){
 const names=[],duplicates=[],seen=new Set();let invalid=0;
 for(const line of String(value??'').slice(0,MAX_TEXT).split(/\r?\n|\r/)){
  const name=cleanLabel(line);if(!name)continue;
  if(name.length>MAX_LABEL){invalid++;continue;}
  const key=normalizedName(name);if(!key){invalid++;continue;}
  if(seen.has(key)){duplicates.push(name);continue;}
  seen.add(key);names.push(name);
 }
 return {names,duplicates,invalid};
}
export function parseRafflePrizes(value){
 const prizes=[],invalid=[];
 for(const line of String(value??'').slice(0,MAX_TEXT).split(/\r?\n|\r/)){
  const prize=cleanLabel(line);if(!prize)continue;
  if(prize.length>MAX_LABEL){invalid.push(prize);continue;}
  prizes.push(prize);
 }
 return {prizes,invalid};
}

/** Uniform integer [0,max): reject the incomplete interval at the end of
 * Uint32's range rather than simply modulo-reducing all values. */
export function raffleRandomIndex(max,random=globalThis.crypto){
 if(!Number.isSafeInteger(max)||max<1||max>2**32)throw new RangeError('Cantidad fuera de rango.');
 if(!random||typeof random.getRandomValues!=='function')throw new Error('Tu navegador no permite un sorteo seguro.');
 const limit=2**32-(2**32%max),buffer=new Uint32Array(1);
 do{random.getRandomValues(buffer)}while(buffer[0]>=limit);
 return buffer[0]%max;
}
export function drawRaffle(names,count,prizes=[],random=globalThis.crypto){
 if(!Array.isArray(names)||!Array.isArray(prizes)||names.length>MAX_RAFFLE_PARTICIPANTS||
    !Number.isInteger(count)||count<1||count>Math.min(names.length,MAX_RAFFLE_WINNERS))
  throw new RangeError('Elige una cantidad válida de ganadores.');
 if(names.some(n=>typeof n!=='string'||!cleanLabel(n)||cleanLabel(n).length>MAX_LABEL)||
    new Set(names.map(normalizedName)).size!==names.length||
    prizes.some(p=>typeof p!=='string'||!cleanLabel(p)||cleanLabel(p).length>MAX_LABEL))
  throw new Error('Revisa los nombres y premios antes de sortear.');
 const pool=[...names],results=[];
 // Partial Fisher–Yates. Every unique participant has the same probability
 // of being any ordered winner and can appear only once per draw.
 for(let i=0;i<count;i++){
  const j=i+raffleRandomIndex(pool.length-i,random);
  [pool[i],pool[j]]=[pool[j],pool[i]];
  results.push({position:i+1,name:pool[i],prize:prizes[i]??''});
 }
 return results;
}
export function raffleText(results){
 return ['Sorteo · GameQuiz',...results.map(r=>r.position+'. '+r.name+(r.prize?' · '+r.prize:''))].join('\n');
}
function csvCell(value){
 // Spreadsheet-safe, including formula and delimiter injection.
 let s=String(value);
 if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}
export function raffleCSV(results){
 return '\ufeff'+[['Puesto','Nombre','Premio'],...results.map(r=>[r.position,r.name,r.prize])].map(row=>row.map(csvCell).join(';')).join('\r\n');
}
export function emptyRaffleDraft(){return {names:'',prizes:'',count:1,results:[],mode:'wheel',fast:false,updatedAt:0,history:[]};}
export function safeHistoryResults(raw){
 if(!Array.isArray(raw)||raw.length<1||raw.length>MAX_RAFFLE_WINNERS)return [];
 const valid=raw.every((r,i)=>r&&r.position===i+1&&typeof r.name==='string'&&r.name.length<=MAX_LABEL&&cleanLabel(r.name)&&typeof r.prize==='string'&&r.prize.length<=MAX_LABEL);
 return valid&&new Set(raw.map(r=>normalizedName(r.name))).size===raw.length?raw.map(({position,name,prize})=>({position,name,prize})):[];
}
export function sanitizeRaffleDraft(raw){
 const draft=emptyRaffleDraft();
 if(!raw||typeof raw!=='object')return draft;
 draft.names=typeof raw.names==='string'?raw.names.slice(0,MAX_TEXT):'';
 draft.prizes=typeof raw.prizes==='string'?raw.prizes.slice(0,MAX_TEXT):'';
 draft.count=Number.isInteger(raw.count)&&raw.count>=1&&raw.count<=MAX_RAFFLE_WINNERS?raw.count:1;
 draft.mode=RAFFLE_MODES.includes(raw.mode)?raw.mode:'wheel';
 draft.fast=raw.fast===true;
 draft.updatedAt=Number.isSafeInteger(raw.updatedAt)&&raw.updatedAt>=0?raw.updatedAt:0;
 if(Array.isArray(raw.results)&&raw.results.length===draft.count){
  const names=new Set(parseRaffleNames(draft.names).names),prizes=parseRafflePrizes(draft.prizes).prizes;
  if(raw.results.every((r,i)=>r&&r.position===i+1&&names.has(r.name)&&r.prize===(prizes[i]??''))&&new Set(raw.results.map(r=>r.name)).size===raw.results.length)
   draft.results=raw.results.map(r=>({position:r.position,name:r.name,prize:r.prize}));
 }
 if(Array.isArray(raw.history))draft.history=raw.history.slice(0,12).flatMap(h=>{const results=safeHistoryResults(h?.results);return results.length&&Number.isSafeInteger(h?.at)&&h.at>=0?[{at:h.at,mode:RAFFLE_MODES.includes(h.mode)?h.mode:'wheel',results}]:[]});
 return draft;
}
