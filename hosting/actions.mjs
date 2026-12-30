import {isRush,rushLimit} from '../arcade/rush-meta.mjs'
import {reserveLook,characterFor,sanitizeLook} from '../arcade/characters.mjs'
import {vehicles} from '../arcade/motor.mjs'
import {begin,nextRound,answer,validSettings,gameAction} from '../arcade/engine.mjs';
// Both transports run the same commands. Only the server can reveal answers or award points.
export async function applyAction(room,p,a,{clock,id,limited,remove,randomSeed,bank}){
 const host=room.hostId===p.id;
 function karaoke(room,p,cmd){
  const k=room.karaoke,host=room.hostId===p.id;
  const club=typeof cmd.video==='string'&&/^club:[0-5]$/.test(cmd.video)
  if(cmd.kind==='sing'){
   if(!host||!club)throw Error('Solo el anfitrión elige la pista actual.')
   k.now={id:id(),video:cmd.video,title:String(cmd.title).slice(0,90),singer:p.name,by:p.id};k.playing=true
  }else if(cmd.kind==='add'){
   if(k.queue.length>=50)throw new Error('La cola tiene 50 canciones. Espera a que avance.');
   if(k.queue.filter(q=>q.by===p.id).length>=3)throw new Error('Puedes tener hasta 3 canciones pendientes.');
   if(typeof cmd.video!=='string'||!club&&!/^[a-zA-Z0-9_-]{11}$/.test(String(cmd.video||'')))throw new Error('Pega un enlace válido de YouTube.');
   k.queue.push({id:id(),video:cmd.video,title:String(cmd.title||'Mi canción').slice(0,90),singer:p.name,by:p.id});
  }else if(!host)throw new Error('Solo el anfitrión controla el escenario.');
  else if(cmd.kind==='next'){k.now=k.queue.shift()||null;k.playing=!!k.now;}
  else if(cmd.kind==='toggle')k.playing=!k.playing;
  else if(cmd.kind==='remove')k.queue=k.queue.filter(q=>q.id!==cmd.item);
  else if(cmd.kind==='move'){const i=k.queue.findIndex(q=>q.id===cmd.item);if(i>0)[k.queue[i-1],k.queue[i]]=[k.queue[i],k.queue[i-1]];}
  k.revision++;
 }
     function checkedSettings(settings){
      if(room.phase!=='lobby')throw new Error('Los ajustes se cambian antes de empezar.');
      if(['duel-online','pool'].includes(settings?.mode)&&room.players.length>2)throw Error('Este juego necesita una sala de dos personas.');
      if(isRush(settings?.mode)&&room.players.length>rushLimit(settings.mode))throw Error('Este minijuego admite hasta '+rushLimit(settings.mode)+' jugadores.');
      if(settings?.mode==='domino'&&room.players.length>4)throw Error('Dominó necesita una sala de hasta 4 personas.');
      if(settings?.mode==='ludo'&&room.players.length>4)throw Error('Para Ludo, crea una sala de hasta 4 personas.');
      return {...room.settings,...validSettings(settings)};
     }
     const hostActions=['settings','start','next','replay','kick','lock','transfer','chatDelete','chatMute','bachExtend'];
     if(hostActions.includes(a.type)&&!host)throw Object.assign(new Error('Esta acción corresponde al anfitrión.'),{status:403});
     if(a.type==='settings'){room.settings=checkedSettings(a.settings);}
     else if(a.type==='start'){
      if(!['lobby','results'].includes(room.phase))throw new Error('La partida ya está en curso.');
      // Start also carries the form's current values, so a rapid selection + tap is atomic.
      const selected=room.phase==='lobby'&&a.settings?checkedSettings(a.settings):{...room.settings};
      const qs=['trivia','party'].includes(selected.mode)&&!(selected.mode==='trivia'&&selected.triviaRules===2&&selected.triviaPack!=='topic')?await bank(selected.category):[];
      if(room.hostId!==p.id)throw new Error('Cambió el anfitrión. Vuelve a intentarlo.');
      if(!['lobby','results'].includes(room.phase))throw new Error('La partida ya está en curso.');
      if(room.phase==='lobby'&&room.players.some(x=>x.id!==p.id&&x.connected&&!x.ready))throw new Error('Espera a que todos marquen «Estoy listo».');
      room.settings=selected;begin(room,clock(),qs,a.recent);room.rounds.forEach(q=>q.id=id());
     }
     else if(a.type==='look'){
       if(room.phase!=='lobby')throw Error('El personaje se cambia en la sala de espera.')
       p.look=p.profileId?sanitizeLook(a.look):reserveLook(room.players.filter(x=>x.id!==p.id),a.look)
       p.avatar=characterFor(p.look).emoji
     }
     else if(a.type==='vehicle'){
       if(room.phase!=='lobby'||room.settings.mode!=='motor'||!vehicles.some(v=>v.id===a.vehicle))throw Error('Selecciona un vehículo en la sala antes de salir.')
       p.vehicle=a.vehicle
     }
     else if(a.type==='ready'){if(room.phase!=='lobby')throw new Error('La partida ya comenzó.');p.ready=!!a.ready;}
     else if(['rush','art','blind','football','footballRole','footballTeam','ludo','race','raceProgress','golf','impostor','emote','bingo','bach','bachExtend','duelAnswer','pool','domino','bowling','pause','resume'].includes(a.type))gameAction(room,p,a,clock());
     else if(a.type==='answer')answer(room,p.id,a.value,a.roundId,clock());
     else if(a.type==='next'){if(!['reveal','bach-score'].includes(room.phase))throw new Error('Todavía no termina la ronda.');nextRound(room,clock());}
     else if(a.type==='replay'){if(!['results','karaoke'].includes(room.phase))throw new Error('Termina la partida primero.');room.phase='lobby';room.pause=null;room.pauseUsed=[];room.seed=randomSeed();room.index=-1;room.rounds=[];room.history=[];room.answers={};
      room.rush=room.gallery=room.ludo=room.impostor=room.bach=room.bingo=room.golf=room.duel=room.pool=room.domino=room.bowling=room.football=room.blind=null;
      room.players.forEach(x=>{x.ready=false;x.score=0;x.correct=0;x.streak=0;x.bestStreak=0;});}
     else if(a.type==='leave'){remove(room,p.id);return 'left';}
     else if(a.type==='kick'){if(a.player===p.id)throw new Error('Usa Salir para abandonar la sala.');if(!room.players.some(x=>x.id===a.player))throw new Error('Jugador no encontrado.');remove(room,a.player);}
     else if(a.type==='lock')room.locked=!room.locked;
     else if(a.type==='transfer'){if(!room.players.some(x=>x.id===a.player&&x.connected))throw new Error('Ese jugador no está conectado.');room.hostId=a.player;}
     else if(a.type==='chatDelete'){room.messages=room.messages.filter(m=>m.id!==a.message);}
     else if(a.type==='chatMute'){const target=room.players.find(x=>x.id===a.player);if(!target)throw new Error('Jugador no encontrado.');target.chatMuted=!target.chatMuted;}
     else if(a.type==='sticker'){if(p.chatMuted)throw new Error('El anfitrión pausó tus mensajes.');if(limited('chat:'+p.id,12,10000))throw new Error('Envía stickers con un poco más de pausa.');if(!['👏','💚','🔥','🥳','😎','🤝','🏆','😂','🦊','🐸','🦖','🌟'].includes(a.emoji))throw new Error('Sticker inválido.');const target=room.players.find(x=>x.id===a.target);if(!target||target.id===p.id)throw new Error('Elige otra persona de la sala.');room.messages.push({id:id(),playerId:p.id,name:p.name,avatar:p.avatar,text:a.emoji,time:clock(),to:target.id,toName:target.name,sticker:true,reactions:{}});room.messages=room.messages.slice(-80);}
     else if(a.type==='chatReact'){if(!['💚','😂','👏','🔥','🤔'].includes(a.emoji))throw new Error('Reacción inválida.');const msg=room.messages.find(m=>m.id===a.message);if(!msg||(msg.to&&msg.to!==p.id&&msg.playerId!==p.id))throw new Error('El mensaje no está disponible.');msg.reactions??={};msg.reactions[p.id]=msg.reactions[p.id]===a.emoji?undefined:a.emoji;}
     else if(a.type==='chat'){
      if(p.chatMuted)throw new Error('El anfitrión pausó tus mensajes en esta sala.');
      if(limited('chat:'+p.id,12,10000))throw new Error('Envía los mensajes con un poco más de pausa.');
      const text=String(a.text||'').replace(/[\x00-\x1f]/g,'').trim().slice(0,240);if(!text)throw new Error('Escribe un mensaje.');
      const clean=text.replace(/\b(ctm|csm|we[oó]n|hue[oó]n|puta|puto|mierda|culiao|fuck|shit|bitch)\b/gi,'***');
      const reply=room.messages.find(m=>m.id===a.replyTo&&(!m.to||m.to===p.id||m.playerId===p.id));room.messages.push({id:id(),playerId:p.id,name:p.name,avatar:p.avatar,text:clean,time:clock(),reactions:{},to:reply?.to?(reply.playerId===p.id?reply.to:reply.playerId):null,toName:reply?.to?room.players.find(x=>x.id===(reply.playerId===p.id?reply.to:reply.playerId))?.name:null,replyTo:reply?{id:reply.id,name:reply.name,text:reply.text.slice(0,70)}:null});room.messages=room.messages.slice(-80);
     }
     else if(a.type==='karaoke'){if(room.phase!=='karaoke')throw new Error('El escenario no está abierto.');karaoke(room,p,a);}
     else throw new Error('Acción desconocida.');
}
