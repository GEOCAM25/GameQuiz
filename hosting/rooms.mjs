import {publicProfile,isReservedProfileName} from './profiles.mjs'
import {verifyRun,racePoint} from '../arcade/race.mjs'
import { createMatch, addPlayer, validSettings, snapshot, tick, playerLeft } from '../arcade/engine.mjs'
import { applyAction } from './actions.mjs'

// A room fits in one row. Writes are conditional on the revision we read, so a
// concurrent answer or join is retried against the newest state, never erased.
const ttl = 90*60*1000
const id = () => crypto.randomUUID()
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = () => [...crypto.getRandomValues(new Uint8Array(5))].map(x=>alphabet[x%32]).join('')
const json = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const fail = (error,status) => json({error},status)
const invalid = () => fail('La sesión terminó. Vuelve a entrar con el código.',401)
const buckets = new Map()
function limited(key,max,span) {
  const now=Date.now()
  if(buckets.size>2000)for(const [k,b] of buckets)if(b.end<now)buckets.delete(k)
  const old=buckets.get(key)
  const b=old?.end>now?old:{end:now+span,n:0}
  buckets.set(key,b)
  return ++b.n>max
}
async function input(request){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return null
  const reader=request.body?.getReader()
  if(!reader)return null
  let size=0,body=''
  const decoder=new TextDecoder()
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    size+=value.length
    if(size>16384){await reader.cancel();return null}
    body+=decoder.decode(value,{stream:true})
  }
  const data=JSON.parse(body+decoder.decode())
  return data&&typeof data==='object'&&!Array.isArray(data)?data:null
}
function join(room,data,now) {
  const player=id(), token=room.code+'.'+id()
  addPlayer(room,{id:player,name:data.name,look:data.look,vehicle:data.vehicle,profilePublic:data.verifiedProfile},now)
  room.sessions[token]=player
  return {token,player}
}
function remove(room,player,now){
  room.players=room.players.filter(p=>p.id!==player)
  for(const key in room.sessions)if(room.sessions[key]===player)delete room.sessions[key]
  if(room.hostId===player)room.hostId=room.players.find(p=>p.connected)?.id||room.players[0]?.id
  playerLeft(room,now)
}
function advance(room,p,now) {
  const stamp=()=>[room.phase,room.rush?.seq,room.blind?.seq,room.ludo?.seq,room.bingo?.seq,room.bach?.seq,room.pool?.seq,room.domino?.seq,room.bowling?.seq,room.football?.seq,room.pause?.by,room.pause?.resumeAt,room.raceTourney?.seq,room.index,Object.keys(room.answers).length,room.hostId].join('-')
  const before=stamp()
  let changed=false
  for(const member of room.players){
    const active=p===member||now-member.lastSeen<26000
    if(member.connected!==active){member.connected=active;changed=true}
  }
  const host=room.players.find(x=>x.id===room.hostId)
  if(host&&!host.connected&&now-host.lastSeen>32000)room.hostId=room.players.find(x=>x.connected)?.id||room.hostId
  tick(room,now)
  return changed||stamp()!==before
}
const changes=result=>Boolean(result.meta?.changes)
const busy=()=>fail('La sala está muy activa. Vuelve a intentarlo en un momento.',409)
export async function roomAPI(request,db,bank,clock=Date.now) {
  const origin=request.headers.get('Origin')
  if(!origin||origin===new URL(request.url).origin)return handleRoom(request,db,bank,clock)
  if(origin!=='https://geocam25.github.io')return fail('Origen no permitido.',403)
  // Only our Pages frontend uses CORS. Room membership still requires
  // a per-player bearer token, never a browser cookie.
  const cors={'Access-Control-Allow-Origin':origin,'Vary':'Origin'}
  if(request.method==='OPTIONS'){
    return new Response(null,{status:204,headers:{...cors,
      'Access-Control-Allow-Methods':'GET, POST',
      'Access-Control-Allow-Headers':'Authorization, Content-Type',
      'Access-Control-Max-Age':'600'}})
  }
  const response=await handleRoom(request,db,bank,clock)
  for(const [key,value] of Object.entries(cors))response.headers.set(key,value)
  return response
}
async function handleRoom(request,db,bank,clock){
  const url=new URL(request.url), route=url.pathname.slice(5)
  if(route==='health')return json({ok:Boolean(db),maxPlayers:30,version:'14.2.11',serverNow:clock()})
  if(!db)return fail('El servicio de salas no está disponible.',503)
  const post=['race','create','join','action'].includes(route)
  if((post&&request.method!=='POST')||(!post&&(route!=='state'||request.method!=='GET')))return fail('Ruta no disponible.',404)
  const ip=request.headers.get('CF-Connecting-IP')||'local'
  if((route==='create'||route==='join')&&limited('join:'+ip,100,60000))return fail('Espera un momento antes de volver a entrar.',429)
  const data=post?await input(request).catch(()=>null):{}
  const receivedAt=clock();
  if(!data)return fail('Solicitud no válida.',400)
  const auth=(request.headers.get('Authorization')||'').replace(/^Bearer /,'')
  const code=route==='join'?String(data.code||'').trim().toUpperCase():auth.split('.')[0]
  try{
    // Never accept a public score or identity directly from the client.
    // The recovery credential is only used to fetch the holder's aggregate, never persisted in a room.
    if(['create','join'].includes(route)){
      const requiresProfile=data.profileCredential!==undefined;
      data.verifiedProfile=typeof data.profileCredential==='string'?await publicProfile(db,data.profileCredential):null;
      delete data.profileCredential;
      if(requiresProfile&&!data.verifiedProfile)return fail('No se pudo verificar tu perfil. Recupera tu cuenta para entrar.',401);
      if(!data.verifiedProfile&&await isReservedProfileName(db,data.name))return json({error:'Ese nombre pertenece a otro perfil. Elige otro nombre o recupera tu cuenta.',code:'NAME_TAKEN'},409);
    }
    if(route==='create'){
      const now=clock()
      await db.prepare('DELETE FROM game_rooms WHERE expires <= ?').bind(now).run()
      for(let i=0;i<4;i++){
        const room=createMatch({code:newCode(),settings:validSettings(data.settings||{}),seed:randomSeed()})
        room.sessions={}
        const {token,player}=join(room,data,now)
        const created=await db.prepare('INSERT OR IGNORE INTO game_rooms (code, revision, expires, payload) VALUES (?, 0, ?, ?)').bind(room.code,now+ttl,JSON.stringify(room)).run()
        if(changes(created))return json({token,poll:true,state:snapshot(room,player,now)},201)
      }
      return busy()
    }
    if(!/^[A-Z2-9]{5}$/.test(code))return route==='join'?fail('Revisa el código de tu sala.',400):invalid()
    if((route==='action'||route==='race')&&limited((data.type==='rush'?'rush:':data.type==='football'?'foot:':'act:')+auth,data.type==='rush'?420:data.type==='football'?230:180,60000))return fail('Demasiadas acciones. Espera un momento.',429)
    for(let retry=0;retry<36;retry++){
      const row=await db.prepare('SELECT revision, payload FROM game_rooms WHERE code = ? AND expires > ?').bind(code,clock()).first()
      if(!row)return route==='join'?fail('No encontramos la sala. Revisa el código.',404):invalid()
      const room=JSON.parse(row.payload),now=clock()
      let token=auth,player=room.sessions[token],left=false
      if(route==='join')({token,player}=join(room,data,now))
      const p=room.players.find(m=>m.id===player)
      if(!p)return invalid()
      // Independent, short-lived progress rows avoid contention on the room.
      // Only a verified finish goes through the transactional scoreboard.
      if(route==='race'){
        const prefix=code+':'+data.roundId+':'
        if(data.spectate===true){
          const q=room.rounds[room.index]
          if(q?.kind!=='race'||q.id!==data.roundId||!['playing','reveal'].includes(room.phase))return fail('La pista está cerrada.',400)
        }else{
          const pos=racePoint(verifyRun(room,p,data,now),p.id)
          await db.prepare('INSERT INTO game_rooms (code, revision, expires, payload) VALUES (?, ?, ?, ?) ON CONFLICT(code) DO UPDATE SET revision=excluded.revision, payload=excluded.payload WHERE excluded.revision>game_rooms.revision').bind(prefix+p.id,pos.f,room.deadline+3000,JSON.stringify(pos)).run()
        }
        const live=await db.prepare('SELECT json_group_array(json(payload)) AS runners FROM game_rooms WHERE code>=? AND code<?').bind(prefix,prefix+'~').first()
        return json({runners:JSON.parse(live.runners)})
      }
      const changed=advance(room,p,now)
      const persist=post||changed||now-p.lastSeen>9000
      if(persist)p.lastSeen=now
      if(route==='action'&&data.type==='profileRefresh'){
        const verified=await publicProfile(db,data.profileCredential);delete data.profileCredential;
        if(!verified||!p.profileId||verified.id!==p.profileId)return fail('No se pudo verificar tu perfil.',403);
        p.profileSummary=verified.summary;
      }else if(route==='action'){
        // A valid skill-game gesture must not expire just because a concurrent
        // participant won the D1 compare-and-swap first. Keep the trusted
        // server receipt time on retries, never the user-provided time.
        // advance() still closes the real deadline, so completed rounds can
        // never be reopened or backdated.
        const skillReceipt=data.type==='rush'&&((data.input?.kind==='move'&&room.rush?.mode==='cross'&&room.rush?.crossRules===3)||(data.input?.kind==='turn'&&room.rush?.mode==='snake-online'&&room.rush?.serpentRules===2)||(data.input?.kind==='vote'&&room.rush?.mode==='vote'&&room.rush?.socialVersion===3)||(data.input?.kind==='pick'&&room.rush?.mode==='odd'&&room.rush?.socialVersion===3)||(data.input?.op==='slice'&&room.rush?.mode==='fruit'&&room.rush?.fruitRules===2)||(data.input?.op==='drop'&&room.rush?.mode==='tower'&&room.rush?.towerRules===2));
        const result=await applyAction(room,p,data,{
          id,clock:skillReceipt?()=>receivedAt:clock,bank,randomSeed,limited:retry?()=>false:limited,
          remove:(room,id)=>remove(room,id,clock())
        })
        left=result==='left'
      }
      if(post||changed)room.version++
      if(persist){
        const stmt=room.players.length?
          db.prepare('UPDATE game_rooms SET revision = revision + 1, expires = ?, payload = ? WHERE code = ? AND revision = ?').bind(now+ttl,JSON.stringify(room),code,row.revision):
          db.prepare('DELETE FROM game_rooms WHERE code = ? AND revision = ?').bind(code,row.revision)
        if(!changes(await stmt.run())){await new Promise(resolve=>setTimeout(resolve,5+Math.random()*40));continue}
      }
      if(left)return json({ok:true})
      const serverNow=clock()
      if(!post&&url.searchParams.get('since')===String(room.version))return json({serverNow})
      return json({poll:true,...(route==='join'?{token}:{}),state:snapshot(room,player,serverNow)})
    }
    return busy()
  }catch(err){
    if(err.message?.match(/D1_|SQLITE|database|SQL error|undefined|not a function/)){
      console.error('Error en el servicio de salas',err.name)
      return fail('No se pudo actualizar la sala. Inténtalo de nuevo.',503)
    }
    return fail(err.message||'No se pudo completar la acción.',err.status||400)
  }
}
