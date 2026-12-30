import test from 'node:test'
import assert from 'node:assert/strict'
import {parseCLP,expenseTotal,splitExpense,calculateExpenses,settleBalances,settlementSummary} from '../arcade/expenses-tool.mjs'
const people=['Ana','Beto','Carla','Dani'].map((name,i)=>({id:String(i),name}))
const equal=ids=>ids.map(id=>({id:String(id),weight:1}))
test('Montos CLP exactos y propina redondeada al peso, sin aceptar decimales ni texto',()=>{
 assert.equal(parseCLP(' $12.500 '),12500)
 assert.equal(parseCLP('00015'),15)
 assert.equal(expenseTotal(12500,10),13750)
 assert.equal(expenseTotal(15,10),17)
 for(const n of ['12,5','1.25','1.2.3','-10','1e4','10 pesos','0','1000000000',''])assert.throws(()=>parseCLP(n))
 assert.throws(()=>expenseTotal(100,101))
})
test('Reparto igual: cada peso se asigna una sola vez, de forma determinista',()=>{
 assert.deepEqual(splitExpense(100,equal([0,1,2])),[{id:'0',amount:34},{id:'1',amount:33},{id:'2',amount:33}])
 assert.deepEqual(splitExpense(1,equal([0,1,2])),[{id:'0',amount:1},{id:'1',amount:0},{id:'2',amount:0}])
})
test('Reparto ponderado por partes distribuye restos exactos',()=>{
 assert.deepEqual(splitExpense(101,[{id:'a',weight:1},{id:'b',weight:2}]),[{id:'a',amount:34},{id:'b',amount:67}])
 for(let t=1;t<=120;t++)for(let n=1;n<15;n++){
  const shares=splitExpense(t,Array.from({length:n},(_,i)=>({id:String(i),weight:i%4+1})))
  assert.equal(shares.reduce((s,p)=>s+p.amount,0),t)
  assert.ok(shares.every(p=>p.amount>=0&&Number.isInteger(p.amount)))
 }
 assert.throws(()=>splitExpense(1,[]))
 assert.throws(()=>splitExpense(100,[{id:'x',weight:1},{id:'x',weight:1}]))
 assert.throws(()=>splitExpense(100,[{id:'x',weight:0}]))
})
const expenses=[
 {id:'e1',label:'Comida',payer:'0',amount:10000,tipPercent:10,participants:equal([0,1,2])},
 {id:'e2',label:'Taxi',payer:'2',amount:6001,tipPercent:0,participants:equal([0,3])},
 {id:'e3',label:'Regalo',payer:'3',amount:550,participants:[{id:'1',weight:2},{id:'3',weight:1}]}
]
test('Varios pagadores y participantes, incluso un pagador que no se beneficia, cuadran al peso',()=>{
 const result=calculateExpenses(people,expenses)
 assert.equal(result.total,17551)
 assert.equal(result.balances.reduce((s,p)=>s+p.paid,0),result.total)
 assert.equal(result.balances.reduce((s,p)=>s+p.owed,0),result.total)
 const net=new Map(result.balances.map(p=>[p.id,p.balance]))
 for(const t of result.transfers){
  assert.ok(Number.isInteger(t.amount)&&t.amount>0)
  net.set(t.from,net.get(t.from)+t.amount);net.set(t.to,net.get(t.to)-t.amount)
 }
 assert.ok([...net.values()].every(n=>n===0))
 assert.equal(new Set(result.transfers.map(t=>t.from+'-'+t.to)).size,result.transfers.length)
 assert.match(settlementSummary(people,expenses),/Para quedar a mano:/)
})
test('No se generan transferencias si todo está equilibrado; se rechazan datos inválidos',()=>{
 assert.deepEqual(calculateExpenses(people,[]).transfers,[])
 assert.deepEqual(settleBalances([{id:'x',balance:-500},{id:'y',balance:500}]),[{from:'x',to:'y',amount:500}])
 assert.throws(()=>settleBalances([{id:'x',balance:499}]))
 assert.throws(()=>calculateExpenses([{id:'a',name:'José'},{id:'b',name:'jose'}],[]))
 assert.throws(()=>calculateExpenses(people,[{...expenses[0],payer:'bad'}]))
 assert.throws(()=>calculateExpenses(people,[{...expenses[0],participants:equal(['bad'])}]))
 assert.throws(()=>calculateExpenses(people,[expenses[0],expenses[0]]))
})
