import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRaffleNames,parseRafflePrizes,raffleRandomIndex,drawRaffle,raffleText,raffleCSV,MAX_RAFFLE_PARTICIPANTS,MAX_RAFFLE_WINNERS} from '../arcade/raffle-tool.mjs';

function fake(values){
 let calls=0;return {get calls(){return calls;},getRandomValues(buffer){assert.ok(calls<values.length,'ran out of deterministic values');buffer[0]=values[calls++];return buffer;}};
}

test('Sorteo: ignora líneas vacías y detecta duplicados con tildes, mayúsculas y espacios',()=>{
 const parsed=parseRaffleNames('  Ana Pérez  \r\n\n aNA  peREZ\nJosé\nJOSE\nPedro P.\nPedro L.');
 assert.deepEqual(parsed.names,['Ana Pérez','José','Pedro P.','Pedro L.']);
 assert.deepEqual(parsed.duplicates,['aNA peREZ','JOSE']);
 assert.equal(parsed.invalid,0);
 assert.equal(parseRaffleNames('x'.repeat(101)).invalid,1);
 assert.deepEqual(parseRafflePrizes('  Tazón  \n\n Tazón\rChocolate').prizes,['Tazón','Tazón','Chocolate']);
 assert.equal(parseRafflePrizes('z'.repeat(101)).invalid.length,1);
});

test('Sorteo: muestreo uniforme descarta el resto de Uint32',()=>{
 const random=fake([0xffffffff,0xfffffffe,0xfffffffd,5]);
 // 2**32 % 3 = 1, so only 0xffffffff is rejected.
 assert.equal(raffleRandomIndex(3,random),2);
 assert.equal(random.calls,2);
 const rnd=fake([0xffffffff,0xfffffffe,0xfffffffd,0xfffffffc,8]);
 assert.equal(raffleRandomIndex(6,rnd),2);
 assert.equal(rnd.calls,5);
 assert.throws(()=>raffleRandomIndex(0,rnd),RangeError);
 assert.throws(()=>raffleRandomIndex(3,null),/sorteo seguro/);
});

test('Sorteo: ganador por premio, sin reemplazo, no modifica la lista original',()=>{
 const names=['A','B','C','D'];
 const result=drawRaffle(names,3,['Premio grande','Tazón'],fake([3,2,0]));
 assert.deepEqual(result,[{position:1,name:'D',prize:'Premio grande'},{position:2,name:'A',prize:'Tazón'},{position:3,name:'C',prize:''}]);
 assert.deepEqual(names,['A','B','C','D']);
 assert.equal(new Set(result.map(r=>r.name)).size,3);
});

test('Sorteo: valida límites y no permite dos boletos con el mismo nombre',()=>{
 assert.throws(()=>drawRaffle(['Ana','ANA'],1,[],fake([0])),/revisa/i);
 assert.throws(()=>drawRaffle(['Ana'],2,[],fake([0])),RangeError);
 assert.throws(()=>drawRaffle(['Ana'],0,[],fake([0])),RangeError);
 assert.throws(()=>drawRaffle(['Ana'],1.5,[],fake([0])),RangeError);
 assert.throws(()=>drawRaffle(Array.from({length:MAX_RAFFLE_PARTICIPANTS+1},(_,i)=>'A'+i),1),RangeError);
 const names=Array.from({length:MAX_RAFFLE_PARTICIPANTS},(_,i)=>'A'+i);
 const winners=drawRaffle(names,MAX_RAFFLE_WINNERS,[],fake(Array(MAX_RAFFLE_WINNERS).fill(0)));
 assert.equal(new Set(winners.map(r=>r.name)).size,MAX_RAFFLE_WINNERS);
});

test('Sorteo: exportación conserva acentos y neutraliza fórmulas de planillas',()=>{
 const results=[{position:1,name:'María "Peña"',prize:'=SUMA(1;2)'},{position:2,name:'@usuario',prize:''}];
 assert.equal(raffleText(results),'Sorteo · GameQuiz\n1. María "Peña" · =SUMA(1;2)\n2. @usuario');
 assert.equal(raffleCSV(results),'\ufeff"Puesto";"Nombre";"Premio"\r\n"1";"María ""Peña""";"\'=SUMA(1;2)"\r\n"2";"\'@usuario";""');
});

import {RAFFLE_MODES,raffleShowPlan,commitRaffleDraw,sanitizeRaffleDraft,emptyRaffleDraft,readRaffleDraft,saveRaffleDraft,RAFFLE_STORAGE_KEY} from '../arcade/raffle-tool.mjs';
test('Todos los espectáculos se comprometen al mismo resultado sin azar adicional',()=>{
 const names=Array.from({length:30},(_,i)=>'Persona '+i),prizes=['Uno','Dos'];
 const expected=drawRaffle(names,2,prizes,fake([29,0]));
 for(const mode of RAFFLE_MODES){
  const r=fake([29,0]),plan=raffleShowPlan(names,2,prizes,mode,r);
  assert.deepEqual(plan.results,expected);assert.equal(r.calls,2);assert.equal(plan.display[plan.winnerIndex],expected[0].name);
  assert.equal(plan.durationMs,8000);assert.equal(plan.sampled,true);
  assert.equal(raffleShowPlan(names,2,prizes,mode,fake([29,0]),true).durationMs,500);
 }
 assert.throws(()=>raffleShowPlan(names,1,[],'unknown',fake([0])),/desconocido/);
});
test('Resultado comprometido persistente antes de animar, historial independiente y compatible con borradores antiguos',()=>{
 const old={names:'Ana\nBeto\nCata',prizes:'Premio',count:2,results:[]};
 assert.equal(sanitizeRaffleDraft(old).mode,'wheel');
 const plan=raffleShowPlan(['Ana','Beto','Cata'],2,['Premio'],'race',fake([1,1]));
 const committed=commitRaffleDraw(old,plan,1234);
 assert.deepEqual(committed.results,plan.results);assert.equal(committed.history.length,1);
 assert.equal(committed.updatedAt,1234);assert.equal(committed.history[0].mode,'race');
 const edited=sanitizeRaffleDraft({...committed,names:'Otra',count:1});
 assert.deepEqual(edited.results,[]);assert.deepEqual(edited.history,committed.history);
 const firstGlobal=globalThis.localStorage;
 const data=new Map();globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 try{assert.ok(saveRaffleDraft(committed,{notify:false}));assert.equal(data.size,1);assert.ok(data.has(RAFFLE_STORAGE_KEY));assert.deepEqual(readRaffleDraft(),committed);assert.ok(saveRaffleDraft({...emptyRaffleDraft(),updatedAt:2000},{notify:false}));assert.deepEqual(readRaffleDraft().results,[]);}
 finally{if(firstGlobal)globalThis.localStorage=firstGlobal;else delete globalThis.localStorage;}
});
