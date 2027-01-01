// Frío Turbo · educational, fictional HVAC-inspired arcade. No electrical,
// refrigerant, pressure, wiring, or physical repair procedures are represented.
export const FRIO2_MODES={express:{name:'Exprés',seconds:55},install:{name:'Instalación',seconds:86},service:{name:'Mantención',seconds:108},mix:{name:'Completo',seconds:150},learn:{name:'Escuela',seconds:180}};
export const FRIO2_LEVELS={easy:{name:'Aprendiz',time:1.22,dust:6,dustSpeed:.055,routing:3,precision:2,band:.28},normal:{name:'Técnico',time:1,dust:8,dustSpeed:.083,routing:3,precision:3,band:.23},hard:{name:'Maestro',time:.84,dust:10,dustSpeed:.11,routing:4,precision:4,band:.19}};
export const FRIO2_ROOMS={
 living:{name:'Casa al sol',client:'Familia',icon:'🏠',colors:['#ffca70','#f48ba2','#ffd9b9'],speech:'¡Hace mucho calor aquí! ¿Nos ayudas?',temperature:32,background:'living'},
 cafe:{name:'Café Dulce',client:'Barista',icon:'☕',colors:['#ffb86d','#ff79a1','#f9e5ac'],speech:'Tengo clientes y quiero aire agradable.',temperature:30,background:'cafe'},
 workshop:{name:'Taller creativo',client:'Equipo',icon:'🛠️',colors:['#80cdf8','#bfe769','#8d89e8'],speech:'El aire no está circulando bien.',temperature:34,background:'workshop'},
 classroom:{name:'Sala de clases',client:'Escuela',icon:'📚',colors:['#9fe5cb','#ffe173','#82d0fa'],speech:'¡Que el ambiente esté cómodo para estudiar!',temperature:31,background:'classroom'},
 game:{name:'Sala gamer',client:'Jugadores',icon:'🎮',colors:['#b58bff','#61e6e4','#fa8cb5'],speech:'¡El calor nos quita la concentración!',temperature:33,background:'game'}
};
const diagnostic=(id,clue,icon,options,answer,why)=>({id,clue,icon,options,answer,why});
export const FRIO2_DIAGNOSES=[
 diagnostic('dust','Veo polvo en la rejilla y el flujo de aire parece débil.','🌫️',['Filtro con polvo','Control sin pilas','Objetos en la habitación'],0,'El polvo acumulado puede dificultar el paso del aire. Un filtro limpio favorece la circulación.'),
 diagnostic('window','El equipo está encendido, pero entra aire caliente desde afuera.','☀️',['Filtro de otro color','Ventana abierta','Luz apagada'],1,'Las ventanas abiertas dejan entrar calor. Mantener el espacio cerrado ayuda a conservar el confort.'),
 diagnostic('blocked','Hay una caja delante de la salida de aire.','📦',['El color de la pared','Una salida de aire bloqueada','La hora del día'],1,'Un objeto delante de una rejilla impide que circule el aire libremente.'),
 diagnostic('eco','La habitación ya está cómoda. Queremos evitar enfriar de más.','🌡️',['Bajar sin límite','Mantener un objetivo moderado','Tapar la rejilla'],1,'Una temperatura moderada evita un esfuerzo innecesario del equipo.'),
 diagnostic('filter','¿Cuál parte virtual atrapa polvo antes de que el aire vuelva a circular?','🧽',['El control','El ventilador exterior','El filtro'],2,'Los filtros retienen partículas y ayudan a mantener el aire y el equipo en mejores condiciones.'),
 diagnostic('air','¿Por donde debería circular el aire de una sala?','💨',['A través de espacios despejados','Directamente contra una caja','Solo por un rincón cerrado'],0,'Un camino despejado reparte mejor el aire por la habitación.'),
 diagnostic('care','¿Qué hacemos si el equipo real tiene una falla que no conocemos?','🛡️',['Abrirlo estando conectado','Solicitar revisión profesional','Tocar cables y tuberías'],1,'Una falla real requiere revisión de una persona capacitada y seguir el manual del fabricante.'),
 diagnostic('comfort','Un ocupante quiere estar cómodo sin que el aire le llegue directamente a la cara.','🙂',['Encerrar la salida del aire','Orientar el confort al espacio','Subir siempre la potencia'],1,'El confort depende del flujo, la temperatura y las necesidades de las personas; no se trata solo de potencia.'),
 diagnostic('noise','El aparato real tiene un ruido extraño persistente.','🔊',['Ignorarlo aunque empeore','Forzarlo a máxima velocidad','Consultar a un técnico capacitado'],2,'Un ruido nuevo o persistente merece revisión profesional. Este juego no enseña a abrir equipos reales.'),
 diagnostic("sun","Entra sol directo por un ventanal. ¿Qué ayuda a mantener el confort?","☀️",["Cerrar cortinas o persianas", "Abrir todas las ventanas al sol", "Tapar la salida del aire"],0,"Reducir la radiación solar que entra facilita mantener una temperatura agradable."),
 diagnostic("schedule","El equipo necesita cuidado. ¿Dónde revisamos el procedimiento correcto?","📘",["En el manual del fabricante", "En un rumor sin fuente", "En cualquier aparato parecido"],0,"Cada equipo tiene recomendaciones de cuidado diferentes. El manual y el servicio técnico son fuentes apropiadas."),
 diagnostic("blocked","Una cortina cubre la rejilla de aire. ¿Qué mejora la circulación?","🪟",["Dejar libre la salida", "Cubrirla con otra tela", "Cambiar el color de la pantalla"],0,"Una rejilla despejada permite mover aire mejor."),
 diagnostic("thermo","El cliente pidió 24 °C. ¿Qué objetivo seleccionamos en el control virtual?","🎛️",["16 °C por si acaso", "24 °C", "32 °C"],1,"Seleccionar la temperatura solicitada en vez de un extremo ayuda a mantener el confort."),
 diagnostic("filter","¿Qué sirve para saber cuándo el filtro real requiere atención?","🧹",["Las indicaciones del fabricante y su estado", "El color de la pared", "El tamaño del televisor"],0,"Los intervalos de cuidado dependen del equipo y del uso. Consulta el manual."),
 diagnostic("comfort","Dos personas sienten el aire de manera distinta. ¿Qué ayuda a que ambas estén cómodas?","🙂",["Ajustar según sus necesidades", "Poner siempre el mínimo", "Ignorar la diferencia"],0,"El confort es personal: influyen el aire, la temperatura, la ropa y la actividad."),
 diagnostic("air","¿Qué es el flujo de aire?","💨",["La pintura del aparato", "El movimiento del aire", "El número de botones"],1,"El flujo describe el movimiento del aire por un espacio."),
 diagnostic("eco","El ambiente ya está en la temperatura pedida. ¿Qué decisión es razonable?","🌱",["Aumentar la potencia sin razón", "Mantener una regulación moderada", "Abrir las ventanas al calor"],1,"Regular la temperatura ayuda a evitar esfuerzo innecesario."),
 diagnostic("care","El aparato real muestra una advertencia que no conoces. ¿Qué haces?","⚠️",["Ignorar todo aviso", "Buscar el significado en el manual o con un técnico", "Manipular componentes al azar"],1,"Las advertencias dependen del modelo. No hay que intervenir componentes desconocidos."),
 diagnostic("window","La sala se enfría y por la ventana entra aire muy caliente. ¿Qué conserva mejor el confort?","🪟",["Cerrar la ventana mientras se enfría", "Cambiar el color del filtro", "Aumentar la luz"],0,"Evitar la entrada de calor ayuda a conservar la temperatura interior."),
 diagnostic("thermo","En el termómetro virtual, ¿qué indica 29 °C frente a 24 °C?","🌡️",["Menor temperatura", "La misma temperatura", "Mayor temperatura"],2,"29 grados Celsius son cinco grados más que 24."),
 diagnostic("blocked","Una caja ocupa el camino por el que sale el aire. ¿Qué concepto estamos practicando?","📦",["Circulación despejada", "Color de muebles", "Velocidad de Internet"],0,"El aire necesita un camino libre para distribuirse.")
];
export const FRIO2_TOOLS=[
 {id:'brush',name:'Cepillo virtual',icon:'🪥',color:'#ffa84e'},
 {id:'cloth',name:'Paño suave',icon:'🧽',color:'#ff91b8'},
 {id:'remote',name:'Control',icon:'🎛️',color:'#69dcda'},
 {id:'basket',name:'Recipiente',icon:'🪣',color:'#99a5ff'},
 {id:'level',name:'Nivel',icon:'📐',color:'#fbd860'},
 {id:'shield',name:'Protección',icon:'🛡️',color:'#afe58a'}
];
export const FRIO2_TOOL_CARDS=[
 {q:'¿Qué herramienta de juego sirve para quitar polvo del filtro virtual?',a:'brush',why:'El cepillo representa una limpieza suave y cuidadosa.'},
 {q:'¿Qué herramienta de juego sirve para quitar marcas de la superficie exterior?',a:'cloth',why:'El paño representa la limpieza de superficies.'},
 {q:'¿Qué usamos en el juego para seleccionar la temperatura de confort?',a:'remote',why:'El control permite elegir ajustes del equipo.'},
 {q:'¿Qué objeto virtual recoge las gotas del minijuego?',a:'basket',why:'Un recipiente sirve para contener el agua.'},
 {q:'¿Qué instrumento permite comprobar si algo está recto?',a:'level',why:'El nivel indica si una superficie está horizontal.'},
 {q:'¿Qué símbolo representa preparar una zona de trabajo segura?',a:'shield',why:'La protección y la revisión profesional son importantes en el trabajo real.'}
];
export const FRIO2_STAGES={
 diagnose:{title:'Detective del aire',icon:'🔍',color:'#8e70ef',why:'Aprende a identificar señales sin intervenir un equipo real.'},
 tools:{title:'Maletín veloz',icon:'🧰',color:'#ff8b57',why:'Cada herramienta tiene una función distinta.'},
 dust:{title:'¡Caza de polvo!',icon:'🧽',color:'#f06d9e',why:'Un flujo despejado mejora el confort; el polvo puede obstruirlo.'},
 airflow:{title:'Laberinto de aire',icon:'💨',color:'#35c8c4',why:'El aire necesita un camino libre para circular.'},
 drip:{title:'Atrapa las gotas',icon:'💧',color:'#6294ef',why:'Al enfriar puede formarse condensación. Recoge las gotas virtuales mientras caen.'},
 place:{title:'Instalación de precisión',icon:'🧱',color:'#ff937e',why:'Practica ubicar una unidad ficticia sobre una zona marcada.'},
 precision:{title:'Precisión de maestro',icon:'🎯',color:'#f8bd46',why:'Una buena preparación y precisión son importantes en un trabajo.'},
 comfort:{title:'Reto de confort',icon:'🌡️',color:'#65b9f3',why:'Evitar el calor que entra y enfriar de forma moderada ayuda al confort.'}
};
export function frio2Random(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const int=(r,n)=>Math.floor(r()*n),shuffle=(r,a)=>{const x=[...a];for(let i=x.length-1;i>0;i--){const j=int(r,i+1);[x[i],x[j]]=[x[j],x[i]]}return x};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
export function frio2Config(raw={}){raw=raw&&typeof raw==='object'?raw:{};return {mode:Object.hasOwn(FRIO2_MODES,raw.mode)?raw.mode:'express',level:Object.hasOwn(FRIO2_LEVELS,raw.level)?raw.level:'normal',room:Object.hasOwn(FRIO2_ROOMS,raw.room)?raw.room:'random'}}
// Abstract airflow connectors, not electrical connections.
export const FLOW={N:1,E:2,S:4,W:8};
const rotate=m=>((m<<1)|(m>>>3))&15,dirs=[[-1,0,FLOW.N,FLOW.S],[0,1,FLOW.E,FLOW.W],[1,0,FLOW.S,FLOW.N],[0,-1,FLOW.W,FLOW.E]];
export function flowRoute(seed,n=3){
 n=n===4?4:3;const rng=frio2Random(seed),path=[0];let row=0,col=0;while(row!==n-1||col!==n-1){if(row===n-1)col++;else if(col===n-1)row++;else if(rng()<.5)row++;else col++;path.push(row*n+col)}
 const goal=new Array(n*n).fill(0);for(let i=0;i<path.length;i++){const here=path[i];if(i===0)goal[here]|=FLOW.W;else{const prev=path[i-1];goal[here]|=prev===here-1?FLOW.W:FLOW.N}if(i===path.length-1)goal[here]|=FLOW.E;else{const next=path[i+1];goal[here]|=next===here+1?FLOW.E:FLOW.S}}
 const allowed=[FLOW.N|FLOW.E,FLOW.N|FLOW.S,FLOW.E|FLOW.W,FLOW.S|FLOW.W,FLOW.N|FLOW.W,FLOW.E|FLOW.S];
 for(let i=0;i<goal.length;i++)if(!goal[i])goal[i]=allowed[int(rng,allowed.length)];
 let cells=goal.map(m=>{let val=m;for(let j=0,n=int(rng,4);j<n;j++)val=rotate(val);return val});for(let i=0;i<4&&flowSolved(cells,n);i++)cells[0]=rotate(cells[0]);
 return {n,cells,goal,path,rotations:0};
}
export function flowSolved(cells,n){if(!Array.isArray(cells)||!integer(n,3,4)||cells.length!==n*n||cells.some(x=>!integer(x,1,15))||!(cells[0]&FLOW.W)||!(cells.at(-1)&FLOW.E))return false;const queue=[0],seen=new Set(queue);while(queue.length){const here=queue.shift();if(here===cells.length-1)return true;for(const [dr,dc,bit,back]of dirs){const row=Math.floor(here/n)+dr,col=here%n+dc;if(row<0||row>=n||col<0||col>=n)continue;const p=row*n+col;if((cells[here]&bit)&&(cells[p]&back)&&!seen.has(p)){seen.add(p);queue.push(p)}}}return false}
export const flowRotate=rotate;
export function flowReachable(cells,n){const start=0,seen=new Set();if(!(cells[0]&FLOW.W))return [];seen.add(start);const queue=[start];while(queue.length){const here=queue.shift();for(const [dr,dc,bit,back]of dirs){const row=Math.floor(here/n)+dr,col=here%n+dc;if(row<0||row>=n||col<0||col>=n)continue;const p=row*n+col;if(cells[here]&bit&&(cells[p]&back)&&!seen.has(p)){seen.add(p);queue.push(p)}}}return [...seen]}
function stageData(id,r,l,room){
 if(id==='diagnose'){const q=FRIO2_DIAGNOSES[int(r,FRIO2_DIAGNOSES.length)],order=shuffle(r,[0,1,2]);return {caseId:q.id,clue:q.clue,icon:q.icon,options:order.map(i=>q.options[i]),answer:order.indexOf(q.answer),why:q.why,tried:[]}}
 if(id==='tools')return {cards:shuffle(r,FRIO2_TOOL_CARDS).slice(0,3),index:0,tried:[]};
 if(id==='dust'){const slots=shuffle(r,Array.from({length:12},(_,i)=>({x:.14+(i%4)*.24,y:.18+Math.floor(i/4)*.32})));const targets=Array.from({length:l.dust+2},(_,i)=>({id:i,safe:i<l.dust,hp:i<l.dust?1+int(r,l.dust>=8?2:1):1,x:slots[i].x,y:slots[i].y,vx:(r()>.5?1:-1)*l.dustSpeed*(.6+r()*.6),vy:(r()>.5?1:-1)*l.dustSpeed*(.45+r()*.55)}));return {targets,removed:0,total:l.dust}}
 if(id==='drip')return {goal:l.dust,caught:0,missed:0,lane:2,drops:[{id:0,lane:int(r,5),y:.04}],spawnIn:1000,nextId:1,seed:Math.floor(r()*4294967296),speed:l.routing===4?.58:l.dust===6?.39:.48,interval:l.routing===4?780:l.dust===6?1050:920,serial:0,lastEvent:null};
 if(id==='place')return {x:.5,y:.72,targetX:.3+r()*.4,targetY:.23+r()*.08,tolerance:l.routing===4?.075:.10};
 if(id==='airflow')return flowRoute(Math.floor(r()*4294967296),l.routing);
 if(id==='precision')return {count:l.precision,done:0,offset:r(),band:l.band,speed:.32+r()*.13};
 if(id==='comfort'){const target=23+int(r,3);return {target,start:FRIO2_ROOMS[room].temperature,current:FRIO2_ROOMS[room].temperature,setpoint:28,windowOpen:true,fan:0,energy:100,stable:0}}
 throw Error('Unknown stage');
}
export function createFrio2(raw={},seed=1){const cfg=frio2Config(raw),r=frio2Random(seed),l=FRIO2_LEVELS[cfg.level],room=cfg.room==='random'?Object.keys(FRIO2_ROOMS)[int(r,Object.keys(FRIO2_ROOMS).length)]:cfg.room;
 let stages=cfg.mode==='express'?['diagnose',...shuffle(r,['dust','airflow','precision','tools','place','drip']).slice(0,2),'comfort']:cfg.mode==='install'?['diagnose','tools','place','precision','airflow','comfort']:cfg.mode==='service'?['diagnose','tools','dust','drip','airflow','comfort']:['diagnose','tools','place','precision','dust','drip','airflow','comfort'];
 const limit=Math.round(FRIO2_MODES[cfg.mode].seconds*l.time)*1000;
 return {rules:2,seed:seed>>>0,cfg,room,stages:stages.map(id=>({id,data:stageData(id,r,l,room),done:false,points:0,mistakes:0})),index:0,status:'play',time:limit,limit,elapsed:0,stageElapsed:0,score:0,combo:0,bestCombo:0,mistakes:0,result:null,feedback:null};
}
export const currentFrio2=g=>g?.stages[g.index]||null;
export function frio2Pointer(s,t){return (s.offset+t/1000*s.speed)%1}
function award(g,s,base){const bonus=Math.min(48,g.combo*4),p=base+bonus;g.combo++;g.bestCombo=Math.max(g.bestCombo,g.combo);g.score+=p;s.points+=p;return p}
function finish(g,reason){if(g.status==='done')return;g.status='done';const complete=g.stages.every(x=>x.done),bonus=complete&&g.cfg.mode!=='learn'?Math.floor(g.time/1000)*8:0;g.score+=bonus;g.result={complete,reason,score:g.score,bonus,stages:g.stages.filter(x=>x.done).length,total:g.stages.length,stars:complete?(g.mistakes<=2?3:g.mistakes<=6?2:1):0,mistakes:g.mistakes,combo:g.bestCombo,seconds:Math.ceil(g.elapsed/1000)}}
function complete(g,s,base,why){let p=award(g,s,base);s.done=true;g.feedback={ok:true,why,points:p};if(g.index===g.stages.length-1)finish(g,'completed');else g.status='feedback';return {changed:true,ok:true,complete:true,points:p,why}}
function miss(g,s,why){s.mistakes++;g.mistakes++;g.combo=0;g.feedback={ok:false,why};if(g.cfg.mode!=='learn'){const penalty=Math.min(g.time,1200);g.time-=penalty;g.elapsed+=penalty;if(!g.time)finish(g,'timeout')}return {changed:true,ok:false,why}}
function tickMovement(d,dt){for(const x of d.targets){if(!x.hp)continue;x.x+=x.vx*dt;x.y+=x.vy*dt;for(const [p,v]of [['x','vx'],['y','vy']])if(x[p]<.1||x[p]>.9){x[p]=clamp(x[p],.1,.9);x[v]*=-1}}for(let i=0;i<d.targets.length;i++)for(let j=i+1;j<d.targets.length;j++){const a=d.targets[i],b=d.targets[j];if(!a.hp||!b.hp)continue;const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx/.20,dy/.25);if(dist<1){const nx=dist>.001?dx/dist:.20,ny=dist>.001?dy/dist:0,shift=(1-dist)*.5;a.x=clamp(a.x-nx*shift,.1,.9);b.x=clamp(b.x+nx*shift,.1,.9);a.y=clamp(a.y-ny*shift,.1,.9);b.y=clamp(b.y+ny*shift,.1,.9)}}}
function tickDrip(g,s,t){const d=s.data;let left=t;while(left>0&&g.status==='play'){const step=Math.min(80,left);left-=step;d.spawnIn-=step;while(d.spawnIn<=0){const r=frio2Random((d.seed+Math.imul(d.nextId,0x9e3779b9))>>>0);d.drops.push({id:d.nextId++,lane:int(r,5),y:.04});d.spawnIn+=d.interval}
 for(const drop of d.drops){drop.y+=d.speed*step/1000;if(drop.y<.83)continue;drop.done=true;d.serial++;if(drop.lane===d.lane){d.caught++;let p=award(g,s,45);d.lastEvent={ok:true,why:'¡Gota atrapada! +'+p};if(d.caught>=d.goal){complete(g,s,250,'¡Recogiste la condensación virtual! En equipos reales, el sistema de drenaje merece cuidado profesional.');return true}}
 else{d.missed++;g.mistakes++;s.mistakes++;g.combo=0;d.lastEvent={ok:false,why:'¡Se escapó! Mueve el recipiente a la siguiente columna.'};if(g.cfg.mode!=='learn'){const penalty=Math.min(g.time,500);g.time-=penalty;g.elapsed+=penalty;if(!g.time){finish(g,'timeout');return true}}}}
 d.drops=d.drops.filter(x=>!x.done);
 }return false}
