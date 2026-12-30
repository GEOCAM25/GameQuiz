import {GALLERY_RULES,GALLERY_PICK_MS,GALLERY_DRAW_TIMES,GALLERY_INK_LIMIT,galleryWireValid,galleryHasInk,galleryRandomIndex,galleryShuffle,galleryVoteValid,galleryRank} from './gallery-rules.mjs'
// Stroke format: palette index, brush index, then pairs of 8-bit coordinates.
// An entire drawing fits inside the same 16 KiB action as the other games.
export const LIMIT=GALLERY_INK_LIMIT
export const models=[
 'Gato astronauta','Faro en la costa','Zorro del bosque',
 'Un helado gigante','Robot de fiesta','Castillo en la nube',
 'Rana bajo la lluvia','Pingüino surfista','Búho de noche',
 'Llama con bufanda','Volcán nevado','Ascensor del puerto',
 'Lobo marino','Cactus con lentes','Carpa de circo',
 'Cangrejo feliz','Volantín','Pulpo pirata'
]
export function validArt(lines){
 return galleryWireValid(lines)
}
function legacyStartGallery(room,now){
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
function legacyTickGallery(room,now){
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
function legacyGalleryAction(room,p,a,now){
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
 legacyTickGallery(room,now)
}
function legacyGalleryLeft(room,now){
 const g=room.gallery
 if(!g||!room.phase.startsWith('art-'))return
 if(room.phase==='art-draw')for(const id of Object.keys(g.drawings))if(!room.players.some(p=>p.id===id))delete g.drawings[id]
 legacyTickGallery(room,now)
}
function legacyGalleryPublic(room,id){
 const g=room.gallery
 if(!g||room.phase==='lobby')return null
 const show=room.phase==='art-vote'||room.phase==='results'
 return {roundId:room.rounds[0].id,model:g.model,submitted:!!g.drawings[id],voted:!!g.votes[id],
   sent:Object.keys(g.drawings).length,ballots:Object.keys(g.votes).length,
   art:show?g.order.map(key=>g.drawings[key]):[],own:show?g.order.indexOf(id):-1,
   rank:room.phase==='results'?g.rank:[]}
}

// New rounds use a frozen artist roster. Already-open legacy rounds preserve
// their original wire rules until the next rematch.
export function startGallery(room,now){
 legacyStartGallery(room,now)
 const active=connected(room).map(p=>p.id),roster=Object.fromEntries(room.players.map(p=>[p.id,p.name||'Artista']))
 room.gallery={...room.gallery,rules:GALLERY_RULES,active,roster,drawSeconds:180,artistCount:active.length,voteCount:0,outcome:null,winners:[],startedAt:now}
 room.pause=null;room.pauseUsed=[];room.deadline=room.code==='SOLO'?0:now+GALLERY_PICK_MS
}
function pickV2(room,model,seconds,now){
 const g=room.gallery;g.model=model;g.drawSeconds=GALLERY_DRAW_TIMES.includes(seconds)?seconds:180;room.phase='art-draw';g.drawAt=now;room.deadline=room.code==='SOLO'?0:now+g.drawSeconds*1000
}
function finishV2(room,now){
 const g=room.gallery;if(room.phase==='results')return;
 const result=galleryRank(g.order,g.drawings,g.votes,g.roster,room.players);g.rank=result.rows;g.voteCount=result.ballots;g.outcome=result.outcome;g.winners=result.winners;g.endedAt=now;
 room.phase='results';room.deadline=0;
 for(const p of room.players){const r=g.rank.find(r=>r.id===p.id);p.score=result.contest&&r?Math.round(r.mean*200):0;p.correct=Number(g.winners.includes(p.id));p.streak=0;p.bestStreak=0}
 room.history=[{id:room.rounds[0].id,kind:'galeria',prompt:'Galería',answer:result.contest?g.rank.filter(r=>g.winners.includes(r.id)).map(r=>r.name).join(', '):'Sin concurso válido',explanation:result.contest?'Nota media del grupo':'No hubo suficientes entregas o votos',answers:{}}]
}
function beginVote(room,now){
 const g=room.gallery,artists=g.active.filter(id=>!!g.drawings[id]);g.order=galleryShuffle(artists);g.artistCount=artists.length;
 if(artists.length<2){finishV2(room,now);return}
 room.phase='art-vote';g.voteAt=now;room.deadline=room.code==='SOLO'?0:now+Math.max(120000,artists.length*10000)
}
export function tickGallery(room,now){
 const g=room.gallery;if(!g||g.rules!==GALLERY_RULES)return legacyTickGallery(room,now);
 if(!room.phase.startsWith('art-'))return
 if(room.phase==='art-pick'){
  if(g.active.length<2){finishV2(room,now);return}
  if(room.deadline&&now>=room.deadline)pickV2(room,galleryRandomIndex(models.length),180,now);
  return
 }
 if(room.phase==='art-draw'){
  const all=g.active.every(id=>!!g.drawings[id]),expired=!!room.deadline&&now>=room.deadline;
  if(g.active.length<2||all||expired)beginVote(room,now);return
 }
 if(room.phase==='art-vote'){
  const remaining=g.order.filter(id=>room.players.some(p=>p.id===id));
  if(remaining.every(id=>!!g.votes[id])||remaining.length<2||room.deadline&&now>=room.deadline)finishV2(room,now)
 }
}
export function galleryAction(room,p,a,now){
 const g=room.gallery;if(!g||g.rules!==GALLERY_RULES)return legacyGalleryAction(room,p,a,now)
 if(room.settings.mode!=='galeria'||a.roundId!==room.rounds[0]?.id)throw Error('La ronda ya cambió.')
 // Retries after a lost network response are idempotent; different values
 // cannot replace a previously confirmed drawing or ballot.
 if(a.kind==='draw'&&g.drawings[p.id]&&Array.isArray(a.lines)&&JSON.stringify(a.lines)===JSON.stringify(g.drawings[p.id]))return
 if(a.kind==='vote'&&g.votes[p.id]&&Array.isArray(a.notes)&&JSON.stringify(a.notes)===JSON.stringify(g.votes[p.id]))return
 if(!room.phase.startsWith('art-'))throw Error('La ronda ya cambió.')
 if(room.pause)throw Error('La ronda está pausada.')
 if(room.deadline&&now>=room.deadline){tickGallery(room,now);throw Error('Se acabó el tiempo.')}
 if(room.phase==='art-pick'&&a.kind==='pick'&&p.id===room.hostId&&(a.random===true||Number.isInteger(a.model)&&models[a.model])){
  pickV2(room,a.random===true?galleryRandomIndex(models.length):a.model,a.seconds,now)
 }else if(room.phase==='art-draw'&&a.kind==='draw'&&g.active.includes(p.id)&&!g.drawings[p.id]){
  if(!galleryHasInk(a.lines))throw Error('Tu lienzo está vacío o excede el límite. Dibuja una parte visible.')
  g.drawings[p.id]=a.lines.slice()
 }else if(room.phase==='art-vote'&&a.kind==='vote'&&!g.votes[p.id]){
  if(!galleryVoteValid(g.order,p.id,a.notes))throw Error('Solo los artistas que entregaron dibujo pueden votar. Califica todas las obras menos la tuya.')
  g.votes[p.id]=a.notes.slice()
 }else throw Error('No se puede enviar esa acción. Revisa tu turno.')
 tickGallery(room,now)
}
export function galleryLeft(room,now){
 const g=room.gallery;if(!g||g.rules!==GALLERY_RULES)return legacyGalleryLeft(room,now)
 if(room.phase==='art-pick'||room.phase==='art-draw'){
  const present=new Set(room.players.map(p=>p.id));g.active=g.active.filter(id=>present.has(id));
  for(const id of Object.keys(g.drawings))if(!present.has(id))delete g.drawings[id];
 }
 tickGallery(room,now)
}
export function galleryPublic(room,id){
 const g=room.gallery;if(!g||g.rules!==GALLERY_RULES)return legacyGalleryPublic(room,id);
 if(room.phase==='lobby')return null;
 const show=room.phase==='art-vote'||room.phase==='results',final=room.phase==='results',own=show?g.order.indexOf(id):-1;
 return{rules:GALLERY_RULES,roundId:room.rounds[0].id,model:g.model,submitted:!!g.drawings[id],voted:!!g.votes[id],eligible:show?own>=0:g.active.includes(id),sent:Object.keys(g.drawings).length,artists:show?g.order.length:g.active.length,ballots:Object.keys(g.votes).length,art:show?g.order.map(key=>g.drawings[key]):[],own,drawSeconds:g.drawSeconds,
  rank:final?g.rank:[],outcome:final?g.outcome:null,winners:final?g.winners:[]}
}
