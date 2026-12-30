const schema='CREATE TABLE IF NOT EXISTS game_shopping_lists (id TEXT PRIMARY KEY NOT NULL, revision INTEGER NOT NULL, created_at INTEGER NOT NULL, payload TEXT NOT NULL)'
const selectSQL='SELECT id, revision, payload FROM game_shopping_lists WHERE id = ?'
const insertSQL='INSERT OR IGNORE INTO game_shopping_lists (id, revision, created_at, payload) VALUES (?, 0, ?, ?)'
const updateSQL='UPDATE game_shopping_lists SET revision = revision + 1, payload = ? WHERE id = ? AND revision = ?'
const ready=new WeakSet(), buckets=new Map()
const validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const validToken=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('')
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)))
const hash=async(id,token)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+':shopping-owner:'+token))))
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
const fail=(error,status,code)=>json({error,...(code?{code}:{})},status)
const changes=r=>Number(r?.meta?.changes||0)
const MAX_ITEMS=200
function limited(key,max,now){
 if(buckets.size>4000){for(const [k,v]of buckets)if(v.end<=now)buckets.delete(k);while(buckets.size>8000)buckets.delete(buckets.keys().next().value)}
 const old=buckets.get(key),b=old&&old.end>now?old:{count:0,end:now+60000};buckets.set(key,b);return ++b.count>max
}
function field(value,max,label,required=false){
 if(value==null&&!required)return ''
 if(typeof value!=='string')throw Error(label+' inválido.')
 const s=value.trim();if((required&&!s)||s.length>max||/[\u0000-\u001f\u007f]/.test(s))throw Error(label+' debe tener '+(required?'1 a ':'hasta ')+max+' caracteres.')
 return s
}
export function normalizeShoppingItem(x){
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Producto inválido.')
 return {name:field(x.name,100,'El nombre',true),quantity:field(x.quantity,20,'La cantidad'),unit:field(x.unit,24,'La unidad'),category:field(x.category,40,'La categoría')}
}
async function body(request){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))throw Error('Envía datos JSON válidos.')
 const reader=request.body?.getReader();if(!reader)throw Error('Solicitud inválida.')
 const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,value=''
 for(;;){const {done,value:chunk}=await reader.read();if(done)break;size+=chunk.length;if(size>32768){await reader.cancel();throw Error('Solicitud demasiado grande.')}value+=decoder.decode(chunk,{stream:true})}
 const data=JSON.parse(value+decoder.decode());if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Solicitud inválida.');return data
}
async function init(db){if(!ready.has(db)){await db.prepare(schema).run();ready.add(db)}}
async function record(db,id){const row=await db.prepare(selectSQL).bind(id).first();return row?{id,revision:Number(row.revision),list:JSON.parse(row.payload)}:null}
function view(r,ownerHash){const p=r.list;return {id:r.id,revision:r.revision,title:p.title,closed:p.closed,organizer:!!ownerHash&&ownerHash===p.ownerHash,items:p.items.map(({id,name,quantity,unit,category,bought,version})=>({id,name,quantity,unit,category,bought,version}))}}
async function create(db,data,clock){
 let title,items
 try{title=field(data.title,100,'El título',true);if(data.items!=null&&(!Array.isArray(data.items)||data.items.length>50))throw Error('Añade hasta 50 productos iniciales.');items=(data.items||[]).map(x=>({...normalizeShoppingItem(x),id:random(16),bought:false,version:0}))}catch(e){return fail(e.message,400)}
 for(let i=0;i<3;i++){const id=random(16),ownerToken=random(32),ownerHash=await hash(id,ownerToken),list={title,items,ownerHash,closed:false}
 if(changes(await db.prepare(insertSQL).bind(id,clock(),JSON.stringify(list)).run()))return json({...view({id,revision:0,list},ownerHash),ownerToken},201)}
 return fail('No pudimos crear la lista.',503)
}
async function handle(request,db,clock){
 const path=new URL(request.url).pathname,action=path.split('/').pop()
 if(!['/api/shopping/create','/api/shopping/lookup','/api/shopping/mutate','/api/shopping/status'].includes(path))return fail('Herramienta no encontrada.',404)
 if(request.method!=='POST')return fail('Método no permitido.',405)
 if(!db)return fail('La lista necesita conexión con el servidor.',503)
 let data;try{data=await body(request)}catch(e){return fail(e instanceof SyntaxError?'Solicitud inválida.':e.message,400)}
 const now=clock(),ip=request.headers.get('CF-Connecting-IP')||'local'
 if(limited('all:'+ip,300,now))return fail('Demasiadas solicitudes. Espera un momento.',429)
 if(action==='create'){if(limited('create:'+ip,10,now))return fail('Espera antes de crear otra lista.',429);await init(db);return create(db,data,clock)}
 if(!validId(data.id))return fail('El enlace no es válido.',400)
 if(limited('list:'+ip+':'+data.id,180,now))return fail('Espera un momento y vuelve a intentar.',429)
 await init(db);let r=await record(db,data.id)
 if(!r)return fail('No encontramos la lista. Revisa el enlace.',404)
 const ownerHash=validToken(data.ownerToken)?await hash(data.id,data.ownerToken):null
 if(action==='lookup')return json(view(r,ownerHash))
 let clean,addedId
 if(action==='status'){
  if(!ownerHash||ownerHash!==r.list.ownerHash)return fail('Solo el organizador puede cambiar el estado.',403)
  if(typeof data.closed!=='boolean')return fail('Estado inválido.',400)
 }else{
  if(!['add','edit','check','delete'].includes(data.op))return fail('Acción inválida.',400)
  if(!validId(data.itemId))return fail('Producto inválido.',400)
  if(data.op==='add'){addedId=data.itemId;try{clean=normalizeShoppingItem(data.item)}catch(e){return fail(e.message,400)}}
  else{
   if(!Number.isInteger(data.version)||data.version<0)return fail('Versión de producto inválida.',400)
   if(data.op==='edit')try{clean=normalizeShoppingItem(data.item)}catch(e){return fail(e.message,400)}
   if(data.op==='check'&&typeof data.bought!=='boolean')return fail('Estado inválido.',400)
  }
 }
 for(let i=0;i<64;i++){
  if(action==='status')r.list.closed=data.closed
  else{
   if(r.list.closed)return fail('La lista está cerrada.',409,'LIST_CLOSED')
   const at=r.list.items.findIndex(x=>x.id===data.itemId),item=r.list.items[at]
   if(data.op==='add'){
    if(item)return json(view(r,ownerHash)) // retry is idempotent
    if(r.list.items.length>=MAX_ITEMS)return fail('La lista alcanzó su límite de 200 productos.',409)
    r.list.items.push({...clean,id:addedId,bought:false,version:0})
   }else{
    if(!item){if(data.op==='delete')return json(view(r,ownerHash));return fail('El producto ya no está en la lista.',409,'ITEM_CHANGED')}
    if(item.version!==data.version){if(data.op==='check'&&item.bought===data.bought)return json(view(r,ownerHash));return fail('Otra persona cambió este producto. Actualiza y vuelve a intentar.',409,'ITEM_CHANGED')}
    if(data.op==='edit')r.list.items[at]={...item,...clean,version:item.version+1}
    else if(data.op==='check'){item.bought=data.bought;item.version++}
    else r.list.items.splice(at,1)
   }
  }
  if(changes(await db.prepare(updateSQL).bind(JSON.stringify(r.list),data.id,r.revision).run())){r.revision++;return json(view(r,ownerHash))}
  r=await record(db,data.id);if(!r)return fail('No encontramos la lista.',404)
 }
 return fail('Hay muchas actualizaciones a la vez. Vuelve a intentar.',409)
}
export async function shoppingAPI(request,db,clock=Date.now){
 const origin=request.headers.get('Origin'),same=new URL(request.url).origin
 if(origin&&origin!==same&&origin!=='https://geocam25.github.io')return fail('Origen no permitido.',403)
 let response
 if(request.method==='OPTIONS')response=new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Cache-Control':'no-store'}})
 else try{response=await handle(request,db,clock)}catch{response=fail('El servidor de listas no está disponible. Vuelve a intentar.',503)}
 if(origin&&origin!==same){response.headers.set('Access-Control-Allow-Origin',origin);response.headers.set('Vary','Origin')}
 return response
}
export function createMemoryShoppingDB(){
 const records=new Map()
 return {prepare(query){
 const bind=(...args)=>({first:()=>{if(query!==selectSQL)throw Error('Query desconocida');const r=records.get(args[0]);return r?{...r}:null},run:()=>{
 if(query===schema)return {meta:{changes:0}}
 if(query===insertSQL){const [id,created_at,payload]=args;if(records.has(id))return {meta:{changes:0}};records.set(id,{id,created_at,revision:0,payload});return {meta:{changes:1}}}
 if(query===updateSQL){const [payload,id,revision]=args,r=records.get(id);if(!r||r.revision!==revision)return {meta:{changes:0}};records.set(id,{...r,payload,revision:revision+1});return {meta:{changes:1}}}
 throw Error('Query desconocida')
 }});return {bind,run:()=>bind().run()}
 }}
}
export function createSQLiteShoppingDB(sql){
 sql.exec(schema)
 return {prepare(query){const stmt=sql.prepare(query),bind=(...args)=>({first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})});return {bind,run:()=>bind().run()}}}
}
