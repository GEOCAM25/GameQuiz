import {normalizeWikiFeed,validLifeDay} from '../arcade/life-data.mjs'
const cache=new Map(),pending=new Map(),TTL=12*3600*1000,maxBytes=6*1024*1024
const json=(data,status=200,cacheControl='no-store')=>Response.json(data,{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':cacheControl,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
async function boundedJson(response){
 const advertised=Number(response.headers.get('Content-Length')||0)
 if(advertised>maxBytes)throw Error('Feed too large')
 const reader=response.body?.getReader();if(!reader)throw Error('No feed')
 const decoder=new TextDecoder('utf-8',{fatal:true});let total=0,chunks=[]
 for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>maxBytes){await reader.cancel();throw Error('Feed too large')}chunks.push(decoder.decode(value,{stream:true}))}
 chunks.push(decoder.decode());return JSON.parse(chunks.join(''))
}
async function loadFeed(lang,month,day,fetcher){
 const path='/api/rest_v1/feed/onthisday/all/'+String(month).padStart(2,'0')+'/'+String(day).padStart(2,'0')
 const url='https://'+lang+'.wikipedia.org'+path
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),10000)
 try{
  const response=await fetcher(url,{signal:c.signal,redirect:'error',headers:{Accept:'application/json','User-Agent':'GameQuiz-LifeHistory/1.0 (https://geocam25.github.io/GameQuiz/)','Api-User-Agent':'GameQuiz-LifeHistory/1.0 (https://geocam25.github.io/GameQuiz/)'}})
  if(!response.ok)return null
  return normalizeWikiFeed(await boundedJson(response),month,day,lang)
 }catch{return null}finally{clearTimeout(timer)}
}
async function getFeeds(month,day,fetcher){
 const key=month+'/'+day,now=Date.now(),saved=cache.get(key)
 if(saved&&saved.until>now)return saved.feeds
 if(pending.has(key))return pending.get(key)
 if(pending.size>=2)return [] // Limit concurrent heavy upstream feeds per Worker isolate.
 const task=Promise.all(['es','en'].map(lang=>loadFeed(lang,month,day,fetcher))).then(results=>{
  const feeds=results.filter(Boolean);if(feeds.length){if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(key,{feeds,until:now+(feeds.length===2?TTL:600000)})}
  return feeds
 }).finally(()=>pending.delete(key))
 pending.set(key,task);return task
}
export async function lifeHistoryAPI(request,fetcher=globalThis.fetch){
 const url=new URL(request.url),origin=request.headers.get('Origin'),cors=origin==='https://geocam25.github.io'
 if(origin&&origin!==url.origin&&!cors)return json({error:'Origen no permitido'},403)
 const finish=response=>{if(cors){response.headers.set('Access-Control-Allow-Origin',origin);response.headers.set('Vary','Origin')}return response}
 if(request.method==='OPTIONS')return finish(new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Accept','Access-Control-Max-Age':'600'}}))
 if(request.method!=='GET')return finish(json({error:'Método no permitido'},405))
 if(url.pathname!=='/api/life-history')return finish(json({error:'Ruta no encontrada'},404))
 const query=url.searchParams,months=query.getAll('month'),days=query.getAll('day')
 if([...query.keys()].some(k=>!['month','day'].includes(k))||months.length!==1||days.length!==1||!/^\d{1,2}$/.test(months[0])||!/^\d{1,2}$/.test(days[0]))return finish(json({error:'Solo se admite mes y día'},400))
 const month=Number(months[0]),day=Number(days[0])
 if(!validLifeDay(month,day))return finish(json({error:'Fecha inválida'},400))
 try{const feeds=await getFeeds(month,day,fetcher);return finish(feeds.length?json({feeds},200,'public, max-age=600'):json({error:'Fuentes no disponibles',feeds:[]},503))}
 catch{return finish(json({error:'Fuentes no disponibles',feeds:[]},503))}
}
