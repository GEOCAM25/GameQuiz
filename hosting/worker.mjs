import {raffleBackupAPI} from './raffle-backup.mjs'
import {lifeHistoryAPI} from './life-history.mjs'
import {shoppingAPI} from './shopping.mjs'
import {eventAPI} from './events.mjs'
import {pollAPI} from './polls.mjs'
import { roomAPI } from './rooms.mjs'
import {profileAPI} from './profiles.mjs'
import {secretSantaAPI} from './secret-santa.mjs'
// The build generates the asset table and preserves the original directory layout.
import { files } from './assets.generated.mjs'
async function asset(path) {
  const data=files[path]
  if(!Array.isArray(data))return new Response('No encontrado',{status:404})
  const [type,compressed,body]=data
  const bytes=Uint8Array.from(atob(body),c=>c.charCodeAt(0))
  const stream=compressed?new Response(bytes).body.pipeThrough(new DecompressionStream('gzip')):bytes
  return new Response(stream,{headers:{
    'Content-Type':type,
    'Cache-Control':path.endsWith('.webp')||path.endsWith('.woff')?'public, max-age=86400':'no-cache',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'
  }})
}
async function bank(category) {
  if(['learn','english'].includes(category))return []
  if(!/^[a-z]{2,20}$/.test(category))throw new Error('Categoría inválida.')
  const r=await asset('/data/'+category+'.json')
  if(!r.ok)throw new Error('La categoría no está disponible.')
  return (await r.json()).questions
}
export default {
  async fetch(request,env) {
    const path=new URL(request.url).pathname
    if(path==='/api/raffle-backup')return raffleBackupAPI(request,env.DB)
    if(path.startsWith('/api/profile/'))return profileAPI(request,env.DB)
    if(path.startsWith('/api/secret-santa/'))return secretSantaAPI(request,env.DB)
    if(path.startsWith('/api/polls/'))return pollAPI(request,env.DB)
    if(path.startsWith('/api/events/'))return eventAPI(request,env.DB)
    if(path.startsWith('/api/shopping/'))return shoppingAPI(request,env.DB)
    if(path==='/api/life-history')return lifeHistoryAPI(request)
    if(path.startsWith('/api/'))return roomAPI(request,env.DB,bank)
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
    if(/^\/(audio|music)\//.test(path)&&env.ASSETS)return env.ASSETS.fetch(request)
    const r=await asset(path==='/'?'/index.html':path)
    if(request.method==='HEAD')return new Response(null,{status:r.status,headers:r.headers})
    return r
  }
}
