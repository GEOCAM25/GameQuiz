import test from 'node:test';
import assert from 'node:assert/strict';
import {parseWheelEntries,secureWheelIndex,wheelAngle,cleanWheelState,wheelResult,spinProgress,pointerSector,commitWheelSpin,MAX_WHEEL_OPTIONS} from '../arcade/wheel-tool.mjs';
test('ruleta limpia opciones, deduplica y reporta límites explícitos',()=>{
 const result=parseWheelEntries('  Pizza  \nSushi\nPIZZA\n\nMañana\n'+ 'A'.repeat(49));
 assert.deepEqual(result.options,['Pizza','Sushi','Mañana']);
 assert.equal(result.duplicates,1);assert.equal(result.long,1);
 const overflow=parseWheelEntries(Array.from({length:26},(_,i)=>'H'+i));
 assert.equal(overflow.options.length,MAX_WHEEL_OPTIONS);assert.equal(overflow.overflow,2);
});
test('selección segura descarta sobrantes antes de repartir índices',()=>{
 const values=[4294967295,4294967294,4294967293,5],random={getRandomValues(buf){buf[0]=values.shift();return buf}};
 assert.equal(secureWheelIndex(7,random),5);assert.equal(values.length,0);
 for(const n of [2,3,6,24])for(let i=0;i<n;i++)assert.equal(secureWheelIndex(n,{getRandomValues(b){b[0]=i;return b}}),i);
 assert.throws(()=>secureWheelIndex(0,random));assert.throws(()=>secureWheelIndex(25,random));
});
test('el puntero se alinea exactamente con el centro de la opción elegida',()=>{
 for(const n of [2,3,5,8,24])for(let i=0;i<n;i++){
  const current=137.3,angle=wheelAngle(i,n,current,5);
  assert.ok(angle-current>=1800);
  assert.ok(Math.abs(((angle+(i+.5)*360/n)%360+360)%360)<1e-8||Math.abs(((angle+(i+.5)*360/n)%360+360)%360-360)<1e-8);
 }
});
test('quitar ganador preserva el resto y no altera historial o arreglo original',()=>{
 const options=['A','B','C'],result=wheelResult(options,1,true,100);
 assert.equal(result.winner,'B');assert.deepEqual(result.options,['A','C']);
 assert.deepEqual(result.entry,{label:'B',count:3,at:100});assert.deepEqual(options,['A','B','C']);
 assert.deepEqual(wheelResult(options,1,false,100).options,options);
 assert.throws(()=>wheelResult(['A'],0));
});
test('restauración valida y limita el historial sin inventar resultados',()=>{
 const history=Array.from({length:30},(_,i)=>({label:'Opción '+i,count:2,at:i}));
 const state=cleanWheelState({options:['A','a','B'],remove:true,history:[null,{label:'',count:2,at:1},...history]});
 assert.deepEqual(state.options,['A','B']);assert.equal(state.remove,true);assert.equal(state.history.length,20);
 assert.deepEqual(cleanWheelState({options:[],history:[{label:'M',count:50,at:1}]}).options,[]);
 assert.deepEqual(cleanWheelState({history:[{label:'M',count:50,at:1}]}).history,[]);
});

test('progreso continuo respeta giro elegido; acelera y frena naturalmente sin retroceder',()=>{
 assert.equal(spinProgress(0),0);assert.equal(spinProgress(1),1);
 let prev=0;
 for(let n=1;n<=1000;n++){const a=spinProgress(n/1000);assert.ok(a>=prev&&a<=1);prev=a;}
 const delta=t=>spinProgress(t+.001)-spinProgress(t);
 assert.ok(delta(.12)>delta(.03));assert.ok(delta(.18)>delta(.7));assert.ok(delta(.7)>delta(.95));
 for(let count=2;count<=MAX_WHEEL_OPTIONS;count++)for(let index=0;index<count;index++){
  for(const turns of [0,3,7])assert.equal(pointerSector(wheelAngle(index,count,137.345,turns),count),index);
 }
});
test('resultado comprometido antes de animar sobrevive recarga; sin segundo giro ni doble eliminación',()=>{
 const initial=cleanWheelState({options:['A','B','C'],remove:true,mode:'quick'});
 const selected=wheelResult(initial.options,1,true,42);
 const committed=commitWheelSpin(initial,selected);
 assert.equal(initial.history.length,0);assert.deepEqual(initial.options,['A','B','C']);
 const afterReload=cleanWheelState(JSON.parse(JSON.stringify(committed)));
 assert.deepEqual(afterReload.options,['A','C']);assert.equal(afterReload.mode,'quick');assert.deepEqual(afterReload.last,selected.entry);
 assert.equal(afterReload.history.length,1);assert.equal(afterReload.history[0].label,'B');
 assert.equal(cleanWheelState({...committed,last:{...selected.entry,at:99}}).last,null);
});
test('RNG distribución exacta para ciclos completos de 2 a 24 entradas',()=>{
 for(let n=2;n<=MAX_WHEEL_OPTIONS;n++){
  let sample=0;const counts=Array(n).fill(0);
  const source={getRandomValues(buffer){buffer[0]=sample++;return buffer}};
  for(let i=0;i<n*37;i++)counts[secureWheelIndex(n,source)]++;
  assert.ok(counts.every(x=>x===37));
 }
});
