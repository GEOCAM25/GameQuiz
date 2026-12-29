import test from 'node:test';
import assert from 'node:assert/strict';
import {isDiceCount,secureDie,rollDice,pipsFor,cleanDiceHistory,renderDiceTool} from '../arcade/dice-tool.mjs';

function sequence(...numbers){
 let i=0;
 return {getRandomValues(buf){assert.ok(i<numbers.length,'requested an unexpected random value');buf[0]=numbers[i++];return buf}};
}

test('dados seguros: rechaza la cola de los enteros de 32 bits para evitar sesgo',()=>{
 const max=2**32;
 assert.equal(secureDie(sequence(max-1,max-2,max-3,max-4,5)),6);
 assert.deepEqual(Array.from({length:6},(_,i)=>secureDie(sequence(i))),[1,2,3,4,5,6]);
 assert.throws(()=>secureDie({}),/lanzamiento seguro/);
});

test('uno, dos y tres dados se lanzan de forma independiente y el total es exacto',()=>{
 assert.deepEqual(rollDice(1,sequence(3)),{values:[4],total:4});
 assert.deepEqual(rollDice(2,sequence(0,5)),{values:[1,6],total:7});
 assert.deepEqual(rollDice(3,sequence(5,5,5)),{values:[6,6,6],total:18});
 for(const invalid of [0,4,'2',2.5,null]){
  assert.equal(isDiceCount(invalid),false);assert.throws(()=>rollDice(invalid,sequence()),/uno, dos o tres/);
 }
});

test('puntos de las seis caras: exactos, separados y dentro de cuadrícula',()=>{
 for(let n=1;n<=6;n++){
  const dots=pipsFor(n);assert.equal(dots.length,n);assert.equal(new Set(dots).size,n);assert.ok(dots.every(p=>Number.isInteger(p)&&p>=0&&p<9));
 }
 assert.deepEqual(pipsFor(1),[4]);assert.deepEqual(pipsFor(6),[0,2,3,5,6,8]);
 assert.throws(()=>pipsFor(0),/inválida/);
});

test('historial local restaura solo tiradas válidas, recalcula total y limita registros',()=>{
 const c=cleanDiceHistory([{values:[2,3],total:99},{values:[]},{values:[0]},{values:[1,1,1,1]},{values:['6']},...Array(17).fill({values:[6]})]);
 assert.equal(c.length,12);assert.deepEqual(c[0],{values:[2,3],total:5});assert.deepEqual(c[1],{values:[6],total:6});
 assert.deepEqual(cleanDiceHistory(null),[]);
});

function element(){
 const classes=new Set(),attributes=new Map();
 return {innerHTML:'',textContent:'',disabled:false,onclick:null,dataset:{},
  setAttribute(k,v){attributes.set(k,v)},getAttribute(k){return attributes.get(k)},
  classList:{toggle(k,set){if(set)classes.add(k);else classes.delete(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)}}};
}

test('herramienta: cambiar cantidad, lanzar con movimiento reducido, historial y limpiar',()=>{
 const ids=['dice-tray','dice-total','dice-equation','dice-roll','dice-clear','dice-history','dice-notice','dice-count-label'];
 const elements=Object.fromEntries(ids.map(k=>['#'+k,element()]));
 elements['.dice-tool-card']=element();
 const buttons=[1,2,3].map(n=>({...element(),dataset:{diceCount:String(n)}}));
 const root={innerHTML:'',contains(e){return e===elements['.dice-tool-card']},
  querySelector(k){return elements[k]},querySelectorAll(k){assert.equal(k,'[data-dice-count]');return buttons}};
 const tool=renderDiceTool(root,{random:sequence(5,3,0),reducedMotion:true});
 assert.match(root.innerHTML,/Dados virtuales/);assert.equal(elements['#dice-total'].textContent,'—');
 buttons[2].onclick();assert.equal(buttons[2].getAttribute('aria-pressed'),'true');
 elements['#dice-roll'].onclick();
 assert.equal(elements['#dice-total'].textContent,'11');
 assert.equal(elements['#dice-equation'].textContent,'6 + 4 + 1 = 11');
 assert.match(elements['#dice-tray'].innerHTML,/Dado 1: 6/);assert.match(elements['#dice-tray'].innerHTML,/Dado 3: 1/);
 assert.match(elements['#dice-history'].innerHTML,/Total 11/);
 assert.equal(elements['#dice-tray'].getAttribute('aria-busy'),'false');
 elements['#dice-clear'].onclick();assert.match(elements['#dice-history'].innerHTML,/Aún no hay tiradas/);
 assert.equal(elements['#dice-clear'].disabled,true);tool.destroy();
});
