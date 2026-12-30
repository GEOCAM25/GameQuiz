// Cruci Quiz Chile v2. Words stay local; only completed-level aggregate stats sync.
export const CRUCI_SAVE_KEY='gq4-cruci-chile';
export const CRUCI_VERSION=2;
export const CRUCI_LEVEL_WORDS=Object.freeze([5,5,7,5,6,4,6,7,8,6,7,8,6,7,8,7,6,5,8,6,5,8,8,6,9,5,6,5,6,5,6,6,6,10,6,6,4,6,6,8]);
export const CRUCI_KEY_ROWS=Object.freeze(['QWERTYUIOP','ASDFGHJKLÑ','ZXCVBNM']);
const regionV1=['Chile','Tradiciones','Bosque','Campo','Cordillera','Bosque','Islas','Norte','Lagos','Lectura','Lectura','Sabores','Sabores','Islas','Ciudad','Costa','Naturaleza','Sabores','Tradiciones','Sabores'];
const clamp=(v,min,max)=>Number.isFinite(+v)?Math.max(min,Math.min(max,Math.floor(+v))):min;
export function cruciNormalize(s){return String(s??'').toUpperCase().normalize('NFD').replace(/N\u0303/g,'Ñ').replace(/[\u0300-\u036f]/g,'').replace(/[^A-ZÑ]/g,'')}
export function cruciLevels(data){
 if(!data||!Array.isArray(data.levels)||!data.levels.length)throw Error('No se pudieron leer los niveles.');
 const seen=new Set();
 return data.levels.map((l,i)=>{
  if(l.id!==i+1||typeof l.name!=='string'||typeof l.secret!=='string'||l.secret!==cruciNormalize(l.secret)||!Array.isArray(l.words)||l.words.length!==l.secret.length||l.words.length<3||l.words.length>12)throw Error('Nivel '+(i+1)+' inválido.');
  const words=l.words.map((w,j)=>{
   if(typeof w.clue!=='string'||!w.clue.trim()||typeof w.answer!=='string'||!w.answer||w.answer!==cruciNormalize(w.answer)||w.answer.length>18||!Number.isInteger(w.cross)||w.answer[w.cross]!==l.secret[j]||seen.has(w.answer))throw Error('Pista '+(j+1)+' inválida.');
   seen.add(w.answer);return {...w};
  });
  return {...l,region:l.region||regionV1[i]||'Chile',difficulty:['easy','normal','hard'].includes(l.difficulty)?l.difficulty:i<5?'easy':i<15?'normal':'hard',words};
 });
}
export function cruciLayout(level){const cross=Math.max(...level.words.map(w=>w.cross)),starts=level.words.map(w=>cross-w.cross),columns=Math.max(...level.words.map((w,i)=>starts[i]+w.answer.length));return {cross,starts,columns}}
export function cruciBlank(level){return {guesses:level.words.map(w=>Array(w.answer.length).fill('')),locks:level.words.map(()=>[]),row:0,cell:0,hints:0,checks:0,errors:0,elapsed:0,completedAt:0,editedAt:0,legacy:false,legacyUnknown:false}}
export function cruciSolved(p,level,row){const w=level.words[row];return !!w&&p.guesses[row]?.join('')===w.answer}
export function cruciComplete(p,level){return !!p&&level.words.every((w,i)=>cruciSolved(p,level,i))}
export function cruciSolvedCount(p,level){return level.words.reduce((n,w,i)=>n+Number(cruciSolved(p,level,i)),0)}
export function cruciProgress(value,level){
 const p=cruciBlank(level);if(!value||typeof value!=='object')return p;
 const guesses=value.guesses;
 if(!Array.isArray(guesses)||guesses.length!==level.words.length)return p;
 p.guesses=level.words.map((w,i)=>Array.from({length:w.answer.length},(_,j)=>typeof guesses[i]?.[j]==='string'?cruciNormalize(guesses[i][j]).slice(0,1):''));
 p.locks=level.words.map((w,i)=>Array.isArray(value.locks?.[i])?[...new Set(value.locks[i].filter(j=>Number.isInteger(j)&&j>=0&&j<w.answer.length&&p.guesses[i][j]===w.answer[j]))].sort((a,b)=>a-b):[]);
 const wasLegacy=typeof value.legacy==='boolean'?value.legacy:!Object.hasOwn(value,'locks');
 p.hints=clamp(value.hints,0,216);p.checks=clamp(value.checks,0,2000);p.errors=clamp(value.errors,0,p.checks);p.elapsed=clamp(value.elapsed,0,86400);p.completedAt=cruciComplete(p,level)?clamp(value.completedAt,0,Number.MAX_SAFE_INTEGER):0;p.editedAt=clamp(value.editedAt,0,Number.MAX_SAFE_INTEGER);p.legacy=wasLegacy&&cruciComplete(p,level);p.legacyUnknown=p.legacy&&value.legacyUnknown===true;
 p.row=clamp(value.row,0,level.words.length-1);p.cell=clamp(value.cell,0,level.words[p.row].answer.length-1);
 if(cruciSolved(p,level,p.row)&&!cruciComplete(p,level)){p.row=level.words.findIndex((w,i)=>!cruciSolved(p,level,i));p.cell=firstCell(p,level,p.row)}
 return p;
}
export function cruciDay(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 return ['year','month','day'].map(x=>parts.find(p=>p.type===x).value).join('-')
}
export function cruciDailyIndex(day,count){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isInteger(count)||count<1)return 0;const d=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(d)||new Date(d).toISOString().slice(0,10)!==day)return 0;return (Math.floor(d/86400000)%count+count)%count}
export function cruciSaved(raw,levels,cloudRows=[],day=cruciDay()){
 const s={version:CRUCI_VERSION,level:0,selectedAt:0,progress:{},daily:null,dailyRecords:[]};const prior=raw&&typeof raw==='object'?raw:{};
 s.level=clamp(prior.level,0,levels.length-1);s.selectedAt=clamp(prior.selectedAt,0,Number.MAX_SAFE_INTEGER);
 for(const l of levels)if(prior.progress&&Object.hasOwn(prior.progress,l.id))s.progress[l.id]=cruciProgress(prior.progress[l.id],l);
 // Ledger reconciles completed levels on another signed-in device, without exposing or syncing draft letters.
 for(const r of cloudRows||[]){if(r?.mode!=='cruci'||r.completed!==true||typeof r.id!=='string'||!/^cruci-level:\d+$/.test(r.id))continue;const id=+r.id.split(':')[1],l=levels[id-1];if(!l||id!==l.id||r.total!==l.words.length)continue;
  if(!cruciComplete(s.progress[id],l)){const p=cruciBlank(l),stats=r.cruciStats?.rules===CRUCI_VERSION&&r.cruciStats.level===id&&r.cruciStats.words===l.words.length?r.cruciStats:null,legacyHints=String(r.detail||'').match(/(\d+) pistas/)?.[1];p.guesses=l.words.map(w=>[...w.answer]);p.hints=clamp(stats?.hints??legacyHints,0,216);p.checks=clamp(stats?.checks,0,2000);p.errors=clamp(stats?.errors,0,p.checks);p.elapsed=clamp(stats?.elapsed,0,86400);p.completedAt=clamp(r.date,0,Number.MAX_SAFE_INTEGER);p.legacy=!stats;p.legacyUnknown=!stats&&legacyHints==null;s.progress[id]=p}
 }
 // A corrupted or over-jumped current index never unlocks a level beyond the first unfinished one.
 const next=levels.findIndex(l=>!cruciComplete(s.progress[l.id],l));if(next>=0&&s.level>next)s.level=next;
 if(Array.isArray(prior.dailyRecords)){const unique=new Map();for(const r of prior.dailyRecords){if(r&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&Number.isInteger(r.level)&&r.level>=1&&r.level<=levels.length&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=3)unique.set(r.day,{day:r.day,level:r.level,stars:r.stars,elapsed:clamp(r.elapsed,0,86400)})}s.dailyRecords=[...unique.values()].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,60)}
 const idx=cruciDailyIndex(day,levels.length),level=levels[idx];if(prior.daily?.day===day&&prior.daily?.level===level.id)s.daily={day,level:level.id,progress:cruciProgress(prior.daily.progress,level)};
 return s;
}
export function cruciUnlocked(s,levels,i){return i===0||levels.slice(0,i).every(l=>cruciComplete(s.progress[l.id],l))}
export function cruciStars(p){return p.hints===0&&p.checks===0&&p.errors===0?3:p.hints<=2&&p.checks+p.errors<=4?2:1}
export function cruciStats(p,l){if(!cruciComplete(p,l)||p.legacy)return null;return {rules:CRUCI_VERSION,level:l.id,words:l.words.length,hints:p.hints,checks:p.checks,errors:p.errors,elapsed:p.elapsed,stars:cruciStars(p)}}
export function cruciScore(stats){return stats?stats.words*100+stats.stars*75:0}
export function firstCell(p,l,row){const w=l.words[row],lock=p.locks[row],guesses=p.guesses[row];let i=guesses.findIndex((v,j)=>!v&&!lock.includes(j));if(i<0)i=guesses.findIndex((v,j)=>!lock.includes(j));return i<0?Math.max(0,w.answer.length-1):i}
export function cruciSelect(p,l,row,cell=null){p.row=clamp(row,0,l.words.length-1);p.cell=cell===null?firstCell(p,l,p.row):clamp(cell,0,l.words[p.row].answer.length-1);return p}
export function cruciNextWord(p,l,step=1){const n=l.words.length;for(let i=1;i<=n;i++){const j=(p.row+step*i+n*2)%n;if(!cruciSolved(p,l,j))return cruciSelect(p,l,j)}return cruciSelect(p,l,(p.row+step+n)%n)}
export function cruciMoveCursor(p,l,delta){p.cell=clamp(p.cell+delta,0,l.words[p.row].answer.length-1);return p}
const free=(p,row,i)=>!p.locks[row].includes(i);
export function cruciType(p,l,raw){
 const row=p.row,w=l.words[row];if(cruciSolved(p,l,row))return false;const value=cruciNormalize(raw).slice(0,w.answer.length);if(!value)return false;
 let at=p.cell,changed=false;
 if(value.length===w.answer.length&&at===0){for(let j=0;j<w.answer.length;j++)if(free(p,row,j)){changed||=p.guesses[row][j]!==value[j];p.guesses[row][j]=value[j]}p.cell=w.answer.length-1;return changed}
 for(const ch of value){while(at<w.answer.length&&!free(p,row,at))at++;if(at>=w.answer.length)break;changed||=p.guesses[row][at]!==ch;p.guesses[row][at++]=ch}
 while(at<w.answer.length&&!free(p,row,at))at++;p.cell=Math.min(at,w.answer.length-1);return changed
}
export function cruciDelete(p,l,forward=false){
 const row=p.row;if(cruciSolved(p,l,row))return false;let at=p.cell;const vals=p.guesses[row];
 if(!forward&&(!vals[at]||!free(p,row,at))&&at>0)at--;
 while(at>=0&&at<vals.length&&!free(p,row,at))at+=forward?1:-1;
 if(at<0||at>=vals.length)return false;const changed=!!vals[at];vals[at]='';p.cell=at;return changed
}
export function cruciClear(p,l){if(cruciSolved(p,l,p.row))return false;let changed=false;for(let i=0;i<p.guesses[p.row].length;i++)if(free(p,p.row,i)){changed||=!!p.guesses[p.row][i];p.guesses[p.row][i]=''}p.cell=firstCell(p,l,p.row);return changed}
export function cruciHint(p,l){
 const row=p.row,w=l.words[row];if(cruciSolved(p,l,row))return false;
 let j=p.cell;if(!free(p,row,j)||p.guesses[row][j]===w.answer[j])j=p.guesses[row].findIndex((v,i)=>v!==w.answer[i]&&free(p,row,i));
 if(j<0)return false;p.guesses[row][j]=w.answer[j];p.locks[row].push(j);p.locks[row].sort((a,b)=>a-b);p.hints=Math.min(216,p.hints+1);p.cell=firstCell(p,l,row);return true;
}
export function cruciCheck(p,l){const row=p.row,w=l.words[row];if(cruciSolved(p,l,row))return {status:'solved',wrong:[]};const wrong=p.guesses[row].flatMap((v,j)=>v&&v!==w.answer[j]?[j]:[]);if(!p.guesses[row].every(Boolean))return {status:'empty',wrong:[]};p.checks=Math.min(2000,p.checks+1);p.errors=Math.min(2000,p.errors+Number(wrong.length>0));return {status:wrong.length?'wrong':'solved',wrong}}
export function cruciSecret(p,l){return l.words.map((w,i)=>cruciSolved(p,l,i)?w.answer[w.cross]:'·').join('')}

