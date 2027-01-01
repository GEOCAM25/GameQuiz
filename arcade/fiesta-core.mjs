// Pulso Fiesta exprés: standalone arcade, preserving Party Mix room protocol.
export const KINDS={
 trivia:['Feria del saber','trivia','Responde y descubre un dato.'],
 numbers:['Cohete numérico','numbers','Calcula para despegar.'],
 memory:['Caja de memoria','memory','Observa y reproduce la secuencia.'],
 words:['Palabras en desfile','words','Ordena las fichas de la frase.'],
 sequence:['Tren de patrones','sequence','Descubre la siguiente figura.'],
 reaction:['Rayo veloz','reaction','Espera la luz y toca el objetivo correcto.'],
 stroop:['Cambio de color','stroop','Sigue la regla: tinta o palabra.'],
 balance:['Mercado de pesos','balance','Equilibra el total.']
};
export const PACKS={festival:['Gran fiesta',Object.keys(KINDS)],brain:['Liga mental',['trivia','numbers','memory','words','sequence','balance']],reflex:['Ritmo y reflejos',['reaction','memory','stroop','sequence']]};
export const LEVELS={easy:['Explorador',8,24000],normal:['Estrella',12,18000],hard:['Campeón',16,13000]};
export const WORLDS={fair:'Feria de confeti',neon:'Arena neón',studio:'Estudio de TV'};
const own=(obj,k,d)=>typeof k==='string'&&Object.hasOwn(obj,k)?k:d;
export function config(v){return {pack:own(PACKS,v?.pack,'festival'),level:own(LEVELS,v?.level,'easy'),world:own(WORLDS,v?.world,'fair'),school:v?.school===true}}
export const scopeFor=v=>typeof v==='string'&&v.length<=150?v:'guest';
const rng=seed=>{let x=seed>>>0;return ()=>{x=(x+0x6d2b79f5)|0;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const randInt=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=randInt(r,0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
export const SYMBOLS=['★','◆','●','▲','♥','✿','☀','☾'];
export const SYMBOL_NAMES=['Estrella','Rombo','Círculo','Triángulo','Corazón','Flor','Sol','Luna'];
export const COLORS=[['Rojo','#ce3457'],['Azul','#285cb4'],['Verde','#247957'],['Violeta','#7952b1'],['Naranja','#ac501b'],['Turquesa','#138182']];
const TRIVIA=[
 ['¿Qué animal pone huevos?','Gallina','Caballo','Gato','Vaca','Las aves como la gallina se reproducen mediante huevos.'],
 ['¿En qué planeta vivimos?','Tierra','Marte','Venus','Júpiter','La Tierra es el tercer planeta desde el Sol.'],
 ['¿Cuál de estos es un instrumento de cuerda?','Guitarra','Flauta','Tambor','Trompeta','Las cuerdas de la guitarra vibran y producen sonido.'],
 ['¿Qué océano baña las costas de Chile?','Pacífico','Índico','Atlántico','Ártico','El océano Pacífico se extiende frente a la costa occidental de Chile.'],
 ['¿Qué parte de una planta suele absorber agua del suelo?','Raíz','Flor','Fruto','Pétalo','Las raíces absorben agua y minerales.'],
 ['¿Cuántos lados tiene un cuadrado?','Cuatro','Tres','Cinco','Seis','Un cuadrado tiene cuatro lados iguales y cuatro ángulos rectos.'],
 ['¿Qué fruta suele tener semillas en su superficie?','Frutilla','Manzana','Pera','Durazno','Los pequeños aquenios de la frutilla contienen sus semillas.'],
 ['¿Qué estrella da luz a la Tierra durante el día?','Sol','Sirio','Vega','Polaris','El Sol es nuestra estrella.'],
 ['¿Cuál es el metal líquido a temperatura ambiente habitual?','Mercurio','Hierro','Cobre','Aluminio','El mercurio funde a una temperatura inferior a la ambiente habitual.'],
 ['¿Cómo se llama el cambio de líquido a gas?','Vaporización','Fusión','Congelación','Condensación','La vaporización transforma líquido en gas.'],
 ['¿Qué órgano impulsa la sangre?','Corazón','Pulmón','Estómago','Hígado','El corazón bombea sangre a través de los vasos sanguíneos.'],
 ['¿Qué continente contiene Chile?','América','Europa','Asia','Oceanía','Chile está en América del Sur.'],
 ['¿Qué gas necesitan las plantas para la fotosíntesis?','Dióxido de carbono','Helio','Argón','Neón','La fotosíntesis utiliza dióxido de carbono, agua y energía luminosa.'],
 ['¿Cuál es el satélite natural de la Tierra?','Luna','Fobos','Europa','Titán','La Luna orbita nuestro planeta.'],
 ['¿Cuál de estos animales es mamífero?','Delfín','Tiburón','Pulpo','Sardina','Los delfines respiran aire y amamantan a sus crías.'],
 ['¿Qué unidad mide masa?','Kilogramo','Metro','Segundo','Litro','El kilogramo es una unidad de masa.'],
 ['¿Qué parte del oído convierte vibraciones en señales nerviosas?','Cóclea','Párpado','Pupila','Laringe','La cóclea contiene células que transforman vibraciones sonoras en señales nerviosas.'],
 ['¿Cuántos grados tiene un ángulo recto?','90','45','180','360','Un ángulo recto mide 90 grados.'],
 ['¿Qué proceso libera agua de las hojas al aire?','Transpiración','Solidificación','Erosión','Fusión','La transpiración libera vapor de agua, principalmente mediante estomas.'],
 ['¿Qué tipo de energía transforma un panel solar fotovoltaico?','Luminosa','Sonora','Química de alimentos','Térmica del suelo','Las células fotovoltaicas convierten energía luminosa en electricidad.'],
 ['¿Qué capa rodea el núcleo de la Tierra?','Manto','Atmósfera','Océano','Corteza directamente','El manto está entre la corteza y el núcleo.'],
 ['¿Qué partículas tienen carga negativa?','Electrones','Protones','Neutrones','Fotones','Los electrones poseen carga eléctrica negativa.'],
 ['¿Cuál es el mayor planeta del Sistema Solar?','Júpiter','Saturno','Marte','Neptuno','Júpiter es el planeta de mayor masa y diámetro.'],
 ['¿Cuál es el nombre del proceso por el que los seres vivos heredan características de sus padres?','Herencia genética','Evaporación','Rotación','Fermentación','La información genética se transmite de una generación a otra.']
];
const PHRASES=['El sol sale temprano','La flor tiene pétalos','El gato juega mucho','Los peces nadan juntos','La lluvia moja plantas','Ana lee un cuento','La luna brilla lejos','La rana salta y salta','La biblioteca tiene libros nuevos','El pingüino nada muy bien','Las semillas crecen con agua','El tren lleva muchos pasajeros','La abeja visita flores amarillas','El invierno trae días frescos','Los planetas giran alrededor del Sol','El corazón bombea nuestra sangre','Una brújula señala el norte magnético','Las raíces absorben agua del suelo','El océano cubre gran parte del planeta','Los músculos ayudan a mover el cuerpo','Los árboles ofrecen refugio a los animales','Las estrellas producen luz mediante fusión nuclear','Las plantas usan energía de la luz','El río transporta agua hacia el mar'];
function build(kind,i){
 const tier=Math.floor(i/8),j=i%8,r=rng(93013+(Object.keys(KINDS).indexOf(kind)+1)*77239+i*7469),id=kind+'-'+(i+1);
 let c={id,kind,tier:tier+1,question:'',explanation:'',options:null,answer:null,sequence:null,tiles:null,studyMs:0,waitMs:0,hint:''};
 const options=(answer,vals)=>{c.answer=String(answer);c.options=[...new Set([String(answer),...vals.map(String)])].slice(0,4);if(c.options.length!==4)throw Error(id+' options');};
 const numeric=(ans)=>options(ans,[ans+1,Math.max(0,ans-1),ans+2,ans+3,ans+4]);
 if(kind==='trivia'){const [q,a,...rest]=TRIVIA[i]; c.question=q;options(a,rest.slice(0,3));c.explanation=rest[3];c.hint='Descarta las opciones que no pertenecen al tema.'}
 if(kind==='numbers'){let a=2+j+tier*4,b=1+(j*3)%7+tier*2,ans,op;if(tier===0){ans=a+b;op='+'}else if(tier===1){a+=b;ans=a-b;op='−'}else{a=2+j;b=3+(j*3)%7;ans=a*b;op='×'}c.question=a+' '+op+' '+b+' = ?';numeric(ans);c.explanation=a+' '+op+' '+b+' = '+ans+'.';c.hint=op==='+'?'Cuenta hacia delante.':op==='−'?'Quita unidades del primer número.':'Suma '+a+' un total de '+b+' veces.';}
 if(kind==='memory'){const n=3+tier,seq=shuffle(SYMBOLS,r).slice(0,n);c.sequence=seq;c.tiles=[...seq];c.question='Repite las figuras en el mismo orden';c.studyMs=3000+tier*700;c.explanation='El orden era '+seq.join(' → ')+'.';c.hint='Recuerda qué figura viste primero.';}
 if(kind==='words'){c.sequence=PHRASES[i].split(' ');c.tiles=[...c.sequence];c.question='Ordena la frase';c.explanation=PHRASES[i]+'.';c.hint='Empieza por «'+c.sequence[0]+'».';}
 if(kind==='sequence'){const a=(j+2*tier)%8,b=(a+1+j%3)%8,d=(b+2)%8;const base=tier===0?[SYMBOLS[a],SYMBOLS[b]]:tier===1?[SYMBOLS[a],SYMBOLS[a],SYMBOLS[b]]:[SYMBOLS[a],SYMBOLS[b],SYMBOLS[d]];const n=5+tier;c.sequence=Array.from({length:n},(_,k)=>base[k%base.length]);let ans=base[n%base.length];options(ans,shuffle(SYMBOLS.filter(s=>s!==ans),r));c.question='¿Qué figura sigue?';c.hint='Busca el grupo de '+base.length+' figuras que se repite.';c.explanation='Se repite '+base.join(' · ')+'. Sigue '+ans+'.';}
 if(kind==='reaction'){const target=SYMBOLS[(j+tier*3)%8];c.answer=target;c.options=[target,...shuffle(SYMBOLS.filter(x=>x!==target),r).slice(0,3)];c.waitMs=1500+randInt(r,0,1500)+tier*230;c.question='Espera y toca '+target;c.explanation='Espera la señal ¡AHORA! antes de tocar '+target+'.';c.hint='No toques antes de que cambie la señal.'}
 if(kind==='stroop'){const ink=(j+tier*2)%6,word=(ink+1+j%5)%6,rule=(i%2===0?'ink':'word');c.ink=ink;c.word=word;c.rule=rule;const ans=COLORS[rule==='ink'?ink:word][0];options(ans,shuffle(COLORS.map(x=>x[0]).filter(x=>x!==ans),r));c.question=rule==='ink'?'¿De qué color es la tinta?':'¿Qué palabra dice?';c.explanation=rule==='ink'?'La tinta es '+ans+'.':'La palabra dice '+ans+'.';c.hint=rule==='ink'?'Mira el color, no leas la palabra.':'Lee las letras, ignora el color.';}
 if(kind==='balance'){let a=2+j+tier*4,b=3+tier*3+j%3,known=1+j%4,ans=a+b-known;c.left=[a,b];c.right=[known];c.question='¿Cuánto falta en el otro platillo?';numeric(ans);c.explanation=a+' + '+b+' = '+known+' + '+ans+'.';c.hint='Suma las pesas de la izquierda y resta '+known+'.'}
 return c;
}
export const BANK=Object.keys(KINDS).flatMap(k=>Array.from({length:24},(_,i)=>build(k,i)));
export function deckFor(v,seed){const cfg=config(v),r=rng(seed),kinds=PACKS[cfg.pack][1],max=Object.keys(LEVELS).indexOf(cfg.level)+1,groups={};for(let k of kinds)groups[k]=shuffle(BANK.filter(c=>c.kind===k&&c.tier<=max),r);const deck=[];let last=null;while(deck.length<LEVELS[cfg.level][1]){let order=shuffle(kinds,r);if(order[0]===last)[order[0],order[1]]=[order[1],order[0]];for(const k of order){if(deck.length>=LEVELS[cfg.level][1])break;const c=groups[k].shift();deck.push({...c,choices:c.options?shuffle(c.options,r):null,tokens:c.tiles?shuffle(c.tiles.map((label,index)=>({id:index,label})),r):null});last=k;}}return deck}
export function create(v,seed=1){const cfg=config(v);return {cfg,seed:seed>>>0,deck:deckFor(cfg,seed),index:0,stage:'countdown',remaining:3000,limit:0,elapsed:0,score:0,correct:0,mastered:0,streak:0,bestStreak:0,selection:[],records:[],feedback:null,hintUsed:false,hints:0,answered:false,attempts:0,reactionTimes:[],result:null}}
export const current=g=>g.deck[g.index];
export function startAnswer(g){if(!['countdown','study','wait','feedback'].includes(g.stage))return false;const c=current(g),base=LEVELS[g.cfg.level][2];g.stage='play';g.limit=c.kind==='reaction'?Math.max(2500,base/6):c.kind==='words'||c.kind==='memory'?base+7000:base;g.remaining=g.cfg.school?null:g.limit;return true}
function begin(g){const c=current(g);if(c.studyMs){g.stage='study';g.remaining=g.cfg.school?null:c.studyMs}else if(c.waitMs){g.stage='wait';g.remaining=c.waitMs}else startAnswer(g)}
export function select(g,id){const c=current(g);if(g.stage!=='play'||!c.tokens||!Number.isInteger(id)||!c.tokens.some(t=>t.id===id)||g.selection.includes(id))return false;g.selection.push(id);return true}
export function remove(g,id){if(g.stage!=='play'||!g.selection.includes(id))return false;g.selection=g.selection.filter(x=>x!==id);return true}
export function undo(g){return g.selection.length?remove(g,g.selection.at(-1)):false}
export function clear(g){if(g.stage!=='play'||!g.selection.length)return false;g.selection=[];return true}
export function hint(g){if(g.stage!=='play'||g.hintUsed||current(g).kind==='reaction')return false;g.hintUsed=true;g.hints++;return true}
function resolve(g,pick,timeout=false,early=false){const c=current(g),first=!g.answered;let solution=c.sequence&&c.tokens?c.sequence.join(' '):c.answer,ok=!timeout&&!early&&pick===solution;g.attempts++;g.answered=true;let points=0,time=g.remaining===null?0:Math.max(0,g.limit-g.remaining);
 if(ok){g.mastered++;if(first){g.correct++;g.streak++;g.bestStreak=Math.max(g.streak,g.bestStreak);points=100+Math.min(g.streak,5)*10-(g.hintUsed?30:0);if(c.kind==='reaction'&&!g.cfg.school){g.reactionTimes.push(Math.round(time));points+=Math.max(0,Math.min(50,Math.round(50*(1-time/g.limit))))}}else points=35;g.score+=points}else g.streak=0;
 if(first)g.records.push({id:c.id,kind:c.kind,ok,timeout,early,pick,solution,aided:g.hintUsed,time:Math.round(time)});
 g.feedback={ok,first,timeout,early,pick,solution,points,time:Math.round(time)};g.stage='feedback';g.remaining=null;return true;
}
export function choose(g,pick){const c=current(g);if(!c?.choices?.includes(pick))return false;if(g.stage==='wait'&&c.kind==='reaction')return resolve(g,pick,false,true);return g.stage==='play'?resolve(g,pick):false}
export function submit(g){const c=current(g);if(g.stage!=='play'||!c.tokens||g.selection.length!==c.sequence.length)return false;return resolve(g,g.selection.map(id=>c.tokens.find(t=>t.id===id).label).join(' '))}
export function studyDone(g){return g.stage==='study'&&g.cfg.school?startAnswer(g):false}
export function next(g){if(g.stage!=='feedback')return false;if(g.cfg.school&&!g.feedback.ok){g.selection=[];g.feedback=null;begin(g);return true}g.index++;if(g.index>=g.deck.length){g.stage='done';const by={};for(const k of Object.keys(KINDS)){const a=g.records.filter(r=>r.kind===k);by[k]={total:a.length,hits:a.filter(r=>r.ok).length}}let accuracy=Math.round(g.correct/g.deck.length*100);g.result={score:g.score,total:g.deck.length,correct:g.correct,mastered:g.mastered,accuracy,stars:accuracy>=90?3:accuracy>=65?2:accuracy>=40?1:0,bestStreak:g.bestStreak,hints:g.hints,attempts:g.attempts,reaction:g.reactionTimes.length?Math.min(...g.reactionTimes):null,by,elapsed:Math.round(g.elapsed/100)/10};return true}g.selection=[];g.feedback=null;g.answered=g.hintUsed=false;g.stage='countdown';g.remaining=600;return true}
export function tick(g,dt){const n=Number.isFinite(dt)?Math.max(0,dt):0;if(!['countdown','study','wait','play'].includes(g.stage))return false;if(g.stage==='play')g.elapsed+=g.remaining===null?n:Math.min(n,g.remaining);if(g.remaining===null)return false;g.remaining=Math.max(0,g.remaining-n);if(g.remaining)return false;if(g.stage==='countdown')begin(g);else if(g.stage==='study'||g.stage==='wait')startAnswer(g);else resolve(g,null,true);return true}
export const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function validDay(k){if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return false;const [y,m,d]=k.split('-').map(Number);if(y<2000||y>2199)return false;const x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d}
export function daily(k=day()){if(!validDay(k))return null;const g=create({pack:'festival',level:'hard',world:'studio'},k.split('-').reduce((a,b)=>a*100+Number(b),0));g.dailyKey=k;return g}
export const recordKey=v=>{const c=config(v);return c.pack+':'+c.level+':'+(c.school?'school':'arcade')};
export function records(raw,isDaily=false){const out={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw).filter(k=>isDaily?validDay(k):/^(festival|brain|reflex):(easy|normal|hard):(school|arcade)$/.test(k)).sort()){const v=raw[k];if(v&&Number.isSafeInteger(v.score)&&v.score>=0&&v.score<=3200&&Number.isSafeInteger(v.correct)&&v.correct>=0&&v.correct<=16)out[k]={score:v.score,correct:v.correct,elapsed:Math.max(0,Math.min(99999,Number(v.elapsed)||0))}}return isDaily?Object.fromEntries(Object.entries(out).slice(-31)):out}
export function save(raw,g,isDaily=false){const out=records(raw,isDaily),r=g.result,k=isDaily?g.dailyKey:recordKey(g.cfg);if(!r||!k)return out;const v={score:r.score,correct:r.correct,elapsed:r.elapsed},old=out[k];if(!old||v.score>old.score||v.score===old.score&&(v.correct>old.correct||v.correct===old.correct&&v.elapsed<old.elapsed))out[k]=v;return records(out,isDaily)}
export const BADGES={star:['Estrella de feria','90% de precisión','trivia'],combo:['Racha brillante','Seis aciertos seguidos','numbers'],fast:['Rayo de oro','Reacción de 500 ms o menos','reaction'],memory:['Memoria genial','Todas las rondas de memoria correctas','memory'],words:['Poeta del desfile','Todas las frases correctas','words'],school:['Aprendiz perseverante','Completa todas las rondas en modo escuela','sequence'],festival:['Campeón de la fiesta','Conquista las ocho disciplinas en Campeón','balance'],daily:['Gira diaria','Completa un reto diario','stroop']};
export function badgeStore(raw){return Array.isArray(raw)?Object.keys(BADGES).filter(k=>raw.includes(k)):[]}
export function earnedBadges(g){const r=g?.result;if(!r)return [];const b=r.by,all=k=>b[k].total>0&&b[k].hits===b[k].total;const checks={star:r.accuracy>=90,combo:r.bestStreak>=6,fast:r.reaction!==null&&r.reaction<=500,memory:all('memory'),words:all('words'),school:g.cfg.school&&r.mastered===r.total,festival:g.cfg.pack==='festival'&&g.cfg.level==='hard'&&Object.keys(KINDS).every(k=>b[k].hits>0),daily:!!g.dailyKey&&r.mastered===r.total};return Object.keys(BADGES).filter(k=>checks[k])}
export const shareDay=search=>{const x=new URLSearchParams(search).get('fiesta');return validDay(x)?x:null};
export const shareURL=(origin,path,k)=>origin+path+(validDay(k)?'?fiesta='+k:'')+'#pulso/party-quick';
