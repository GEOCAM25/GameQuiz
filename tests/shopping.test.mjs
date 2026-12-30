import test from 'node:test'
import assert from 'node:assert/strict'
import {shoppingAPI,createMemoryShoppingDB,createSQLiteShoppingDB,normalizeShoppingItem} from '../hosting/shopping.mjs'
import {shoppingLink} from '../arcade/shopping-tool.mjs'
import {DatabaseSync} from 'node:sqlite'
const db=createMemoryShoppingDB()
const send=async(db,action,data,origin='https://geocam25.github.io')=>{const r=await shoppingAPI(new Request('https://example.test/api/shopping/'+action,{method:'POST',headers:{'Content-Type':'application/json','Origin':origin,'CF-Connecting-IP':'test-'+action},body:JSON.stringify(data)}),db);return {status:r.status,...await r.json()}}
const newId=()=>crypto.randomUUID().replaceAll('-','')
test('create, public read/edit capability, private owner token',async()=>{
 const p=await send(db,'create',{title:'Compra',items:[{name:'Pan'}]});assert.equal(p.status,201);assert.equal(p.items.length,1);assert.equal(p.organizer,true)
 const other=await send(db,'lookup',{id:p.id});assert.equal(other.organizer,false);assert.ok(!('ownerToken'in other));assert.ok(!('ownerHash'in other))
 const itemId=newId();const add=await send(db,'mutate',{id:p.id,op:'add',itemId,item:{name:'Leche',quantity:'2',unit:'L',category:'Lácteos'}});assert.equal(add.status,200);assert.equal(add.items.length,2)
 const twice=await send(db,'mutate',{id:p.id,op:'add',itemId,item:{name:'Leche'}});assert.equal(twice.items.length,2)
 assert.equal((await send(db,'status',{id:p.id,closed:true})).status,403)
 assert.equal((await send(db,'status',{id:p.id,closed:true,ownerToken:p.ownerToken})).closed,true)
 assert.equal((await send(db,'mutate',{id:p.id,op:'add',itemId:newId(),item:{name:'Pan'}})).code,'LIST_CLOSED')
 assert.equal((await send(db,'status',{id:p.id,closed:false,ownerToken:p.ownerToken})).closed,false)
})
test('concurrent additions and separate edits merge; stale same-item updates conflict',async()=>{
 const p=await send(db,'create',{title:'Simultáneo'})
 const rs=await Promise.all(Array.from({length:12},(_,i)=>send(db,'mutate',{id:p.id,op:'add',itemId:newId(),item:{name:'P'+i}})))
 assert.ok(rs.every(r=>r.status===200))
 const list=await send(db,'lookup',{id:p.id});assert.equal(list.items.length,12)
 const [a,b]=list.items
 const [edit,check]=await Promise.all([send(db,'mutate',{id:p.id,op:'edit',itemId:a.id,version:0,item:{name:'Editado'}}),send(db,'mutate',{id:p.id,op:'check',itemId:b.id,version:0,bought:true})]);assert.equal(edit.status,200);assert.equal(check.status,200)
 const after=await send(db,'lookup',{id:p.id});assert.equal(after.items.find(x=>x.id===a.id).name,'Editado');assert.equal(after.items.find(x=>x.id===b.id).bought,true)
 assert.equal((await send(db,'mutate',{id:p.id,op:'delete',itemId:a.id,version:0})).code,'ITEM_CHANGED')
 const del=await send(db,'mutate',{id:p.id,op:'delete',itemId:a.id,version:1});assert.equal(del.items.length,11)
})
test('validation, CORS and share links',async()=>{
 assert.throws(()=>normalizeShoppingItem({name:' '}));assert.throws(()=>normalizeShoppingItem({name:'A'.repeat(101)}))
 assert.equal((await send(db,'create',{title:'',items:[]})).status,400)
 assert.equal((await send(db,'lookup',{id:'fake'})).status,400)
 assert.equal((await send(db,'create',{title:'x'},'https://wrong.example')).status,403)
 const id=newId();assert.equal(shoppingLink(id,'https://geocam25.github.io/GameQuiz/?x=private#abc'),'https://geocam25.github.io/GameQuiz/?herramienta=compras&lista='+id)
})
test('SQLite persists across DB adapter replacement',async()=>{
 const sql=new DatabaseSync(':memory:');const first=createSQLiteShoppingDB(sql);const p=await send(first,'create',{title:'Persistir',items:[{name:'Café'}]});assert.equal(p.status,201)
 const second=createSQLiteShoppingDB(sql);const q=await send(second,'lookup',{id:p.id,ownerToken:p.ownerToken});assert.equal(q.organizer,true);assert.equal(q.items[0].name,'Café');sql.close()
})
