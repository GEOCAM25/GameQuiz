import test from 'node:test';
import assert from 'node:assert/strict';
import {parseWheelEntries,secureWheelIndex,wheelAngle,cleanWheelState,wheelResult,MAX_WHEEL_OPTIONS} from '../arcade/wheel-tool.mjs';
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
