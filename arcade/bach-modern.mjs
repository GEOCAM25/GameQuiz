import {bank} from './bank13.mjs'
import {BACH_THINGS,BACH_BRANDS} from './bach-expanded-bank.mjs'
export const BACH_RULES=2
export const BACH_TOPICS=['Nombre o apellido','País o ciudad','Fruta o verdura','Color o cosa','Animal o ave','Marca o TV']
export const BACH_LETTERS='ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('')
export const BACH_DEFAULT_OMIT=['K','Ñ','Q','W','X','Y','Z']
export function modernBachSettings(s={}){
 const valid=[...new Set([...(Array.isArray(s.omitLetters)?s.omitLetters.filter(l=>BACH_LETTERS.includes(l)):BACH_DEFAULT_OMIT),...BACH_LETTERS.filter(l=>bachLetterCoverage(l).some(n=>n===0))])]
 return {bachRules:2,bachRounds:[3,5,8].includes(+s.bachRounds)?+s.bachRounds:5,bachSeconds:[45,60,90,120].includes(+s.bachSeconds)?+s.bachSeconds:60,
 bachGrace:[5,10,15].includes(+s.bachGrace)?+s.bachGrace:10,bachReview:['auto','group'].includes(s.bachReview)?s.bachReview:'group',
 bachReviewSeconds:[30,60,90].includes(+s.bachReviewSeconds)?+s.bachReviewSeconds:60,
 omitLetters:valid.length<BACH_LETTERS.length?valid:[...BACH_DEFAULT_OMIT]}
}
export function bachNormalize(value){
 return String(value??'').normalize('NFC').trim().toLocaleLowerCase('es').replace(/ñ/g,'\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\u0001/g,'ñ')
 .replace(/[^a-zñ0-9]+/g,' ').trim().replace(/\s+/g,' ')
}
const compact=s=>s.replace(/ /g,'')
const safeText=v=>typeof v==='string'?v.normalize('NFC').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,60):''
const lists=[bank[0],bank[1],bank[2],BACH_THINGS,bank[4],BACH_BRANDS]
const createMaps=()=>lists.map((a,i)=>{
 const map=new Map
 for(const label of a){const key=bachNormalize(label);if(!key)continue;const record={label,key};map.set(key,map.get(key)||record);if(i===5)map.set(compact(key),map.get(compact(key))||record)}
 return map
})
// Normalize common alternatives only when the actual term is known. No fuzzy
// spelling guessing in competitive play; e.g. a nonlisted real brand may be reviewed.
const aliases=[
 [],[['nueva york','new york'],['pekin','beijing'],['bombay','mumbai'],['abiyán','abidjan']],
 [['aguacate','palta'],['fresa','frutilla'],['ananás','piña'],['patata','papa'],['judía verde','poroto verde']],
 [['computadora','computador'],['ordenador','computador'],['plumón','marcador'],['coche','auto'],['domino','dominó'],['plumero','plumero']],
 [['chancho','cerdo'],['puerco','cerdo'],['jabalí','jabali']],
 [['cocacola','Coca Cola'],['coca-cola','Coca Cola'],['mcdonalds','McDonalds'],['oréal','L’Oreal'],['yu gi oh','Yu-Gi-Oh'],['rayban','Ray Ban'],['tvn','TVN'],['levis','Levi’s'],['lay s','Lays'],['oralb','Oral B'],['31 minutos','Treinta y un minutos'],['24 horas','Veinticuatro horas'],['13 reasons why','Trece razones por qué'],['13 razones por qué','Trece razones por qué'],['1000 maneras de morir','Mil maneras de morir']]
]
let dictionaries=null;
function getMaps(){if(dictionaries)return dictionaries;const maps=createMaps();
for(let i=0;i<aliases.length;i++)for(const [a,b] of aliases[i]){
 const ak=bachNormalize(a),bk=bachNormalize(b),record=maps[i].get(bk)||maps[i].get(compact(bk))
 if(record&&ak)maps[i].set(ak,record)
}
 dictionaries=maps;return dictionaries
}
const pluralForms=s=>{
 if(s.endsWith('ces'))return [s.slice(0,-3)+'z',s.slice(0,-1)]
 if(s.endsWith('es'))return [s.slice(0,-2),s.slice(0,-1)]
 if(s.endsWith('s'))return [s.slice(0,-1)]
 return []
}
function lookup(i,key){
 const m=getMaps()[i];if(!m)return null
 const direct=m.get(key)||(i===5?m.get(compact(key)):null)
 // Prefer the known singular when the plural is also in the vocabulary.
 if([2,3,4].includes(i)){const tokens=key.split(' '),last=tokens.pop();for(const singular of pluralForms(last)){const form=[...tokens,singular].join(' '),match=m.get(form);if(match)return match}}
 if(direct)return direct
 if(i===0&&key.includes(' ')){const parts=key.split(' ');if(parts.length<=4&&parts.every(w=>m.has(w)))return {label:parts.map(w=>m.get(w).label).join(' '),key:parts.map(w=>m.get(w).key).join(' ')}}
 return null
}
export function bachCheck(i,value,letter){
 if(!Number.isInteger(i)||i<0||i>=BACH_TOPICS.length)return {status:'invalid',reason:'Categoría inválida.',key:null}
 const word=bachNormalize(value),initial=bachNormalize(letter),digitTitle=i===5&&/^\d/.test(word)?lookup(i,word):null
 if(!word)return {status:'empty',reason:'Sin respuesta.',key:null}
 if(!initial||!word.startsWith(initial)&&!digitTitle?.key.startsWith(initial)||!BACH_LETTERS.includes(String(letter).normalize('NFC').toLocaleUpperCase('es')))return {status:'invalid',reason:'Debe comenzar con la letra '+letter+'.',key:null}
 if(!/[a-zñ]/.test(word)||word.length>60||/(.)\1{5,}/.test(word))return {status:'invalid',reason:'No parece una respuesta válida.',key:null}
 const match=lookup(i,word)
 if(match)return {status:'known',reason:'Coincide con el diccionario.',key:match.key,label:match.label}
 // A word listed only in another category is not automatically rejected: words
 // such as "Jaguar", "Lima" and "Rosa" have multiple legitimate meanings.
 return {status:'unknown',reason:'No encontrada en este diccionario; puede requerir revisión.',key:word}
}
let vocabularyCache=null,coverageCache=null
export function bachVocabularySize(){
 if(!vocabularyCache)vocabularyCache=lists.map(a=>new Set(a.map(bachNormalize).filter(Boolean)).size)
 return [...vocabularyCache]
}
function coverage(){
 if(coverageCache)return coverageCache
 const sets=new Map(BACH_LETTERS.map(l=>[bachNormalize(l),Array.from({length:6},()=>new Set())]))
 for(let i=0;i<lists.length;i++)for(const label of lists[i]){const word=bachNormalize(label),s=sets.get(word[0]);if(s)s[i].add(lookup(i,word)?.key||word)}
 coverageCache=new Map([...sets.entries()].map(([letter,a])=>[letter,a.map(x=>x.size)]))
 return coverageCache
}
export function bachLetterCoverage(letter){return [...(coverage().get(bachNormalize(letter))||Array(6).fill(0))]}
export function bachExamples(i,letter,max=3){
 const initial=bachNormalize(letter),seen=new Set(),examples=[]
 for(const label of lists[i]||[]){const k=bachNormalize(label),record=lookup(i,k);if(k.startsWith(initial)&&record&&!seen.has(record.key)){seen.add(record.key);examples.push(record.label)}if(examples.length>=max)break}
 return examples
}
const securePick=n=>{const a=new Uint32Array(1),limit=0x100000000-0x100000000%n;do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n}
const blank=()=>({values:Array(6).fill(''),noSe:Array(6).fill(false),revision:0,submitted:false})
export function startModernBach(room,now,pick=securePick){
 const settings=modernBachSettings(room.settings),omitted=new Set(settings.omitLetters),allowed=BACH_LETTERS.filter(l=>!omitted.has(l))
 let pool=allowed.filter(l=>!(room.bachUsedLetters||[]).includes(l))
 if(!pool.length){room.bachUsedLetters=[];pool=allowed}
 const letter=pool[pick(pool.length)];room.bachUsedLetters??=[];room.bachUsedLetters.push(letter)
 room.bach={rules:2,settings,letter,drafts:Object.fromEntries(room.players.map(p=>[p.id,blank()])),stopBy:null,reviewed:[],votes:{},scoreRows:null,reviewDeadline:0,electorate:[],seq:0,startedAt:now}
 room.phase='bach-writing';room.startedAt=now;room.deadline=now+settings.bachSeconds*1000
}
const checkDraft=(d,b)=>d.values.map((v,i)=>d.noSe[i]?{status:'empty',reason:'No sé.',key:null}:bachCheck(i,v,b.letter))
const active=room=>room.players.filter(p=>p.connected).map(p=>p.id)
const availableDraft=room=>Object.fromEntries(room.players.filter(p=>room.bach.drafts[p.id]).map(p=>[p.id,room.bach.drafts[p.id]]))
function prepareReview(room,now,score){
 const b=room.bach;if(room.phase!=='bach-writing')return
 room.phase='bach-review';room.deadline=0;b.reviewDeadline=now+b.settings.bachReviewSeconds*1000
 b.electorate=active(room);b.seq++
 const unknown=Object.values(availableDraft(room)).some(d=>checkDraft(d,b).some(c=>c.status==='unknown'))
 if(!unknown||b.settings.bachReview==='auto'||b.electorate.length<2||room.code==='SOLO')score(now)
}
function voting(room,id,i){
 const b=room.bach,eligible=b.electorate.filter(x=>x!==id&&room.players.some(p=>p.id===x)),votes=b.votes[id+':'+i]||{}
 return {eligible:eligible.length,yes:eligible.filter(x=>votes[x]===true).length,no:eligible.filter(x=>votes[x]===false).length,needed:Math.floor(eligible.length/2)+1}
}
export function calculateModernBach(room){
 const b=room.bach,players=room.players.filter(p=>b.drafts[p.id]),rows=players.map(p=>({id:p.id,name:p.name,cells:[],total:0,stats:{known:0,reviewed:0,unknown:0,invalid:0,empty:0,duplicates:0,unique:0,bonus:0,mask:0,submitted:b.drafts[p.id].submitted,stopped:b.stopBy===p.id}}))
 for(let i=0;i<6;i++){
  const validations=new Map(players.map(p=>{
   const d=b.drafts[p.id],check=checkDraft(d,b)[i],v=voting(room,p.id,i)
   const accepted=check.status==='known'||check.status==='unknown'&&b.settings.bachReview==='group'&&v.eligible>0&&v.yes>=v.needed
   return [p.id,{...check,accepted,v}]
  }))
  const noAnswer=players.some(p=>validations.get(p.id).status==='empty')
  const counts=new Map;for(const c of validations.values())if(c.accepted)counts.set(c.key,(counts.get(c.key)||0)+1)
  for(const row of rows){
   const d=b.drafts[row.id],c=validations.get(row.id),duplicates=c.accepted?counts.get(c.key)||1:0,base=c.accepted?(duplicates>1?50:100):0,bonus=c.accepted&&noAnswer?10:0
   if(c.status==='known')row.stats.known++
   if(c.status==='unknown'){row.stats.unknown++;if(c.accepted)row.stats.reviewed++}
   if(c.status==='invalid')row.stats.invalid++
   if(c.status==='empty')row.stats.empty++
   if(c.accepted){row.stats.mask|=1<<i;if(duplicates>1)row.stats.duplicates++;else row.stats.unique++}row.stats.bonus+=bonus
   const reason=c.status==='unknown'?(c.accepted?'Aceptada por mayoría de rivales.':c.v.eligible>0&&b.settings.bachReview==='group'?'Sin aprobación mayoritaria; no suma.':'No encontrada; no suma automáticamente.'):c.reason
   row.cells.push({value:d.values[i],noSe:d.noSe[i],accepted:c.accepted,duplicates,base,bonus,points:base+bonus,status:c.status,reason,label:c.label||null,yes:c.v.yes,no:c.v.no,needed:c.v.needed})
   row.total+=base+bonus
  }
 }
 return rows
}
export function modernBachAction(room,p,a,now,score){
 const b=room.bach;if(!b||b.rules!==2||!b.drafts[p.id])throw Error('No hay ronda activa.')
 if(a.roundId!==room.rounds[room.index]?.id)throw Error(a.roundId?'La ronda cambió.':'Actualiza GameQuiz para jugar Bachillerato STOP.')
 if(room.pause)throw Error('Partida pausada.')
 const prev=b.drafts[p.id]
 if(['draft','stop','submit'].includes(a.kind)){
  if(room.phase!=='bach-writing'||now>=room.deadline)throw Error('Terminó el tiempo.')
  if(prev.submitted)throw Error('Ya entregaste tus respuestas.')
  if(!Array.isArray(a.values)||a.values.length!==6||a.values.some(v=>typeof v!=='string')||!Array.isArray(a.noSe)||a.noSe.length!==6||a.noSe.some(v=>typeof v!=='boolean')||!Number.isSafeInteger(a.revision)||a.revision<1||a.revision>1000000)throw Error('Datos de respuestas inválidos.')
  const next={values:a.values.map(safeText),noSe:a.noSe.slice(),revision:a.revision,submitted:a.kind==='submit'||a.kind==='stop'}
  if(a.revision<prev.revision)throw Error('Respuesta anterior; vuelve a enviar la versión actual.')
  if(a.revision===prev.revision&&JSON.stringify([next.values,next.noSe])!==JSON.stringify([prev.values,prev.noSe]))throw Error('La revisión ya se utilizó.')
  if(a.kind==='stop'&&!checkDraft(next,b).every(c=>c.status==='known'))throw Error('STOP necesita seis respuestas reconocidas.')
  if(a.kind==='submit'&&now-b.startedAt<1500)throw Error('Espera un momento antes de entregar.')
  if(a.kind==='draft'&&a.revision===prev.revision)return
  b.drafts[p.id]=next;b.seq++
  if(a.kind==='stop'&&!b.stopBy){b.stopBy=p.id;room.deadline=Math.min(room.deadline,now+b.settings.bachGrace*1000)}
  if(active(room).length&&active(room).every(id=>b.drafts[id]?.submitted))prepareReview(room,now,score)
  return
 }
 if(room.phase!=='bach-review'||now>=b.reviewDeadline)throw Error('Terminó la revisión.')
 if(a.kind==='vote'){
  if(!Number.isInteger(a.column)||a.column<0||a.column>5||a.player===p.id||!room.players.some(x=>x.id===a.player)||!b.electorate.includes(p.id)||typeof a.valid!=='boolean')throw Error('Voto inválido.')
  const draft=b.drafts[a.player];if(!draft||checkDraft(draft,b)[a.column].status!=='unknown')throw Error('Solo se revisan respuestas no encontradas.')
  const k=a.player+':'+a.column;b.votes[k]??={};b.votes[k][p.id]=a.valid;b.reviewed=b.reviewed.filter(id=>id!==p.id);b.seq++
 }else if(a.kind==='reviewed'){
  if(!b.electorate.includes(p.id))throw Error('No participas en esta revisión.')
  if(!b.reviewed.includes(p.id)){b.reviewed.push(p.id);b.seq++}
 }else if(a.kind==='finish'){
  if(p.id!==room.hostId)throw Error('Solo el anfitrión puede cerrar la revisión.')
  if(!active(room).filter(id=>b.electorate.includes(id)).every(id=>b.reviewed.includes(id)))throw Error('Aún hay jugadores revisando.')
  score(now)
 }else throw Error('Acción de revisión inválida.')
}
export function tickModernBach(room,now,score){
 const b=room.bach;if(!b||b.rules!==2||room.pause)return
 if(room.phase==='bach-writing'&&(now>=room.deadline||active(room).length&&active(room).every(id=>b.drafts[id]?.submitted)))prepareReview(room,now,score)
 else if(room.phase==='bach-review'&&(now>=b.reviewDeadline||active(room).filter(id=>b.electorate.includes(id)).every(id=>b.reviewed.includes(id))))score(now)
}
export function modernBachPublic(room,me){
 const settings=modernBachSettings(room.settings),roundId=room.rounds[room.index]?.id
 if(room.phase==='bach-ready')return {rules:2,roundId,categories:BACH_TOPICS,settings,extension:!!room.bachExtensionStart,vocabulary:bachVocabularySize(),seq:0}
 const b=room.bach;if(!b||b.rules!==2)return null
 const writing=room.phase==='bach-writing',drafts=availableDraft(room),mine=drafts[me]
 const result={rules:2,roundId,settings:b.settings,extension:!!room.bachExtensionStart,outcome:room.phase==='results'?room.bachOutcome:null,letter:b.letter,categories:BACH_TOPICS,mine,stopBy:b.stopBy,reviewed:b.reviewed,reviewDeadline:b.reviewDeadline,seq:b.seq,
 progress:room.players.map(p=>({id:p.id,count:drafts[p.id]?.values.filter((v,i)=>v&&!drafts[p.id].noSe[i]).length||0,submitted:!!drafts[p.id]?.submitted})),
 checks:mine?checkDraft(mine,b).map(c=>({status:c.status,reason:writing?undefined:c.reason})):[]}
 if(!writing){
  result.drafts=drafts;result.canReview=b.electorate.includes(me);result.reviews=Object.fromEntries(Object.entries(drafts).map(([id,d])=>[id,checkDraft(d,b).map((c,i)=>({status:c.status,reason:c.reason,...voting(room,id,i),mineVote:b.votes[id+':'+i]?.[me]}))]))
  result.scoreRows=b.scoreRows;result.examples=BACH_TOPICS.map((_,i)=>bachExamples(i,b.letter))
 }
 return result
}
export function shiftModernBach(room,shift){const b=room.bach;if(b?.rules!==2)return;b.startedAt+=shift;if(b.reviewDeadline)b.reviewDeadline+=shift}
