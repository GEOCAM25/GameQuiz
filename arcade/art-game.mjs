// Stroke format: palette index, brush index, then pairs of 8-bit coordinates.
// An entire drawing fits inside the same 16 KiB action as the other games.
export const LIMIT=13200
export const models=[
 'Gato astronauta','Faro en la costa','Zorro del bosque',
 'Un helado gigante','Robot de fiesta','Castillo en la nube',
 'Rana bajo la lluvia','Pingüino surfista','Búho de noche',
 'Llama con bufanda','Volcán nevado','Ascensor del puerto',
 'Lobo marino','Cactus con lentes','Carpa de circo',
 'Cangrejo feliz','Volantín','Pulpo pirata'
]
export function validArt(lines){
 return Array.isArray(lines)&&lines.length>0&&lines.length<=220&&JSON.stringify(lines).length<=LIMIT&&
   lines.every(line=>typeof line==='string'&&/^[0-8][0-2](?:[0-9a-f]{4})+$/.test(line))&&lines.some(x=>x[0]!=='8')
}
export function startGallery(room,now){
 if(room.players.filter(p=>p.connected).length<2)throw Error('Se necesitan al menos dos artistas conectados.')
 room.phase='art-pick';room.startedAt=now;room.index=0;room.deadline=0
 room.history=[];room.answers={};room.rounds=[{kind:'galeria',id:'art-'+now,prompt:'Galería de artistas'}]
 room.gallery={model:null,drawings:{},votes:{},order:[],rank:[]}
 for(const p of room.players)p.score=p.correct=p.streak=p.bestStreak=0
}
const connected=room=>room.players.filter(p=>p.connected)
function finish(room){
 const g=room.gallery
 const ranked=g.order.map((id,index)=>{
   const notes=Object.values(g.votes).map(v=>v[index]).filter(Boolean)
   const mean=notes.length?notes.reduce((a,b)=>a+b,0)/notes.length:0
   return {index,id,mean,count:notes.length,name:room.players.find(p=>p.id===id)?.name||'Artista retirado'}
 }).sort((a,b)=>b.mean-a.mean)
 g.rank=ranked
 room.phase='results';room.deadline=0
 for(const p of room.players){
   const entry=ranked.find(x=>x.id===p.id)
   p.score=Math.round((entry?.mean||0)*200)
   p.correct=Number(!!p.score&&entry.mean===ranked[0].mean)
 }
 room.history=[{id:room.rounds[0].id,kind:'galeria',prompt:'Galería',answer:ranked.filter(x=>x.mean&&x.mean===ranked[0].mean).map(x=>x.name).join(', ')||'Sin votación',explanation:'Nota media del grupo',answers:{}}]
}
export function tickGallery(room,now){
 const g=room.gallery
 if(!g||!room.phase.startsWith('art-'))return
 const players=connected(room)
 if(room.players.length<2){g.order=[];finish(room);return}
 if(room.phase==='art-draw'){
   const artists=room.players.filter(p=>g.drawings[p.id])
   if(artists.length>=2&&(artists.length===room.players.length||room.deadline&&now>=room.deadline)){
     const order=artists.map(p=>p.id)
     for(let i=order.length-1;i>0;i--){
       const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]
     }
     g.order=order;room.phase='art-vote';room.deadline=room.code==='SOLO'?0:now+Math.max(120000,order.length*10000)
   }else if(room.deadline&&now>=room.deadline){finish(room);return}
 }
 if(room.phase==='art-vote'&&((players.length&&players.every(p=>g.votes[p.id])&&Object.keys(g.votes).length>=2)||room.players.every(p=>g.votes[p.id])||room.deadline&&now>=room.deadline))finish(room)
}
export function galleryAction(room,p,a,now){
 const g=room.gallery
 if(!g||room.settings.mode!=='galeria'||a.roundId!==room.rounds[0]?.id||!room.phase.startsWith('art-'))throw Error('La ronda ya cambió.')
 if(room.deadline&&now>=room.deadline)throw Error('Se acabó el tiempo.')
 if(room.phase==='art-pick'&&a.kind==='pick'&&p.id===room.hostId&&Number.isInteger(a.model)&&models[a.model]){
   const seconds=[90,180,300].includes(a.seconds)?a.seconds:180
   g.model=a.model;room.phase='art-draw';room.deadline=room.code==='SOLO'?0:now+seconds*1000
 }else if(room.phase==='art-draw'&&a.kind==='draw'&&!g.drawings[p.id]&&validArt(a.lines)){
   g.drawings[p.id]=a.lines.slice()
 }else if(room.phase==='art-vote'&&a.kind==='vote'&&!g.votes[p.id]){
   if(!Array.isArray(a.notes)||a.notes.length!==g.order.length||!g.order.every((id,i)=>id===p.id?a.notes[i]===0:Number.isInteger(a.notes[i])&&a.notes[i]>=1&&a.notes[i]<=5))throw Error('Califica todas las obras menos la tuya.')
   g.votes[p.id]=a.notes.slice()
 }else throw Error('No se puede enviar esa acción. Revisa tu turno.')
 tickGallery(room,now)
}
export function galleryLeft(room,now){
 const g=room.gallery
 if(!g||!room.phase.startsWith('art-'))return
 if(room.phase==='art-draw')for(const id of Object.keys(g.drawings))if(!room.players.some(p=>p.id===id))delete g.drawings[id]
 tickGallery(room,now)
}
export function galleryPublic(room,id){
 const g=room.gallery
 if(!g||room.phase==='lobby')return null
 const show=room.phase==='art-vote'||room.phase==='results'
 return {roundId:room.rounds[0].id,model:g.model,submitted:!!g.drawings[id],voted:!!g.votes[id],
   sent:Object.keys(g.drawings).length,ballots:Object.keys(g.votes).length,
   art:show?g.order.map(key=>g.drawings[key]):[],own:show?g.order.indexOf(id):-1,
   rank:room.phase==='results'?g.rank:[]}
}
