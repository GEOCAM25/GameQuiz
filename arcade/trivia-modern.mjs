import {TRIVIA_DIDACTIC} from './trivia-didactic.mjs';
import {TRIVIA_VISUAL_BANK} from './trivia-visual-bank.mjs';
import {relevantTriviaVisual} from './trivia-images.mjs';
export const TRIVIA_RULES=2;
export const TRIVIA_PACKS={topic:'Una categoría',mixed:'Cultura y aprendizaje',visual:'Detective visual'};
export const TRIVIA_SKILLS={easy:'Suave',normal:'Normal',hard:'Experto'};
export const TRIVIA_THEMES={studio:'Concurso',neon:'Laboratorio neón',world:'Expedición'};
export const TRIVIA_IMAGES={auto:'Pistas pertinentes',reveal:'Solo en explicación',off:'Sin fotografías'};
export const TRIVIA_COUNTS=[8,12,20,30];
export const TRIVIA_TIMES=[10,15,25,40];
export const TRIVIA_TOPICS={naturaleza:'Naturaleza',ciencia:'Ciencia',geografia:'Geografía',lenguaje:'Lenguaje',matematicas:'Matemáticas',visual:'Observación',topic:'Categoría'};
export function modernTriviaSettings(s={}){return {triviaRules:2,triviaPack:Object.hasOwn(TRIVIA_PACKS,s.triviaPack)?s.triviaPack:'topic',triviaDifficulty:Object.hasOwn(TRIVIA_SKILLS,s.triviaDifficulty)?s.triviaDifficulty:'normal',triviaTheme:Object.hasOwn(TRIVIA_THEMES,s.triviaTheme)?s.triviaTheme:'studio',triviaImages:s.triviaPack==='visual'?'auto':Object.hasOwn(TRIVIA_IMAGES,s.triviaImages)?s.triviaImages:'auto',triviaCount:TRIVIA_COUNTS.includes(+s.triviaCount)?+s.triviaCount:12,triviaTime:TRIVIA_TIMES.includes(+s.triviaTime)?+s.triviaTime:25}}
export function triviaHistoryKey(settings){return settings?.mode==='trivia'&&settings.triviaRules===2&&settings.triviaPack!=='topic'?'trivia-v2:'+settings.triviaPack:settings?.category||'learn'}
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const legacyHash=s=>{let h=2166136261;for(const c of String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ').replace(/[^a-z0-9 ]/g,'')){h=Math.imul(h^c.charCodeAt(0),16777619)}return (h>>>0).toString(36)};
export function triviaHash(s){let h=2166136261;for(const c of norm(s)){h=Math.imul(h^c.charCodeAt(0),16777619)}return (h>>>0).toString(36)}
export function cleanTriviaPrompt(s){return String(s??'').trim().replace(/¿Qué qué /gi,'¿Qué ').replace(/¿A qué personaje qué personaje /gi,'¿A qué personaje ').replace(/\bde el\b/g,'del').replace(/\ba el\b/g,'al').replace(/\s{2,}/g,' ')}
// Paired facts: inversions of the same relationship share one key, so the
// next round/rematch cannot rehearse the exact same fact backwards.
export function triviaFactFingerprint(q){if(q.origin==='visual')return 'visual:'+q.id;const raw=norm(q.q),ans=norm(q.o?.[q.c]);let m,tag,entity;
 if((m=raw.match(/^cual es el nombre real de (.+)$/))||(m=raw.match(/^que (?:que )?personaje se llama en realidad (.+)$/))){tag='identity';entity=m[1]}
 else if((m=raw.match(/^quien puso la voz original a (.+)$/))||(m=raw.match(/^a que personaje (?:que personaje )?doblo en ingles (.+)$/))){tag='voice';entity=m[1]}
 else if((m=raw.match(/^quien interpreta a (.+)$/))||(m=raw.match(/^que personaje interpreta (.+)$/))){tag='acting';entity=m[1]}
 else if((m=raw.match(/^cual es la capital de (.+)$/))||(m=raw.match(/^que pais tiene como capital (.+)$/))){tag='capital';entity=m[1]}
 if(entity&&ans)return [tag,...[entity,ans].map(x=>x.replace(/^(el|la|los|las) /,'')).sort()].join('|');return 'prompt:'+norm(cleanTriviaPrompt(q.q))}
const valid=q=>q&&typeof q.q==='string'&&q.q.trim().length>=5&&q.q.length<=400&&Array.isArray(q.o)&&q.o.length===4&&q.o.every(o=>typeof o==='string'&&o.trim().length>0&&o.length<=180)&&new Set(q.o.map(norm)).size===4&&Number.isInteger(q.c)&&q.c>=0&&q.c<4;
export function triviaRandom(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function didacticForCategory(c){if(['learn','trivia','curiosos'].includes(c))return TRIVIA_DIDACTIC;if(c==='animales')return TRIVIA_DIDACTIC.filter(q=>q.topic==='naturaleza');if(c==='banderas')return TRIVIA_DIDACTIC.filter(q=>q.topic==='geografia');if(c==='espacio')return TRIVIA_DIDACTIC.filter(q=>q.topic==='ciencia'&&/planeta|sol|tierra|espacial|estrella|neptuno/i.test(q.q));if(c==='cuerpo')return TRIVIA_DIDACTIC.filter(q=>q.topic==='ciencia'&&/cuerpo|corazon|corazón|organo|órgano|insulina|célula|celula|ADN|respirar|oído/i.test(q.q));if(c==='histchile'||c==='chile')return TRIVIA_DIDACTIC.filter(q=>q.topic==='geografia'&&/chile|andes/i.test(q.q));return []}
export function collectModernTrivia(settings,{category='learn',bank=[],easy=[],extra=[]}={}){
 const s=modernTriviaSettings(settings);let all=s.triviaPack==='visual'?TRIVIA_VISUAL_BANK:s.triviaPack==='mixed'?TRIVIA_DIDACTIC:[...easy.map(q=>({...q,level:'easy'})),...didacticForCategory(category),...bank.map(q=>({...q,level:q.level||'normal'})),...extra.map(q=>({...q,level:q.level||'normal'}))];
 const conflict=new Map(),bad=new Set();for(const q of all.filter(valid)){const key=norm(cleanTriviaPrompt(q.q)),ans=norm(q.o[q.c]);if(q.origin==='visual')continue;if(conflict.has(key)&&conflict.get(key)!==ans)bad.add(key);conflict.set(key,ans)}
 const groups=new Map();for(const q of all.filter(valid)){if(q.origin!=='visual'&&bad.has(norm(cleanTriviaPrompt(q.q))))continue;const fact=triviaFactFingerprint(q),key=triviaHash(fact);if(!groups.has(key))groups.set(key,[]);groups.get(key).push({...q,fact,key,legacyKey:legacyHash(q.q),q:cleanTriviaPrompt(q.q),level:Object.hasOwn(TRIVIA_SKILLS,q.level)?q.level:'normal',topic:Object.hasOwn(TRIVIA_TOPICS,q.topic)?q.topic:'topic'})}return groups;
}
const remoteVisual=v=>v?{img:v.src,imgAlt:v.alt,imgCredit:v.credit,imgSource:v.source,imgLicense:v.license,imgLicenseUrl:v.licenseUrl}:null;
export function makeModernTrivia(settings,seed,source={}){
 const s=modernTriviaSettings(settings),r=triviaRandom(seed),groups=collectModernTrivia(s,source),rec=new Map((source.recent||[]).map((x,i)=>[x,i])),category=source.category||'learn';if(!groups.size)throw Error('No hay preguntas válidas en esta categoría.');
 const pool=[...groups.values()].map(variants=>{let prefer=variants;if(variants.some(q=>q.level===s.triviaDifficulty))prefer=variants.filter(q=>q.level===s.triviaDifficulty);let item=shuffle(prefer,triviaRandom((seed^parseInt(variants[0].key,36))>>>0))[0];const last=Math.max(-1,...variants.flatMap(v=>[rec.get(v.key)??-1,rec.get(v.legacyKey)??-1]));return {...item,last}});
 // Draw from unseen facts first, then oldest previously seen. Within each
 // tier, weight the requested difficulty and rotate educational topics.
 let fresh=shuffle(pool.filter(q=>q.last<0),r),old=pool.filter(q=>q.last>=0).sort((a,b)=>a.last-b.last),deck=[],topicHits={},previous='',prevAnswer=-1,posRun=0;
 const fixed=Array.isArray(source.triviaSet)&&source.triviaSet.length?source.triviaSet:null;if(fixed&&(!fixed.every(key=>groups.has(key))||new Set(fixed).size!==fixed.length||fixed.length>s.triviaCount))throw Error('Esta serie exacta ya no está disponible.');
 const desired=s.triviaDifficulty==='easy'?['easy','easy','easy','normal']:s.triviaDifficulty==='hard'?['hard','normal','hard','normal','easy']:['easy','normal','normal','hard'];
 for(let i=0;i<(fixed?fixed.length:Math.min(s.triviaCount,groups.size));i++){
  const candidates=fresh.length?fresh:old,want=desired[i%desired.length];let allowed=candidates;
  if(fresh.length){if(s.triviaPack==='mixed'){const min=Math.min(...allowed.map(q=>topicHits[q.topic]||0));allowed=allowed.filter(q=>(topicHits[q.topic]||0)===min)}const tier=allowed.filter(q=>q.level===want);if(tier.length)allowed=tier;if(s.triviaPack==='visual'){const min=Math.min(...allowed.map(q=>topicHits[q.family]||0));allowed=allowed.filter(q=>(topicHits[q.family]||0)===min)}const diverse=allowed.filter(q=>(s.triviaPack==='visual'?q.family:q.topic)!==previous);if(diverse.length)allowed=diverse;}
  const q=fixed?pool.find(x=>x.key===fixed[i]):allowed[0];if(!fixed)candidates.splice(candidates.indexOf(q),1);previous=s.triviaPack==='visual'?q.family:q.topic;topicHits[previous]=(topicHits[previous]||0)+1;
  const orderRng=triviaRandom((seed^parseInt(q.key,36)^Math.imul(i+1,2654435761))>>>0);let order=shuffle([0,1,2,3],orderRng),answer=order.indexOf(q.c);if(posRun>=2&&answer===prevAnswer){const j=(answer+1+Math.floor(orderRng()*3))%4;[order[answer],order[j]]=[order[j],order[answer]];answer=j}posRun=answer===prevAnswer?posRun+1:1;prevAnswer=answer;
  let img=null,revealImg=null;if(s.triviaPack==='visual'){img={img:q.img,imgAlt:q.imgAlt,imgCredit:'GameQuiz original',imgSource:'',imgLicense:'',imgLicenseUrl:''};}else if(s.triviaImages!=='off'){const v=remoteVisual(relevantTriviaVisual(category,q,seed+i));if(s.triviaImages==='reveal')revealImg=v;else img=v;}
  deck.push({id:`trivia2-${seed}-${i}`,kind:'trivia',triviaRules:2,triviaKey:q.key,triviaTopic:q.topic,triviaLevel:q.level,triviaFresh:q.last<0,triviaPack:s.triviaPack,triviaTheme:s.triviaTheme,triviaTime:s.triviaTime,triviaVisual:q.origin==='visual',prompt:q.q,options:order.map(j=>q.o[j]),answer,emoji:q.e||'🧠',explanation:q.explanation||`La respuesta correcta es «${q.o[q.c]}».`,img:img?.img||null,imgAlt:img?.imgAlt||'',imgCredit:img?.imgCredit||'',imgSource:img?.imgSource||'',imgLicense:img?.imgLicense||'',imgLicenseUrl:img?.imgLicenseUrl||'',triviaRevealImage:revealImg});
 }
 return deck;
}