export function frio2Tick(g,dt){if(g.status!=='play'||!Number.isFinite(dt)||dt<=0)return false;const t=Math.min(dt,1500);if(g.cfg.mode!=='learn'){g.time=Math.max(0,g.time-t);g.elapsed+=t;if(!g.time){finish(g,'timeout');return true}}else g.elapsed+=t;g.stageElapsed+=t;const s=currentFrio2(g),d=s.data;
 if(s.id==='dust')tickMovement(d,t/1000);
 if(s.id==='drip'&&tickDrip(g,s,t))return true;
 if(s.id==='comfort'){
  const cooling=d.current>d.setpoint&&d.fan>0&&d.energy>0;
  const rate=cooling?[0,.85,1.55,2.4][d.fan]:0,loss=d.windowOpen?.55:.04;
  const next=d.current+(loss-rate)*t/1000;
  d.current=clamp(cooling&&next<d.setpoint?d.setpoint:next,18,d.start+1);
  d.energy=clamp(d.energy-((cooling?[0,1,2.7,6][d.fan]:d.fan?.15:0)+(d.windowOpen&&cooling?.35:0))*t/1000,0,100);
  if(!d.windowOpen&&d.setpoint===d.target&&Math.abs(d.current-d.target)<=.65&&d.fan>=1&&d.energy>0)d.stable+=t;else d.stable=0;
  if(d.stable>=750){complete(g,s,200+Math.round(d.energy*5),'¡Confort conseguido! Elegir una meta adecuada y cuidar la energía ayuda a evitar enfriar de más.');return true}
 }
 return false;
}
export function frio2Next(g){if(g.status!=='feedback')return false;g.index++;g.status='play';g.stageElapsed=0;g.feedback=null;return true}
export function frio2Act(g,type,value){
 if(g.status!=='play')return {changed:false};const s=currentFrio2(g),d=s.data;
 if(s.id==='diagnose'&&type==='answer'&&integer(value,0,2)){if(d.tried.includes(value))return {changed:false};if(value===d.answer)return complete(g,s,230,d.why);d.tried.push(value);return miss(g,s,'No corresponde a esta señal. Mira la pista y prueba otra opción.')}
 if(s.id==='tools'&&type==='tool'&&typeof value==='string'&&FRIO2_TOOLS.some(t=>t.id===value)){const q=d.cards[d.index];if(d.tried.includes(value))return {changed:false};if(value!==q.a){d.tried.push(value);return miss(g,s,'Elige una herramienta que corresponda al reto.')}d.tried=[];d.index++;if(d.index>=d.cards.length)return complete(g,s,220,q.why);return {changed:true,ok:true,points:award(g,s,70),why:q.why}}
 if(s.id==='dust'&&type==='dust'&&integer(value,0,d.targets.length-1)){const x=d.targets[value];if(!x||!x.hp)return {changed:false};if(!x.safe)return miss(g,s,'¡Solo polvo! Evita las piezas del equipo.');x.hp--;if(!x.hp)d.removed++;if(d.removed===d.total)return complete(g,s,250,'¡Todo libre de polvo! Un filtro limpio favorece el flujo.');return {changed:true,ok:true,points:award(g,s,x.hp?25:64),why:x.hp?'Otra pasada de cepillo.':'¡Mancha atrapada!'}}
 if(s.id==='airflow'&&type==='rotate'&&integer(value,0,d.cells.length-1)){d.cells[value]=rotate(d.cells[value]);d.rotations++;if(flowSolved(d.cells,d.n))return complete(g,s,300,'¡Camino libre! El aire puede alcanzar el otro extremo.');return {changed:true,quiet:true}}
 if(s.id==='drip'&&type==='lane'&&integer(value,0,4)){d.lane=value;return {changed:true,quiet:true}}
 if(s.id==='place'){
  if(type==='position'&&Array.isArray(value)&&value.length===2&&value.every(Number.isFinite)){d.x=clamp(value[0],.14,.86);d.y=clamp(value[1],.19,.81);return {changed:true,quiet:true}}
  if(type==='mount'){if(Math.hypot(d.x-d.targetX,d.y-d.targetY)>d.tolerance)return miss(g,s,'Mueve la unidad virtual hacia el marco verde.');return complete(g,s,260,'¡Bien ubicado! Terminaste el montaje de juego.')}
 }
 if(s.id==='precision'&&type==='hit'){const x=frio2Pointer(d,g.stageElapsed);if(Math.abs(x-.5)>d.band/2)return miss(g,s,'Intenta justo al pasar por la zona verde.');d.done++;d.offset=(d.offset+.31)%1;if(d.done===d.count)return complete(g,s,240,'Muy buena precisión.');return {changed:true,ok:true,points:award(g,s,95),why:'¡Justo en verde!'}}
 if(s.id==='comfort'){
  if(type==='window'){d.windowOpen=!d.windowOpen;return {changed:true,quiet:true}}
  if(type==='setpoint'&&integer(value,18,30)){d.setpoint=value;return {changed:true,quiet:true}}
  if(type==='fan'&&integer(value,0,3)){d.fan=value;return {changed:true,quiet:true}}
  if(type==='reset'){d.current=d.start;d.energy=100;d.stable=0;d.setpoint=28;d.fan=0;d.windowOpen=true;return {changed:true,quiet:true}}
 }
 return {changed:false};
}
export const frio2RecordKey=c=>frio2Config(c).mode+':'+frio2Config(c).level;
export function frio2Records(raw){let out={};if(!raw||typeof raw!=='object')return out;for(const m of Object.keys(FRIO2_MODES))for(const l of Object.keys(FRIO2_LEVELS)){const key=m+':'+l,r=raw[key];if(r&&integer(r.score,0,100000)&&integer(r.completed,1,100000)&&integer(r.stars,1,3))out[key]={score:r.score,completed:r.completed,stars:r.stars,skills:[...new Set(Array.isArray(r.skills)?r.skills.filter(s=>Object.hasOwn(FRIO2_STAGES,s)):[])]}}return out}
export function frio2Save(raw,g){const out=frio2Records(raw);if(g?.status!=='done'||!g.result?.complete)return out;const k=frio2RecordKey(g.cfg),before=out[k];out[k]={score:Math.max(before?.score||0,g.score),completed:Math.min(100000,(before?.completed||0)+1),stars:Math.max(before?.stars||0,g.result.stars),skills:[...new Set([...(before?.skills||[]),...g.stages.filter(x=>x.done).map(x=>x.id)])]};return out}

export const frio2Scope=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v)?v.toLowerCase():'guest';
