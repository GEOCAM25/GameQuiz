import {raffleBackupAPI} from './hosting/raffle-backup.mjs';
import {lifeHistoryAPI} from './hosting/life-history.mjs';
import {shoppingAPI,createMemoryShoppingDB,createSQLiteShoppingDB} from './hosting/shopping.mjs';
import {eventAPI,createMemoryEventDB,createSQLiteEventDB} from './hosting/events.mjs';
import {pollAPI,createMemoryPollDB,createSQLitePollDB} from './hosting/polls.mjs';
// Game Quiz 3 · one authoritative process · Node.js 22 or newer · no runtime dependencies.
import http from 'node:http';
import {randomBytes,randomInt} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {networkInterfaces} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {secretSantaAPI,createMemorySecretSantaDB,createSQLiteSecretSantaDB} from './hosting/secret-santa.mjs';
import {profileAPI,publicProfile,isReservedProfileName,createMemoryProfileDB,createSQLiteProfileDB} from './hosting/profiles.mjs';
import {applyAction} from './hosting/actions.mjs';
import {createMatch,addPlayer,tick,snapshot,validSettings,playerLeft} from './arcade/engine.mjs';
import {verifyRun,racePoint} from './arcade/race.mjs'
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const MIME={'.webp':'image/webp','.woff':'font/woff','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.wav':'audio/wav','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.txt':'text/plain; charset=utf-8'};
const publicAttributions=new Set(['/arcade/vendor/PDF-LIB-LICENSE.txt','/arcade/media/OFL.txt','/arcade/reference/photos/credits.txt']);
const id=()=>randomBytes(24).toString('base64url');
const codes='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from({length:5},()=>codes[randomInt(codes.length)]).join('');
export function createGameServer({clock=Date.now,maxRooms=100,profileDB=createSQLiteProfileDB(new DatabaseSync(':memory:')),secretSantaDB=createMemorySecretSantaDB(),shoppingDB=createMemoryShoppingDB(),eventDB=createMemoryEventDB(),pollDB=createMemoryPollDB()}={}){
 const rooms=new Map(),sessions=new Map(),limits=new Map(),banks=new Map();
 function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
 function limited(key,max,span){const n=clock(),l=limits.get(key)||{n:0,t:n};if(n-l.t>span){l.t=n;l.n=0;}l.n++;limits.set(key,l);return l.n>max;}
 async function body(req){let b='';for await(const chunk of req){b+=chunk;if(Buffer.byteLength(b)>16384)throw new Error('La solicitud es demasiado grande.');}try{return JSON.parse(b||'{}');}catch{throw new Error('Solicitud inválida.');}}
 function getSession(req){const token=(req.headers.authorization||'').replace(/^Bearer /,'');const s=sessions.get(token);if(!s)throw Object.assign(new Error('La sesión terminó. Vuelve a entrar con el código.'),{status:401});const room=rooms.get(s.code);const p=room?.players.find(p=>p.id===s.playerId);if(!p)throw Object.assign(new Error('La sala ya no está disponible.'),{status:401});p.lastSeen=clock();if(!p.connected){p.connected=true;send(room);}return {...s,token,room,p};}
 function send(room){room.version++;room.updatedAt=clock();for(const s of sessions.values())if(s.code===room.code&&s.stream&&!s.stream.destroyed){if(s.stream.writableLength>262144){s.stream.destroy();continue;}s.stream.write(`event: state\ndata: ${JSON.stringify(snapshot(room,s.playerId,clock()))}\n\n`);}}
 async function bank(category){if(['learn','english'].includes(category))return [];if(!/^[a-z]{2,20}$/.test(category))throw new Error('Categoría inválida.');if(!banks.has(category)){try{banks.set(category,JSON.parse(await readFile(path.join(ROOT,'data',category+'.json'),'utf8')).questions||[]);}catch{throw new Error('No se pudo cargar esa categoría.');}}return banks.get(category);}
 function join(room,data){const token=id(),playerId=id();addPlayer(room,{id:playerId,name:data.name,avatar:data.avatar,look:data.look,vehicle:data.vehicle,profilePublic:data.verifiedProfile},clock());sessions.set(token,{code:room.code,playerId,stream:null});send(room);return {token,state:snapshot(room,playerId,clock())};}
 function remove(room,playerId){room.players=room.players.filter(p=>p.id!==playerId);for(const [token,s]of sessions)if(s.code===room.code&&s.playerId===playerId){s.stream?.end('event: ended\ndata: {}\n\n');sessions.delete(token);}if(room.hostId===playerId)room.hostId=room.players.find(p=>p.connected)?.id||room.players[0]?.id||null;if(!room.players.length){rooms.delete(room.code);return;}playerLeft(room,clock());send(room);}
 const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  try{
   const url=new URL(req.url,'http://localhost'),route=url.pathname;
   if(route==='/api/life-history'){
     const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
     const request=new Request('http://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers});
     const out=await lifeHistoryAPI(request);res.writeHead(out.status,Object.fromEntries(out.headers));return res.end(Buffer.from(await out.arrayBuffer()));
   }
   if(route==='/api/raffle-backup'){
     const parts=[];let size=0;
     for await(const chunk of req){size+=chunk.length;if(size>512*1024)return json(res,413,{error:'Solicitud demasiado grande.'});parts.push(chunk);}
     const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
     const request=new Request('http://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(parts)})});
     const out=await raffleBackupAPI(request,profileDB,clock);res.writeHead(out.status,Object.fromEntries(out.headers));return res.end(Buffer.from(await out.arrayBuffer()));
   }
   if(route.startsWith('/api/')){
    if(route.startsWith('/api/polls/')){
      const parts=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>16384)return json(res,413,{error:'Solicitud demasiado grande.'});parts.push(chunk);}
      const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
      // Do not trust caller-provided proxy headers on the standalone Node server.
      headers.set('CF-Connecting-IP',req.socket.remoteAddress||'local');
      const request=new Request('http://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(parts)})});
      const out=await pollAPI(request,pollDB,clock);res.writeHead(out.status,Object.fromEntries(out.headers));return res.end(Buffer.from(await out.arrayBuffer()));
    }
    if(route.startsWith('/api/events/')){
      const parts=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>16384)return json(res,413,{error:'Solicitud demasiado grande.'});parts.push(chunk);}
      const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
      // Do not trust caller-provided proxy headers on the standalone Node server.
      headers.set('CF-Connecting-IP',req.socket.remoteAddress||'local');
      const request=new Request('http://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(parts)})});
      const out=await eventAPI(request,eventDB,clock);res.writeHead(out.status,Object.fromEntries(out.headers));return res.end(Buffer.from(await out.arrayBuffer()));
    }
    if(route.startsWith('/api/shopping/')){
      const parts=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>32768)return json(res,413,{error:'Solicitud demasiado grande.'});parts.push(chunk);}
      const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
      // Do not trust caller-provided proxy headers on the standalone Node server.
      headers.set('CF-Connecting-IP',req.socket.remoteAddress||'local');
      const request=new Request('http://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(parts)})});
      const out=await shoppingAPI(request,shoppingDB,clock);res.writeHead(out.status,Object.fromEntries(out.headers));return res.end(Buffer.from(await out.arrayBuffer()));
    }
    if(route.startsWith('/api/secret-santa/')){
      const parts=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>16384)return json(res,413,{error:'Solicitud demasiado grande.'});parts.push(chunk);}
      const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
      // Do not trust caller-provided proxy headers on the standalone Node server.
      headers.set('CF-Connecting-IP',req.socket.remoteAddress||'local');
      const request=new Request('http://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(parts)})});
      const out=await secretSantaAPI(request,secretSantaDB,clock);res.writeHead(out.status,Object.fromEntries(out.headers));return res.end(Buffer.from(await out.arrayBuffer()));
    }
    if(route.startsWith('/api/profile/')){
      const parts=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>1536*1024)return json(res,413,{error:'Solicitud demasiado grande.'});parts.push(chunk);}
      const headers=new Headers();for(const [key,value] of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(', '):value);
      const request=new Request('http://'+(req.headers.host||'localhost')+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(parts)})});
      const out=await profileAPI(request,profileDB,clock);res.writeHead(out.status,Object.fromEntries(out.headers));return res.end(Buffer.from(await out.arrayBuffer()));
    }
    const origin=req.headers.origin;
    if(origin&&new URL(origin).host!==req.headers.host)return json(res,403,{error:'Origen no permitido.'});
    if(route==='/api/health'&&req.method==='GET')return json(res,200,{ok:true,version:'14.2.10',maxPlayers:30,serverNow:clock()});
    const ip=req.socket.remoteAddress;
    if(limited(ip,10000,60000))return json(res,429,{error:'Demasiadas solicitudes. Espera un momento.'});
    if(['/api/create','/api/join'].includes(route)&&req.method==='POST'){
     if(limited('join:'+ip,80,60000))return json(res,429,{error:'Espera un momento antes de volver a entrar.'});
     const data=await body(req);
     const requiresProfile=data.profileCredential!==undefined;
     data.verifiedProfile=typeof data.profileCredential==='string'?await publicProfile(profileDB,data.profileCredential):null;delete data.profileCredential;
     if(requiresProfile&&!data.verifiedProfile)return json(res,401,{error:'No se pudo verificar tu perfil. Recupera tu cuenta para entrar.'});
     if(!data.verifiedProfile&&await isReservedProfileName(profileDB,data.name))return json(res,409,{error:'Ese nombre pertenece a otro perfil. Elige otro nombre o recupera tu cuenta.',code:'NAME_TAKEN'});
     if(route==='/api/create'){
      if(rooms.size>=maxRooms)return json(res,503,{error:'Todas las salas están ocupadas. Intenta más tarde.'});
      let code;do{code=newCode();}while(rooms.has(code));
      const room=createMatch({code,seed:randomInt(0x7fffffff),settings:validSettings(data.settings)});
      const result=join(room,data);rooms.set(code,room);return json(res,201,result);
     }
     const room=rooms.get(String(data.code||'').trim().toUpperCase());
     if(!room)return json(res,404,{error:'No encontramos esa sala. Revisa el código.'});
     return json(res,200,join(room,data));
    }
    const s=getSession(req),{room,p}=s;
    if(route==='/api/race'&&req.method==='POST'){
      if(limited('run:'+s.token,200,60000))return json(res,429,{error:'Reduce la frecuencia.'});
      const a=await body(req)
      if(a.spectate===true){
       const q=room.rounds[room.index];if(q?.kind!=='race'||q.id!==a.roundId||!['playing','reveal'].includes(room.phase))throw Error('La pista está cerrada.')
       return json(res,200,{runners:room.positions?.roundId===a.roundId?Object.values(room.positions.players):[]})
      }
      const pos=racePoint(verifyRun(room,p,a,clock()),p.id)
      if(room.positions?.roundId!==a.roundId)room.positions={roundId:a.roundId,players:{}}
      room.positions.players[p.id]=pos
      return json(res,200,{runners:Object.values(room.positions.players)})
    }
    if(route==='/api/ping'&&req.method==='GET')return json(res,200,{ok:true,serverNow:clock()});
    if(route==='/api/state'&&req.method==='GET'){return json(res,200,{state:snapshot(room,p.id,clock())});}
    if(route==='/api/events'&&req.method==='GET'){
     const old=sessions.get(s.token);if(old.stream)old.stream.end('event: replaced\ndata: {}\n\n');old.stream=res;
     res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.flushHeaders();
     p.connected=true;p.lastSeen=clock();send(room);
     req.on('close',()=>{if(old.stream===res){old.stream=null;p.lastSeen=clock();}});return;
    }
    if(route==='/api/action'&&req.method==='POST'){
     const a=await body(req);
     if(limited((a.type==='rush'?'rush:':a.type==='football'?'foot:':'act:')+s.token,a.type==='rush'?420:a.type==='football'?230:180,60000))return json(res,429,{error:'Demasiadas acciones. Espera un momento.'});
     if(a.type==='profileRefresh'){
      const verified=await publicProfile(profileDB,a.profileCredential);delete a.profileCredential;
      if(!verified||!p.profileId||verified.id!==p.profileId)return json(res,403,{error:'No se pudo verificar tu perfil.'});
      p.profileSummary=verified.summary;send(room);return json(res,200,{state:snapshot(room,p.id,clock())});
     }
     const status=await applyAction(room,p,a,{clock,id,limited,remove,randomSeed:()=>randomInt(0x7fffffff),bank});
     if(status==='left')return json(res,200,{ok:true});
     send(room);return json(res,200,{state:snapshot(room,p.id,clock())});
    }
    return json(res,404,{error:'Acción no disponible.'});
   }
   if(!['GET','HEAD'].includes(req.method))return json(res,405,{error:'Método no permitido.'});
   let pathname;try{pathname=decodeURIComponent(route);}catch{return json(res,400,{error:'Ruta inválida.'});}
   // Only public assets, never server source, SQL, tests, credentials, backups or arbitrary files.
   if(pathname.includes('\0')||pathname.split('/').some(s=>s.startsWith('.')||s==='..'))return json(res,404,{error:'No encontrado.'});
   const publicRoot=['/','/index.html','/classic.html','/invitacion.html','/amigo-secreto.html','/texto-qr.html','/manifest.json','/sw.js'];
   if(!publicRoot.includes(pathname)&&!/^\/(arcade|js|css|icons|data|audio|music)\//.test(pathname))return json(res,404,{error:'No encontrado.'});
   const file=path.resolve(ROOT,'.'+(pathname==='/'?'/index.html':pathname));
   if(!file.startsWith(ROOT+path.sep))return json(res,404,{error:'No encontrado.'});
   const ext=path.extname(file);if(!MIME[ext]||ext==='.txt'&&!publicAttributions.has(pathname))return json(res,404,{error:'No encontrado.'});
   const st=await stat(file);if(!st.isFile())return json(res,404,{error:'No encontrado.'});
   if(ext==='.mp3'&&req.headers.range){
     const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
     const start=Number(range?.[1]),end=Math.min(st.size-1,range?.[2]?Number(range[2]):st.size-1)
     if(!range||start>end||start>=st.size){res.writeHead(416,{'Content-Range':'bytes */'+st.size});res.end();return}
     res.writeHead(206,{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+st.size,'Content-Length':end-start+1})
     if(req.method==='HEAD')res.end();else res.end((await readFile(file)).subarray(start,end+1))
     return
   }
   if(ext==='.mp3')res.setHeader('Accept-Ranges','bytes')
   res.writeHead(200,{'Content-Type':MIME[ext],'Cache-Control':'no-cache','Content-Length':st.size});
   if(req.method==='HEAD')res.end();else res.end(await readFile(file));
  }catch(e){if(res.headersSent){res.end();return;}json(res,e.code==='ENOENT'?404:(e.status||400),{error:e.code==='ENOENT'?'No encontrado.':e.message||'No se pudo completar la acción.'});}
 });
 const interval=setInterval(()=>{
  const now=clock();for(const room of rooms.values()){
   const before=room.phase+':'+room.index+':'+room.rush?.seq+':'+room.blind?.seq+':'+room.ludo?.seq+':'+room.bingo?.seq+':'+room.bach?.seq+':'+room.pool?.seq+':'+room.domino?.seq+':'+room.bowling?.seq+':'+room.football?.seq+':'+room.pause?.by+':'+room.pause?.resumeAt+':'+room.raceTourney?.seq+':'+Object.keys(room.answers).length;tick(room,now);let changed=before!==room.phase+':'+room.index+':'+room.rush?.seq+':'+room.blind?.seq+':'+room.ludo?.seq+':'+room.bingo?.seq+':'+room.bach?.seq+':'+room.pool?.seq+':'+room.domino?.seq+':'+room.bowling?.seq+':'+room.football?.seq+':'+room.pause?.by+':'+room.pause?.resumeAt+':'+room.raceTourney?.seq+':'+Object.keys(room.answers).length;
   for(const p of room.players){if(p.connected&&now-p.lastSeen>12000){p.connected=false;changed=true;}}
   const host=room.players.find(p=>p.id===room.hostId);
   if(host&&!host.connected&&now-host.lastSeen>18000){const next=room.players.find(p=>p.connected);if(next){room.hostId=next.id;changed=true;}}
   if(!room.pause&&room.phase==='playing'&&room.rounds[room.index]?.studyMs){const end=room.startedAt+room.rounds[room.index].studyMs;if(now>=end&&!room.studyEnded){room.studyEnded=true;changed=true;}}
   if(room.phase==='countdown')room.studyEnded=false;
   if(changed)send(room);
   if(now-room.updatedAt>6*3600000||(!room.players.some(p=>p.connected)&&now-room.updatedAt>30*60000)){
    for(const [token,s]of sessions)if(s.code===room.code){s.stream?.end('event: ended\ndata: {}\n\n');sessions.delete(token);}rooms.delete(room.code);
   }
  }
 },200);interval.unref();
 const pulse=setInterval(()=>{for(const s of sessions.values())s.stream?.write(': heartbeat\n\n');for(const [k,l]of limits)if(clock()-l.t>120000)limits.delete(k);},10000);pulse.unref();
 server.on('close',()=>{clearInterval(interval);clearInterval(pulse);});
 return {server,rooms,sessions,close:async()=>{clearInterval(interval);clearInterval(pulse);for(const s of sessions.values())s.stream?.end();server.closeAllConnections();await new Promise(r=>server.close(r));}};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT)||3000;const profileSQL=new DatabaseSync(process.env.GAMEQUIZ_PROFILES_DB||path.join(ROOT,'.gamequiz-profiles.sqlite'));const {server}=createGameServer({profileDB:createSQLiteProfileDB(profileSQL),secretSantaDB:createSQLiteSecretSantaDB(profileSQL),shoppingDB:createSQLiteShoppingDB(profileSQL),eventDB:createSQLiteEventDB(profileSQL),pollDB:createSQLitePollDB(profileSQL)});
 server.on('close',()=>profileSQL.close());
 server.listen(port,'0.0.0.0',()=>{
  console.log(`\n  GAME QUIZ 5 · listo para jugar\n  En este equipo: http://localhost:${port}\n`);
  try { for(const list of Object.values(networkInterfaces()))for(const a of list||[])if(a.family==='IPv4'&&!a.internal)console.log(`  Otros dispositivos en tu Wi-Fi: http://${a.address}:${port}`); } catch { console.log('  Comparte la IP local de este equipo para jugar en la misma red.'); }
  console.log('\n  Mantén esta ventana abierta durante la partida. Ctrl+C para cerrar.\n');
 });
 server.on('error',e=>{console.error(e.code==='EADDRINUSE'?`El puerto ${port} está ocupado. Cierra el otro juego o usa PORT=3001.`:e.message);process.exitCode=1;});
}
