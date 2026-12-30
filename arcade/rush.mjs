import {onlinePair,pairTick,pairInput,pairPublic} from './serpent.mjs'
import {RUSH_GAMES,isRush,rushLimit} from './rush-meta.mjs'
import {createArena,tickArena,actionArena,publicArena} from './rush-arena.mjs'
import {createSkill,tickSkill,actionSkill,publicSkill} from './rush-skill.mjs'
import {createSocial,tickSocial,actionSocial,publicSocial} from './rush-social.mjs'
import {createCross,tickCross,actionCross,publicCross} from './rush-cross.mjs'

const families={
 serpent:[onlinePair,pairTick,pairInput,pairPublic],
 arena:[createArena,tickArena,actionArena,publicArena],
 skill:[createSkill,tickSkill,actionSkill,publicSkill],
 social:[createSocial,tickSocial,actionSocial,publicSocial],
 cross:[createCross,tickCross,actionCross,publicCross]
}
const family=mode=>families[RUSH_GAMES[mode].family];
export function startRush(room,now){
 const mode=room.settings.mode,meta=RUSH_GAMES[mode],players=room.players.filter(p=>p.connected);
 if(['vote','snake-online'].includes(mode)&&(room.code==='SOLO'||players.length<2))throw Error('Invita a un amigo. Este juego requiere al menos dos jugadores en línea.')
 if(!isRush(mode)||!players.length||players.length>rushLimit(mode))throw Error('La sala supera el número de jugadores de este juego.');
 if(room.code!=='SOLO'&&['arena','social'].includes(meta.family)&&mode!=='odd'&&players.length<2)throw Error('Invita al menos a otra persona o juega en solitario.');
 const startAt=now+3000,endAt=startAt+meta.seconds*1000;
 room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0});
 room.phase='rush';room.startedAt=startAt;room.deadline=endAt;room.pause=null;room.pauseUsed=[];
 room.index=0;room.answers={};room.history=[];room.rounds=[{id:'rush-'+room.seed+'-'+now,kind:mode,prompt:meta.name}];
 const roster=players.map(({id,name,look,avatar})=>({id,name,look,avatar,score:0}));
 room.rush=family(mode)[0](mode,roster,room.seed,startAt,endAt,room.code==='SOLO',room.code==='SOLO'&&room.settings.rushVersion===1?1:2);
 room.rush.roundId=room.rounds[0].id;
 syncRush(room,now);
}
function syncRush(room,now){
 const g=room.rush;if(!g)return;
 for(const p of room.players){const row=g.players.find(x=>x.id===p.id);if(row){p.score=Math.max(0,Math.round(Number(row.score)||0));p.correct=Math.max(0,Math.floor(Number(row.correct)||0));p.bestStreak=Math.max(0,Math.floor(Number(row.bestStreak??row.streak)||0));}}
 if(g.finished){
   room.phase='results';room.deadline=0;
   const active=g.players.filter(p=>!p.left);
   if(!Array.isArray(g.winners))g.winners=active.filter(p=>p.score===Math.max(...active.map(x=>x.score))).map(p=>p.id);
   g.winners=g.winners.filter(id=>active.some(p=>p.id===id));
   if(!room.history.length)room.history=[{id:room.rounds[0].id,kind:g.mode,prompt:RUSH_GAMES[g.mode].name,answer:'Partida exprés terminada',explanation:'Resultados confirmados por la partida.',answers:Object.fromEntries(room.players.map(p=>[p.id,{playerId:p.id,points:p.score,correct:g.winners.includes(p.id),elapsed:Math.max(0,now-g.startAt)}]))}];
 }
}
export function tickRush(room,now){
 const g=room.rush;if(!g||room.phase!=='rush')return;
 if(now<g.startAt)return;
 family(g.mode)[1](g,Math.min(now,g.endAt));
 if(now>=g.endAt&&!g.finished)g.finished=true;
 syncRush(room,now);
}
export function rushAction(room,p,a,now){
 const g=room.rush;
 if(!g||room.phase!=='rush'||a.roundId!==room.rounds[0]?.id)throw Error('Esta partida ya no está activa.');
 if(now<g.startAt)throw Error('Espera la cuenta regresiva.');
 tickRush(room,now);if(g.finished)return;
 if(!a.input||typeof a.input!=='object'||Array.isArray(a.input))throw Error('Movimiento inválido.');
 const inputSize=JSON.stringify(a.input).length;if(inputSize>600)throw Error('Movimiento inválido.');
 family(g.mode)[2](g,p.id,a.input,now);
 syncRush(room,now);
}
export function rushPublic(room,id,now){
 const g=room.rush;if(!g)return null;
 const out=family(g.mode)[3](g,id,now);
 return {...out,mode:g.mode,roundId:room.rounds[0]?.id,startAt:g.startAt,endAt:g.endAt,seq:g.seq,finished:!!g.finished,winners:g.finished?g.winners||[]:[],
  ranking:g.players.map(p=>({id:p.id,name:p.name,look:p.look,avatar:p.avatar,score:Math.max(0,Math.round(Number(p.score)||0)),bot:!!p.bot,left:!!p.left})).filter(p=>!p.left).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))};
}
export function leaveRush(room,now){
 const g=room.rush;if(!g||room.phase!=='rush')return;
 for(const p of g.players)if(!p.bot&&!room.players.some(x=>x.id===p.id))p.left=true;
 if(!room.players.length){g.finished=true;g.winners=[];}
 else if(room.code!=='SOLO'&&['bomb','crown','floor','snake-online','vote'].includes(g.mode)&&room.players.length===1){g.finished=true;g.winners=[room.players[0].id];}
 g.seq++;syncRush(room,now);
}
