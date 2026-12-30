// Private, solo Dibujo sorpresa v2. The competitive gallery retains its
// old 8-bit stroke format and server validation unchanged.
export const PARTS_LAYER_LIMIT=20400
export const PARTS_STROKE_LIMIT=220
export const PARTS_STEPS=7
export const PARTS_ALBUM_LIMIT=12
export const PARTS_ALBUM_BYTES=1250000
export const PARTS_COLORS=Object.freeze(['#23223d','#eb4056','#ff9435','#ffd539','#2db674','#2298ec','#854cee','#ed65ad','#8f5b3a','#179ba8','#637487','#f9f3dc'])
export const PARTS_COLOR_NAMES=Object.freeze(['Tinta','Frutilla','Mandarina','Sol','Menta','Océano','Violeta','Rosa','Cacao','Turquesa','Piedra','Crema'])
export const PARTS_WIDTHS=Object.freeze([3,5,8,20,30])
export const PARTS_LESSONS=Object.freeze([
 ['Gatito','🐱',['Dos ojos curiosos|Uno a cada lado, un poco más arriba del centro.','Una nariz pequeña|Un triángulo invertido en el centro.','Una boca feliz|Dos curvas justo debajo de la nariz.','La cabeza|Un óvalo grande que rodee todo el centro.','Las orejas|Dos triángulos arriba, uno a cada lado.','Los bigotes|Tres líneas a cada lado de la cara.','Un toque personal|Ponle rayas, un lazo o una corona.']],
 ['Robot','🤖',['Ojos luminosos|Dos cuadrados a media altura.','Boca de metal|Una rejilla ancha debajo del centro.','Cabeza|Un rectángulo grande con esquinas redondas.','Antena|Una línea arriba, rematada con una bolita.','Auriculares|Dos círculos en los extremos.','Botones|Tres botones de colores en la frente.','Cuello|Un pequeño resorte en el borde de abajo.']],
 ['Paisaje','🌋',['Las montañas|Dibuja dos cumbres en el centro.','El sol|Un círculo en la esquina superior derecha.','Las nubes|Unas curvas en la parte alta.','El lago|Un óvalo que ocupe la parte de abajo.','Un velero|Un barquito pequeño en el tercio inferior.','El bosque|Tres pinos en la orilla izquierda.','El cielo|Añade aves o un arcoíris arriba.']],
 ['Perrito','🐶',['Dos ojos|Dos círculos arriba del centro.','Nariz|Un óvalo bajo los ojos.','Hocico|Dos curvas cerca de la nariz.','Cabeza|Una forma redonda alrededor.','Orejas|Dos formas largas a ambos lados.','Cuerpo|Un óvalo debajo de la cara.','Detalle|Agrega collar, manchas o una pelota.']],
 ['Cohete','🚀',['Ventana|Un círculo cerca del centro superior.','Cabina|Un cuerpo largo y puntiagudo.','Alas|Dos triángulos en la parte inferior.','Motor|Un rectángulo debajo del cohete.','Fuego|Llamas ondulantes que salen del motor.','Estrellas|Puntos y estrellas alrededor.','Planeta|Un planeta al fondo con anillos.']],
 ['Monstruo','👾',['Tres ojos|Alinea tres ojos grandes a media altura.','Una sonrisa|Un arco ancho en la mitad inferior.','Colmillos|Dientes puntiagudos bajo el centro.','Silueta|Un cuerpo peludo que ocupe casi todo el papel.','Cuernos|Dos espirales en la parte superior.','Patitas|Cuatro patas cortas en el borde inferior.','Manchas|Reparte manchas de colores por el cuerpo.']],
 ['Dinosaurio','🦕',['Cuello largo|Una forma alargada que suba hacia la derecha.','Cabeza|Un óvalo pequeño en la parte alta derecha.','Cuerpo|Un óvalo ancho en el centro inferior.','Cola|Una curva larga hacia la izquierda.','Patas|Cuatro patas cortas abajo.','Ojos|Un ojo pequeño y una sonrisa arriba a la derecha.','Detalle|Añade manchas, una planta o montañas.']],
 ['Helado','🍦',['Cono|Un triángulo invertido en la mitad inferior.','Primera bola|Un círculo ancho sobre la punta del cono.','Segunda bola|Otro círculo encima, un poco menor.','Chispas|Pequeños trazos de colores en la parte alta.','Cereza|Un círculo pequeño arriba con tallo.','Cuadrícula|Líneas diagonales por el cono.','Toque personal|Añade estrellas o un corazón a los lados.']],
 ['Pulpo','🐙',['Cabeza|Un óvalo grande en la mitad superior.','Dos ojos|Círculos curiosos dentro de la parte alta.','Boca|Una curva feliz debajo del centro.','Cuatro tentáculos|Curvas hacia cuatro puntos inferiores.','Cuatro más|Curvas alternadas entre las anteriores.','Ventosas|Puntos pequeños en las curvas inferiores.','Océano|Agrega burbujas, peces o corales.']],
 ['Búho','🦉',['Ojos|Dos círculos grandes arriba del centro.','Pico|Un triángulo entre los ojos.','Cuerpo|Un óvalo vertical rodeando el centro.','Alas|Dos óvalos largos en los costados.','Orejas|Dos picos pequeños en la parte alta.','Patas|Dos líneas con dedos debajo.','Noche|Una rama, hojas y luna alrededor.']],
 ['Barco','⛵',['Casco|Una curva ancha cerca de la parte inferior.','Mástil|Una línea vertical en el centro.','Vela mayor|Un triángulo al lado izquierdo del mástil.','Vela pequeña|Un triángulo al otro lado.','Banderín|Una forma pequeña arriba del mástil.','Olas|Líneas onduladas en la parte baja.','Horizonte|Añade un sol, aves o nubes.']],
 ['Casita','🏡',['Paredes|Un cuadrado grande en la mitad baja.','Techo|Un triángulo sobre el cuadrado.','Puerta|Un rectángulo en el centro inferior.','Ventanas|Dos cuadrados a los costados.','Chimenea|Un rectángulo pequeño junto al techo.','Jardín|Flores y un camino abajo.','Cielo|Sol, nubes y pájaros arriba.']]
].map(([name,icon,steps])=>Object.freeze({name,icon,steps:Object.freeze(steps.map(s=>Object.freeze(s.split('|'))))})))
export const partsWorkId=value=>typeof value==='string'&&/^[-a-z0-9]{8,64}$/i.test(value)?value:null
export const partsRecordKey=value=>partsWorkId(value)?'partes:'+value:null
const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
export function partsPoint(x,y){return [x,y].map(n=>Math.round(clamp(n)*4095).toString(16).padStart(3,'0')).join('')}
export function partsDecode(line){const out=[];for(let i=3;i<line.length;i+=6)out.push([parseInt(line.slice(i,i+3),16)/4095,parseInt(line.slice(i+3,i+6),16)/4095]);return out}
export function partsValidStroke(x){return typeof x==='string'&&/^[0-9abf][0-4][0-2](?:[0-9a-f]{6})+$/.test(x)&&((x[0]==='f')===(x[2]==='2'))}
export function partsValidLayer(lines,allowEmpty=false){return Array.isArray(lines)&&lines.length<=PARTS_STROKE_LIMIT&&lines.every(partsValidStroke)&&JSON.stringify(lines).length<=PARTS_LAYER_LIMIT&&(allowEmpty||lines.some(x=>x[0]!=='f'))}
export function partsLegacyLayer(lines){
 if(!Array.isArray(lines)||lines.length>220)return [];
 const out=[];for(const line of lines){if(typeof line!=='string'||!/^[0-8][0-2](?:[0-9a-f]{4})+$/.test(line))return [];
  let result=(line[0]==='8'?'f':line[0])+['0','2','3'][+line[1]]+(line[0]==='8'?'2':'0');
  for(let i=2;i<line.length;i+=4){const xy=[parseInt(line.slice(i,i+2),16)/255,parseInt(line.slice(i+2,i+4),16)/255];result+=partsPoint(...xy)}
  out.push(result)
 }
 return partsValidLayer(out,true)?out:[]
}
export function partsDraft(raw,lesson){
 if(!Number.isInteger(lesson)||!PARTS_LESSONS[lesson]||!raw)return null;
 const input=Array.isArray(raw.layers)?raw.layers:raw.steps;if(!Array.isArray(input)||input.length!==PARTS_STEPS)return null;
 const layers=input.map(l=>raw.rules===2?partsValidLayer(l,true)?[...l]:[]:partsLegacyLayer(l));
 let index=Number.isInteger(raw.index)?Math.max(0,Math.min(6,raw.index)):0;
 for(let i=0;i<index;i++)if(!partsValidLayer(layers[i])){index=i;break}
 const completed=raw.rules===2&&raw.complete&&partsWorkId(raw.complete.id)&&Number.isFinite(raw.complete.date)&&layers.every(l=>partsValidLayer(l))?{id:raw.complete.id,date:raw.complete.date}:null;
 return {rules:2,lesson,index,layers,date:Number.isFinite(raw.date)?raw.date:0,...(partsWorkId(raw.workId)||completed?{workId:completed?.id||raw.workId}:{}),...(completed?{complete:completed}:{})}
}
export function partsHistory(initial=[],limit=32){
 limit=Number.isInteger(limit)?Math.max(1,Math.min(64,limit)):32;let lines=partsValidLayer(initial,true)?[...initial]:[],past=Array.from({length:Math.min(limit,lines.length)},(_,i)=>lines.slice(0,Math.max(0,lines.length-limit)+i)),future=[],active=false,bytes=JSON.stringify(lines).length;
 const remember=()=>{past.push(lines.slice());if(past.length>limit)past.shift();future=[]}
 const available=()=>PARTS_LAYER_LIMIT-bytes;const refresh=()=>{bytes=JSON.stringify(lines).length};
 return{
  get lines(){return lines},get active(){return active},get canUndo(){return !active&&past.length>0},get canRedo(){return !active&&future.length>0},get remaining(){return available()},
  begin(header,point){if(active||lines.length>=PARTS_STROKE_LIMIT||typeof header!=='string'||header.length!==3||typeof point!=='string'||point.length!==6||!partsValidStroke(header+point)||available()<header.length+point.length+3)return false;remember();lines.push(header+point);refresh();active=true;return true},
  extend(point){if(!active||!/^[0-9a-f]{6}$/.test(point)||available()<6||lines.at(-1).endsWith(point))return false;lines[lines.length-1]+=point;bytes+=point.length;return true},
  end(){active=false;return lines.slice()},clear(){if(active||!lines.length)return false;remember();lines=[];refresh();return true},
  undo(){if(active||!past.length)return false;future.push(lines.slice());lines=past.pop();refresh();return true},redo(){if(active||!future.length)return false;past.push(lines.slice());lines=future.pop();refresh();return true}
 }
}
export function partsAlbum(items){
 if(!Array.isArray(items))return[];
 const seen=new Set(),out=[];let size=0;
 for(const a of [...items].sort((x,y)=>(y?.date||0)-(x?.date||0))){
  if(!a||typeof a.id!=='string'||!/^[-a-z0-9]{8,64}$/i.test(a.id)||seen.has(a.id)||!Number.isFinite(a.date)||!Number.isInteger(a.lesson)||!PARTS_LESSONS[a.lesson]||!Array.isArray(a.layers)||a.layers.length!==7||!a.layers.every(l=>partsValidLayer(l)))continue
  const item={id:a.id,date:a.date,lesson:a.lesson,layers:a.layers.map(l=>l.slice())};const bytes=JSON.stringify(item).length;if(size+bytes>PARTS_ALBUM_BYTES)continue;size+=bytes;seen.add(item.id);out.push(item);if(out.length>=PARTS_ALBUM_LIMIT)break
 }
 return out
}
// A new drawing must not evict an older private drawing.
export function partsAlbumMerge(existing,incoming){
 const old=partsAlbum(existing),oldIds=new Set(old.map(a=>a.id)),added=partsAlbum(incoming).filter(a=>!oldIds.has(a.id)),all=[...old,...added],ids=new Set(all.map(a=>a.id)),merged=partsAlbum(all);
 return merged.length===ids.size?{ok:true,items:merged}:{ok:false,items:old}
}
export function partsStats(lesson,layers){if(!Number.isInteger(lesson)||!PARTS_LESSONS[lesson]||!Array.isArray(layers)||layers.length!==7||!layers.every(l=>partsValidLayer(l)))return null;const all=layers.flat(),ink=all.filter(l=>l[0]!=='f');return {rules:2,lesson,parts:7,strokes:ink.length,colors:new Set(ink.map(l=>l[0])).size,points:700,completed:true}}
