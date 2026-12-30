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