// Same-device tabs can finish different levels simultaneously. Merge by
// completed state and latest actual edit; elapsed timers never overwrite letters.
function mergeCruciProgress(a,b,level){
 if(!a)return b;if(!b)return a;
 const ac=cruciComplete(a,level),bc=cruciComplete(b,level);let choice=a;
 if(ac!==bc)choice=ac?a:b;
 else if(ac){
  if(a.legacyUnknown!==b.legacyUnknown)choice=a.legacyUnknown?b:a;
  else if(!!a.legacy!==!!b.legacy)choice=a.legacy?b:a;
  else if(a.completedAt&&b.completedAt&&a.completedAt!==b.completedAt)choice=a.completedAt<b.completedAt?a:b;
 }else if((b.editedAt||0)>(a.editedAt||0))choice=b;
 else if(!a.editedAt&&!b.editedAt){
  const count=p=>p.guesses.flat().filter(Boolean).length;
  if(count(b)>count(a))choice=b;
 }
 if(ac||bc)return {...choice};
 // Separate tabs may solve different rows before either receives the other
 // tab's save. Solved words and revealed cells are monotonic; other draft
 // letters still obey the most recent deliberate edit.
 const other=choice===a?b:a,p={...choice,guesses:choice.guesses.map(v=>v.slice()),locks:choice.locks.map(v=>v.slice())};
 for(let row=0;row<level.words.length;row++){
  if(cruciSolved(other,level,row)&&!cruciSolved(p,level,row))p.guesses[row]=other.guesses[row].slice();
  const locks=[...new Set([...(p.locks[row]||[]),...(other.locks[row]||[])])].sort((a,b)=>a-b);
  p.locks[row]=locks;for(const i of locks)p.guesses[row][i]=level.words[row].answer[i];
 }
 p.hints=Math.min(216,Math.max(a.hints,b.hints,p.locks.flat().length));p.checks=Math.max(a.checks,b.checks);p.errors=Math.min(p.checks,Math.max(a.errors,b.errors));p.elapsed=Math.max(a.elapsed||0,b.elapsed||0);p.editedAt=Math.max(a.editedAt||0,b.editedAt||0);
 if(cruciComplete(p,level))p.completedAt=p.editedAt||0;
 else if(cruciSolved(p,level,p.row))cruciNextWord(p,level);
 return p;
}
export function cruciMergeSaved(local,remote,levels,day=cruciDay()){
 if(!remote||typeof remote!=='object')return local;
 const r=cruciSaved(remote,levels,[],day),s={...local,progress:{...local.progress}};if(r.selectedAt>(s.selectedAt||0)){s.level=r.level;s.selectedAt=r.selectedAt}
 for(const l of levels){const a=s.progress[l.id],b=r.progress[l.id];if(!a&&!b)continue;s.progress[l.id]=mergeCruciProgress(a,b,l)}
 const records=new Map();for(const e of [...(r.dailyRecords||[]),...(local.dailyRecords||[])])if(e?.day&&!records.has(e.day))records.set(e.day,e);
 s.dailyRecords=[...records.values()].sort((a,b)=>b.day.localeCompare(a.day)).slice(0,60);
 const a=local.daily?.day===day?local.daily:null,b=r.daily?.day===day?r.daily:null;
 if(a&&b&&a.level===b.level)s.daily={day,level:a.level,progress:mergeCruciProgress(a.progress,b.progress,levels[a.level-1])};else s.daily=a||b;
 return s;
}
// Grid entries ignore accents and spaces; review restores common Spanish spelling.
const CRUCI_ORTHOGRAPHY=Object.freeze({
 CHILE:'Chile',MOAI:'moái',COPIHUE:'copihue',CONDOR:'cóndor',MERQUEN:'merquén',PARRA:'Parra',SANFERNANDO:'San Fernando',MARATON:'maratón',RANCAGUA:'Rancagua',BIP:'Bip',VALDIVIA:'Valdivia',TEMUCO:'Temuco',COIGUE:'coigüe',CHILLAN:'Chillán',TALCA:'Talca',CASTRO:'Castro',CURICO:'Curicó',CICLOVIA:'ciclovía',DELFIN:'delfín',VOLCAN:'volcán',PACIFICO:'Pacífico',RAPANUI:'Rapa Nui',ANTOFAGASTA:'Antofagasta',ARCHIPIELAGO:'archipiélago',PICHILEMU:'Pichilemu',HUMBERSTONE:'Humberstone',KULTRUN:'kultrún',PUERTOMONTT:'Puerto Montt',ELQUI:'Elqui',GEISER:'géiser',PUCARA:'pucará',PUNTAARENAS:'Punta Arenas',ANCUD:'Ancud',CHAPALELE:'chapalele',LASERENA:'La Serena',MISTRAL:'Mistral',VOLANTIN:'volantín',VALPARAISO:'Valparaíso',SANTIAGO:'Santiago',NERUDA:'Neruda',IQUIQUE:'Iquique',CHUCAO:'chucao',CHARQUICAN:'charquicán',CHORIPAN:'choripán',LAPIZ:'lápiz',RELOJDESOL:'reloj de sol',BRUJULA:'brújula',ROCIO:'rocío',BOQUERON:'boquerón',TIMON:'timón',LIBELULA:'libélula',NATACION:'natación',TREBOL:'trébol',RAIZ:'raíz',ESQUI:'esquí',BITACORA:'bitácora',ANDEN:'andén',PANADERIA:'panadería',SEMAFORO:'semáforo',BALON:'balón',CAPITAN:'capitán',ARBITRO:'árbitro',FABULA:'fábula',INDICE:'índice',TITULO:'título',PAGINA:'página',SARTEN:'sartén',TELON:'telón',MOJON:'mojón',INVITACION:'invitación',ORBITA:'órbita',CONSTELACION:'constelación',PUDU:'pudú',CHILOE:'Chiloé',ATACAMA:'Atacama',PINGUINO:'pingüino',ANDES:'Andes'
});
export function cruciDisplayAnswer(value){const word=cruciNormalize(value);return CRUCI_ORTHOGRAPHY[word]||word.toLocaleLowerCase('es-CL')}
