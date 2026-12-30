import {esc} from './ui.mjs';
const numberFormat=new Intl.NumberFormat('es-CL',{maximumFractionDigits:8});
const format=v=>numberFormat.format(v);
export function parsePulseNumber(value){const s=String(value??'').trim().replace(',','.');if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))throw Error('Escribe un número válido. Usa coma o punto decimal.');const n=Number(s);if(!Number.isFinite(n)||Math.abs(n)>1e12)throw Error('El número es demasiado grande.');return n}
export function pulseCalculate(a,op,b){a=parsePulseNumber(a);b=parsePulseNumber(b);let out;if(op==='+')out=a+b;else if(op==='-')out=a-b;else if(op==='*')out=a*b;else if(op==='/'){if(!b)throw Error('No se puede dividir por cero.');out=a/b}else throw Error('Operación inválida.');if(!Number.isFinite(out)||Math.abs(out)>1e15)throw Error('Resultado fuera de rango.');return out}
export const pulseUnits={
 length:{label:'Longitud',items:{mm:['Milímetros',.001],cm:['Centímetros',.01],m:['Metros',1],km:['Kilómetros',1000],in:['Pulgadas',.0254],ft:['Pies',.3048]}},
 mass:{label:'Masa',items:{g:['Gramos',.001],kg:['Kilogramos',1],t:['Toneladas',1000],lb:['Libras',.45359237],oz:['Onzas',.028349523125]}},
 temp:{label:'Temperatura',items:{c:['Celsius',1],f:['Fahrenheit',1],k:['Kelvin',1]}}
};
export function pulseConvert(value,type,from,to){const n=parsePulseNumber(value),g=pulseUnits[type];if(!g||!Object.hasOwn(g.items,from)||!Object.hasOwn(g.items,to))throw Error('Elige unidades compatibles.');if(type==='temp'){const c=from==='f'?(n-32)*5/9:from==='k'?n-273.15:n;if(c< -273.15-1e-8)throw Error('Temperatura inferior al cero absoluto.');return to==='f'?c*9/5+32:to==='k'?c+273.15:c}if(n<0)throw Error('Usa una medida igual o mayor a cero.');return n*g.items[from][1]/g.items[to][1]}
export function pulseDate(value){const s=String(value??'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Selecciona una fecha válida.');const d=new Date(s+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)throw Error('Selecciona una fecha válida.');return d.getTime()}
export function pulseDays(a,b){return Math.round((pulseDate(b)-pulseDate(a))/86400000)}
function today(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(x=>p.find(v=>v.type===x).value).join('-')}
const title={'calculator':['🧮','Calculadora rápida','Elige una operación y calcula. Los datos se quedan en tu dispositivo.'],'converter':['↔','Conversor de medidas','Longitud, masa y temperatura en un solo lugar.'],'date-counter':['📅','Contador de días','Cuenta días de calendario entre dos fechas. No depende del cambio de hora.']};
export function pulseTool(root,game){
 const [icon,name,desc]=title[game];const q=s=>root.querySelector(s);
 const field=(label,id,attr='')=>'<label>'+label+'<input id="'+id+'" aria-label="'+esc(label)+'" '+attr+'></label>';
 const select=(label,id,opts)=>'<label>'+label+'<select id="'+id+'" aria-label="'+esc(label)+'">'+opts+'</select></label>';
 const option=(v,t)=>'<option value="'+v+'">'+esc(t)+'</option>';
 const inputs=game==='calculator'?field('Primer número','pa','type="text" inputmode="decimal" placeholder="0"')+select('Operación','pop',[['+','Suma +'],['-','Resta −'],['*','Multiplica ×'],['/','Divide ÷']].map(x=>option(...x)).join(''))+field('Segundo número','pb','type="text" inputmode="decimal" placeholder="0"'):game==='converter'?select('Tipo de medida','ptype',Object.entries(pulseUnits).map(([k,v])=>option(k,v.label)).join(''))+field('Cantidad','pa','type="text" inputmode="decimal" placeholder="0"')+select('Desde','pfrom','')+select('A','pto',''):field('Fecha inicial','pa','type="date" value="'+today()+'"')+field('Fecha final','pb','type="date" value="'+today()+'"');
 root.innerHTML='<section class="p-utility p-scroll"><header><span>'+icon+'</span><small>HERRAMIENTA INSTANTÁNEA</small><h2>'+name+'</h2><p>'+desc+'</p></header><form>'+inputs+'<button type="submit" class="pulse-btn">'+(game==='converter'?'Convertir':'Calcular')+'</button></form><output class="p-utility-result" aria-live="polite">—</output><p class="p-utility-note"></p></section>';
 function units(){const type=q('#ptype').value,items=pulseUnits[type].items,o=Object.entries(items).map(([k,v])=>option(k,v[0])).join('');q('#pfrom').innerHTML=o;q('#pto').innerHTML=o;q('#pto').selectedIndex=1}
 if(game==='converter'){units();q('#ptype').onchange=units}
 q('form').onsubmit=e=>{e.preventDefault();try{
  const a=q('#pa').value;
  if(game==='calculator'){const n=pulseCalculate(a,q('#pop').value,q('#pb').value);q('output').textContent=format(n);q('.p-utility-note').textContent='Resultado exacto según los números ingresados.'}
  else if(game==='converter'){const from=q('#pfrom').value,to=q('#pto').value,n=pulseConvert(a,q('#ptype').value,from,to);q('output').textContent=format(n)+' '+({c:'°C',f:'°F',k:'K'}[to]||to);q('.p-utility-note').textContent='Resultado de la conversión.'}
  else {const n=pulseDays(a,q('#pb').value),abs=Math.abs(n);q('output').textContent=abs+' día'+(abs===1?'':'s');q('.p-utility-note').textContent=n===0?'Es el mismo día.':n<0?'La fecha final es anterior a la inicial.':Math.floor(abs/7)+' semana(s) y '+abs%7+' día(s).'}
 }catch(err){q('output').textContent='—';q('.p-utility-note').textContent=err.message}};
 return ()=>{}
}
