import {motorChampionship,motorStatsOf} from './motor-progress.mjs'
import {MOTOR_WEATHER,MOTOR_DIFFICULTIES,motorWeather,motorDifficulty} from './motor-modern.mjs'
import {FOOTBALL_ARENAS,FOOTBALL_CPU,footballArena,footballDifficulty} from './football-modern.mjs'
import {blindPersonalRecords} from './blind-progress.mjs'
import {BLIND_ROWS} from './blind.mjs'
import {partsRecordKey} from './parts-core.mjs'
import {retroDuelSettings} from './snake-retro-core.mjs'
import {CROSS_ROUTES,CROSS_PACES,crossRoute,crossPace,crossPollInterval} from './cross-modern.mjs'
import {SERPENT_MAPS,SERPENT_SPEEDS,serpentMap,serpentSpeed} from './serpent-modern.mjs'
import {VOTE_PACKS,VOTE_ROUNDS,votePackInfo,voteDuration} from './vote-prompts.mjs'
import {startRaffleCloudSync} from './raffle-cloud.mjs'
import {startDayReminderHeartbeat} from './day-reminders.mjs'
import {openFeed} from './feed.mjs'
import {rushView} from './rush-view.mjs'
import {fruitClockEstimate} from './fruit-clock.mjs'
import {TOWER_STYLES,towerStyle} from './rush-skill.mjs'
import {RUSH_GAMES,isRush,rushLimit,rushLobbyInfo} from './rush-meta.mjs'
import {CROWN_THEMES,crownTheme,FLOOR_THEMES,floorTheme,floorReinforced} from './rush-arena.mjs'
import {dominoView} from './domino-view.mjs'
import {renderTools,isTool} from './tools-view.mjs';
import {gpView} from './formula-view.mjs'
import {snakeView} from './snake-view.mjs'
import {passGallery,partsView,galleryView} from './art-view.mjs'
import {blindView} from './blind-view.mjs'
import {footballView} from './football-view.mjs';
import {footballTeams} from './football.mjs';
import {levelsHTML,journey,progressGameMedals,gameMedals} from './levels.mjs'
import {hockeyModernView as hockeyView} from './hockey-view-modern.mjs'
import {readProgress,summarizeProgress,recordRoomProgress,progressStatsHTML,progressListHTML,upsertProgress} from './progress.mjs';
import {bowlingView} from './bowling-view.mjs'
import {poolView} from './pool-view.mjs'
import {createOnlineDuelView} from './duel-online-view.mjs'
import {roomRequest,roomEndpoint,onPages,gameSite,roomInviteChoice} from './room-request.mjs?v=9.1.1'
import {garagePicker,garageUI,preference} from './garage.mjs'
import {vehicles,model,circuits} from './motor.mjs'
import {ludoView} from './ludo-view.mjs'
import {dare,parseChallenge,challengeInitialChoice,resultTitle,scoreStats} from './challenge.mjs'
import {sharePayload,roomInvitationURL,cleanShareURL} from './share.mjs'
import {practiceRoom,missed} from './practice.mjs';
import {createDuel,duelProgress} from './duel.mjs';
import {homeHTML,bindSearch,coverPath,favorite,cupStats} from './home.mjs';
import {cupDay,cupSettings,finishCup,medal} from './cup.mjs';
import {header,roundHTML,answerShortcut} from './round.mjs';
import {AVATARS,MODES,CATEGORIES} from './catalog.mjs';
import {createMatch,addPlayer,begin,nextRound,answer,tick,snapshot,validSettings,gameAction,triviaKey,mergeTriviaRecent} from './engine.mjs';
import {$,esc,icon,icons,toast,modal,storage,download} from './ui.mjs';
import {Audio} from './audio.mjs';
import {celebrate} from './scene.mjs';
import {createKaraoke} from './karaoke.mjs';
import {CHARACTERS,COLORS,OUTFITS,sanitizeLook,characterFor,avatarThumbnail,EMOTE_CHOICES} from './characters.mjs';
import {createCloudProfile} from './cloud-profile.mjs';
import {rankingHTML,wireRanking,showPublicProfile,profileShareURL,gameMedalsSection} from './leaderboard.mjs';
import {createCharacterStage} from './character-stage.mjs';
import {sportsView} from './sports.mjs';
import {createImpostorView} from './game-views.mjs';
import {createChat} from './chat.mjs';
import {createBingoView,createBachView} from './party-views.mjs';
import {createCrossword} from './crossword-club.mjs';
import {createPassImpostor} from './pass-impostor.mjs';
import {LETTERS} from './party-games.mjs';
let originalResult=null,polling=false,pausedAt=0, currentCup, characterStage,specialView,specialKind='',lobbyRenderKey='';
let deferredRoom=null,fruitClock=null,fruitClockKey='';
function calibrateFruitClock(state,requestedAt,receivedAt=Date.now(),serverNow=state?.serverNow){
 const key=state?.code+':'+(state?.rush?.roundId||'lobby');if(key!==fruitClockKey){fruitClock=null;fruitClockKey=key;}
 fruitClock=fruitClockEstimate(fruitClock,{serverNow,receivedAt,requestedAt});if(fruitClock)offset=fruitClock.offset;
}
let lobbyDraft=null,settingsQueue=Promise.resolve(),pauseSound='',pauseStateKey='';
const quizRecent=category=>{const records=storage.get('gq95-trivia-recent',{});return Array.isArray(records?.[category])?records[category]:[]};
function recordTrivia(state){
 if(state.question?.kind!=='trivia'||state.settings.day||state.settings.practice)return;
 const category=state.settings.category,id=state.question.triviaKey||triviaKey(state.question.prompt);
 const old=quizRecent(category);if(old.at(-1)===id)return;
 const records=storage.get('gq95-trivia-recent',{})||{};
 records[category]=mergeTriviaRecent(old,[id]);storage.set('gq95-trivia-recent',records);
}
function updateLobbyStatus(message){const el=$('#settings-status');if(el)el.textContent=message}
function saveLobbySettings(form){
 if(!token||!isHost()||room?.phase!=='lobby')return;
 let settings;try{settings=readSettings(form)}catch(e){toast(e.message);return}
 const draft={code:room.code,token,settings};lobbyDraft=draft;updateLobbyStatus('Aplicando cambios…');
 settingsQueue=settingsQueue.catch(()=>{}).then(async()=>{
  if(token!==draft.token||room?.phase!=='lobby'||lobbyDraft!==draft)return;
  try{await action({type:'settings',settings});if(lobbyDraft===draft){lobbyDraft=null;updateLobbyStatus('✓ Ajustes aplicados automáticamente');}}
  catch(e){if(lobbyDraft===draft){updateLobbyStatus('No se pudo aplicar. Se intentará al empezar.');toast(e.message)}}
 });
}
async function startLobby(){
 const form=$('#room-settings'),settings=form?readSettings(form):room.settings,code=room.code;
 await settingsQueue;
 if(room?.code!==code||room.phase!=='lobby')return;
 await action({type:'start',settings,recent:quizRecent(settings.category).slice(-600)});
 lobbyDraft=null;
}
const groupChat=createChat(a=>action(a));
let profile=storage.get('gq3-profile',{name:'Jugador',avatar:'🦊'}),reduced=storage.get('gq3-reduced',matchMedia('(prefers-reduced-motion: reduce)').matches);
if(!profile||typeof profile.name!=='string')profile={name:'Jugador',avatar:'🦊'};
profile.look=sanitizeLook(profile.look);profile.avatar=characterFor(profile.look).emoji;
let noticedNameConflict=false;
const cloud=createCloudProfile({onChange:state=>{profile=state.profile;updateProfile();refreshCloudLabel();refreshRoomProfile(state);if(state.nameConflict&&!noticedNameConflict){noticedNameConflict=true;toast('Ese nombre ya está ocupado. Cambia tu nombre en el perfil; tus puntos se conservan.');}else if(!state.nameConflict)noticedNameConflict=false;if(view==='progress'&&!room&&!$('#dialog').open&&state.status==='synced')progress();}});
profile=cloud.profile;
const session={get(){try{return JSON.parse(sessionStorage.getItem('gq3-session'));}catch{return null;}},set(v){try{sessionStorage.setItem('gq3-session',JSON.stringify(v));}catch{}},remove(){try{sessionStorage.removeItem('gq3-session');}catch{}}};
let view='home',scene,karaoke,room=null,localRoom=null,token=null,streamAbort,reconnectTimer,streamGeneration=0,offset=0,renderKey='',submitBusy=false,selectedTokens=[],lastQuestion='',lastResult='',toastCount=-1,filter='all',progressRow=null,footballProgressKey='';
const main=$('#main'),mode=id=>MODES.find(m=>m.id===id)||MODES[0],now=()=>Date.now()+offset,me=()=>room?.players.find(p=>p.id===room.me),isHost=()=>room?.hostId===room?.me;
document.body.classList.toggle('reduced',reduced);icons();updateProfile();
function portrait(look,cls='avatar-portrait'){return `<img class="${cls}" src="${esc(avatarThumbnail(sanitizeLook(look)))}" alt="" aria-hidden="true" loading="lazy">`}
function updateProfile(){$('#profile-name').textContent=profile.name;$('#profile-avatar').innerHTML=portrait(profile.look);$('#profile-avatar').classList.remove('fox');}
const cloudLabels={local:'Guardado en este dispositivo',syncing:'Sincronizando con la nube…',synced:'✓ Guardado en el dispositivo y en la nube',offline:'Sin conexión · guardado en el dispositivo',pending:'Sincronización pendiente · guardado en el dispositivo','credential-error':'Clave no reconocida · el progreso permanece en este dispositivo','name-conflict':'Nombre ocupado · cambia tu nombre en el perfil. Tus puntos se conservan.'};
function cloudLabel(){return cloudLabels[cloud.status]||cloudLabels.local;}
function refreshCloudLabel(){document.querySelectorAll('[data-cloud-status]').forEach(el=>el.textContent=cloudLabel());}
function roomProfileSummary(player){const summary=player.profileSummary;if(!summary||summary.source!=='personal')return '<small class="profile-room-summary">Sin progreso público</small>';const top=summary.bestGames?.[0],title=top&&(top.mode==='duel'?'Duelo':MODES.find(m=>m.id===top.mode)?.name||'Juego');const num=v=>Math.max(0,Math.floor(Number(v)||0)).toLocaleString('es-CL');return `<div class="profile-room-summary"><small>${num(summary.played)} partidas · ${num(summary.wins)} victorias</small>${top?`<em title="Juego destacado según su progreso personal">★ ${esc(title)} · ${num(top.wins)} victorias</em>`:''}</div>`}
let publicRefreshBusy=false;
function refreshRoomProfile(state){
 if(state.status!=='synced'||!room||!token||publicRefreshBusy||!me()?.profileId||!cloud.credential)return;
 const desired=state.profile.shareProgress===false?null:state.summary;
 if(JSON.stringify(desired)===JSON.stringify(me().profileSummary))return;
 publicRefreshBusy=true;
 action({type:'profileRefresh',profileCredential:cloud.credential}).catch(()=>{}).finally(()=>publicRefreshBusy=false);
}
function guestAlias(){
 return 'Invitado '+crypto.getRandomValues(new Uint16Array(1))[0].toString(16).toUpperCase().padStart(4,'0')
}
function roomIdentityFields(alias){
 if(cloud.configured)return {...profile,...cloud.roomFields()}
 const name=String(alias||'').trim()
 if(!name)throw Error('Escribe un apodo para jugar en línea.')
 return {name,avatar:profile.avatar,look:profile.look}
}
async function prepareRoomProfile(){if(!navigator.onLine)throw Error('Las salas necesitan internet. Puedes jugar en solitario sin conexión.');if(!cloud.configured)return;await cloud.sync();if(!cloud.credential)throw Error(cloud.nameConflict?'Ese nombre ya está ocupado. Elige otro en Mi perfil.':'Primero sincroniza tu perfil para reservar tu nombre.');}
function cleanup(){Audio.stop();characterStage?.destroy();characterStage=null;specialView?.destroy();specialView=null;specialKind='';scene?.destroy();scene=null;karaoke?.destroy();karaoke=null;}
function page(html){cleanup();main.innerHTML=html;icons(main);}
function connection(text=''){$('#connection').hidden=!text;$('#connection').textContent=text;}
function api(path,data,auth=token){return roomRequest(path,data,auth);}
function roomError(el,err,modeId,code){
 el.textContent=err.message
 if(!onPages()||!navigator.onLine||!err.transport&&!(err.status>=500||err.status===405))return
 const u=new URL(gameSite)
 if(code)u.searchParams.set('room',code)
 else if(modeId)u.searchParams.set('juego',modeId)
 const link=document.createElement('a')
 link.href=u.href;link.textContent='Abrir GameQuiz en el servidor de salas'
 link.style.textDecoration='underline'
 el.append(document.createElement('br'),link)
}
function navActive(target){document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('active',b.dataset.nav===target));}
function navigate(target,tool=null){if(!room)groupChat.update(null);if(room){confirmLeave(()=>navigate(target,tool));return;}view=target;delete document.body.dataset.game;navActive(target);document.body.classList.remove('in-match');
 if(target!=='games')filter='all';if(target==='home'||target==='games')home(target==='games');else if(target==='multi')multi();else if(target==='karaoke'){cleanup();karaoke=createKaraoke(main,{onExit:()=>navigate('home'),onGroup:()=>setup('karaoke','online')});}else if(target==='progress')progress(true);else if(target==='tools'){cleanup();specialView=renderTools(main,tool,{resumeRoom:deferredRoom?async()=>{const prior=deferredRoom;if(!prior)return;if(!navigator.onLine){toast('Necesitas conexión para recuperar tu sala.');return;}deferredRoom=null;await restoreSaved(prior);}:null});}else help();window.scrollTo({top:0,behavior:'instant'});}
function feel(){
 if(room)return
 cleanup();view='feel';specialKind='feel';storage.set('view13','feel')
 document.body.dataset.game='feel';document.body.classList.add('in-match')
 specialView=openFeed(main,{profile:()=>profile,credential:()=>cloud.credential,reduced,
  exit:()=>{storage.set('view13','normal');if(/^#(feel|pulso)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);navigate('home')},
  edit:()=>editProfile(),open:id=>{if(newGames[id])openArcade(id,{fromPulso:true});else setup(id)},
  record:s=>{const result=recordRoomProgress(s);if(result.firstCompletion)celebrateResult(result);cloud.schedule()}
 })
}
$('#feel').onclick=feel
function home(all=false,term='') {
 page(homeHTML(all,filter))
 if(all)bindSearch(main,filter,term)
}
function openDuel(){
  cleanup();Audio.setScene('duel');view='duel';document.body.dataset.game='duel';navActive('games');specialKind='duel';
  specialView=createDuel(main,{loadBank,exit:()=>navigate('home'),reduced,onOnline:()=>setup('duel-online','online')});
}
function multi(){
 page(`<div class="welcome-row"><div><h1>Jugar en grupo</h1><p>Reúne hasta 30 personas. Cada una juega desde su dispositivo.</p></div></div>
 <div class="group-options">
 <section class="panel"><img src="arcade/media/duel.webp" alt=""><h2>Duelo en mesa</h2><p>Dos jugadores compiten a la vez en un mismo celular.</p><button class="btn btn-primary full" data-game="duel">Preparar duelo</button><button class="btn btn-outline full" data-create="duel-online">Duelo online · dos dispositivos</button></section>
 <section class="panel"><img src="arcade/media/party.webp" alt=""><h2>Crear una sala</h2><p>Elige el juego y comparte el código de cinco caracteres.</p><button class="btn btn-primary full" data-create="party">Crear sala</button></section>
 <section class="panel"><img src="arcade/media/trivia.webp" alt=""><h2>Entrar a una sala</h2><p>Usa tu código y marca «Estoy listo» para empezar.</p><button class="btn btn-primary full" data-action="join">Unirme con código</button></section>
 <section class="panel"><img src="arcade/media/impostor.webp" alt=""><h2>Impostor por turnos</h2><p>Pasen el teléfono entre tres o más para descubrir al impostor.</p><button class="btn btn-primary full" data-action="shared">Jugar al Impostor</button></section></div>`);
}
async function dailyCup(button){
 button.disabled=true;
 try {await startLocal(cupSettings(cupDay()));}
 catch(e){toast('No se pudo iniciar la copa. Revisa tu conexión y vuelve a intentarlo.');}
 finally{button.disabled=false;}
}
function pauseGame(){
 if(room&&['trivia','party'].includes(room.settings.mode)){
   if(room.pause||room.canPause===false||!['playing','countdown'].includes(room.phase))return;
   safeAction({type:'pause'});return;
 }
 if(!localRoom||!['playing','countdown'].includes(localRoom.phase)||['motor','golf','race'].includes(localRoom.settings.mode)||pausedAt)return;
 pausedAt=Date.now();
 const r=localRoom;
 const d=modal('Partida en pausa',`<p class="muted">El reloj está detenido. Retoma la ronda cuando quieras.</p><button class="btn btn-primary full" id="resume">${icon('play')} Continuar</button>`);
 const resume=()=>{
   if(!pausedAt||localRoom!==r)return;
   const shift=Date.now()-pausedAt;
   r.startedAt+=shift;r.deadline+=shift;pausedAt=0;
   accept(snapshot(r,'local'));updateGameBits();
 };
 $('#resume').onclick=()=>d.close();
 d.addEventListener('close',resume,{once:true});
}
function crownMapPreview(value){
 const chosen=Object.hasOwn(CROWN_THEMES,value)?[value]:Object.keys(CROWN_THEMES);
 const descriptions={palace:'Estaciones en cruz · corta por el centro.',garden:'Estaciones en diagonal · escapa por las esquinas.',moon:'Estaciones desplazadas · cambia de ruta.'};
 const maps=chosen.map(id=>{
   const t=CROWN_THEMES[id],tiles=Array.from({length:25},(_,i)=>{const x=i%5,y=Math.floor(i/5);return '<rect x="'+(9+x*13)+'" y="'+(9+y*13)+'" width="12" height="12" rx="1.2" fill="'+t.tiles[(x+y)%2]+'"/>'}).join('');
   const pads=t.pads.map(([x,y])=>'<circle cx="'+(41.5+x*5.9)+'" cy="'+(41.5+y*5.9)+'" r="4" fill="#5bffe0" stroke="#15364a" stroke-width="1.4"/><path d="M-1 -3 L-2 0 0 0 -1 3 2 -1 0 -1 Z" fill="#244559" transform="translate('+(41.5+x*5.9)+' '+(41.5+y*5.9)+')"/>').join('');
   return '<figure><svg viewBox="0 0 83 83" aria-hidden="true"><rect x="4" y="4" width="75" height="75" rx="9" fill="'+t.base+'" stroke="'+t.trim+'" stroke-width="3"/>'+tiles+'<circle cx="41.5" cy="41.5" r="7" fill="'+t.emblem+'" opacity=".65"/>'+pads+'</svg><figcaption><b>'+t.name+'</b>'+(chosen.length===1?'<small>'+descriptions[id]+'</small>':'')+'</figcaption></figure>';
 }).join('');
 return '<div class="crown-preview-maps '+(chosen.length>1?'crown-preview-random':'')+'">'+maps+'</div><small class="crown-preview-note">⚡ 4 estaciones de turbo · recarga en 6 s</small>';
}
function floorMapPreview(value){
 const chosen=Object.hasOwn(FLOOR_THEMES,value)?[value]:Object.keys(FLOOR_THEMES),descriptions={glacier:'Refuerzos en cruz · el centro ofrece rutas alternativas.',lava:'Refuerzos cerca de las esquinas · planea la salida.',galaxy:'Refuerzos en anillo · da vueltas antes del salto.'};
 const maps=chosen.map(id=>{
   const t=FLOOR_THEMES[id],size=17,tiles=Array.from({length:size*size},(_,i)=>{const x=i%size,y=Math.floor(i/size);return '<rect x="'+(9+x*3.8)+'" y="'+(9+y*3.8)+'" width="3.45" height="3.45" rx=".45" fill="'+(floorReinforced(id,size,x,y)?t.trim:t.tiles[(x+y)%2])+'"/>'}).join('');
   return '<figure><svg viewBox="0 0 83 83" aria-hidden="true"><rect x="4" y="4" width="75" height="75" rx="9" fill="'+t.base+'" stroke="'+t.trim+'" stroke-width="3"/>'+tiles+'</svg><figcaption><b>'+t.name+'</b>'+(chosen.length===1?'<small>'+descriptions[id]+'</small>':'')+'</figcaption></figure>';
 }).join('');
 return '<div class="crown-preview-maps '+(chosen.length>1?'crown-preview-random':'')+'">'+maps+'</div><small class="crown-preview-note">✦ Refuerzos +0,65 s · la primera loseta dura 6,5 s · ninguna es permanente.</small>';
}
function towerStylePreview(value,interactive=false){
 const selected=Object.hasOwn(TOWER_STYLES,value)?value:null,icons={urban:'🏙️',sunset:'🌇',orbital:'🛰️'};
 const tag=interactive?'button':'div';
 return '<div class="tower-style-picks">'+Object.entries(TOWER_STYLES).map(([id,style])=>'<'+tag+(interactive?' type="button" data-tower-style-choice="'+id+'" aria-pressed="'+String(selected===id)+'"':'')+' class="tower-style-card '+(selected===id?'selected':'')+'" data-style="'+id+'"><span>'+icons[id]+'</span><b>'+esc(style.name)+'</b></'+tag+'>').join('')+'</div><small class="tower-style-note">'+(selected?'Estilo seleccionado':'Aleatorio entre tres diseños')+' · mismas reglas de precisión.</small>';
}
function motorLobbySettings(s){return `<section class="motor-lobby-settings" ${s.mode==='motor'?'':'hidden'}><label class="field">Primera pista<select name="motorStart">${circuits.map((c,i)=>'<option value="'+i+'" '+(i===(+s.motorStart||0)?'selected':'')+'>'+esc(c.name)+'</option>').join('')}</select></label><label class="field">Campeonato<select name="motorSeries">${[1,3,5].map(n=>'<option value="'+n+'" '+(n===(+s.motorSeries||5)?'selected':'')+'>'+n+' circuito'+(n===1?'':'s')+'</option>').join('')}</select></label><label class="field">Ambientación<select name="motorWeather">${Object.entries(MOTOR_WEATHER).map(([id,v])=>'<option value="'+id+'" '+(motorWeather(s.motorWeather)===id?'selected':'')+'>'+v.icon+' '+v.name+'</option>').join('')}</select></label><small class="hint">Todos usarán la misma pista y clima. Cada piloto elige su auto.</small></section>`}
function settingsFields(s){return `<div class="form-grid"><label class="field">Juego<select name="mode">${MODES.filter(m=>!m.soloOnly).map(m=>`<option value="${m.id}" ${m.id===s.mode?'selected':''}>${m.name}</option>`).join('')}</select></label><label class="field">Colección de preguntas<select name="votePack">${Object.entries(VOTE_PACKS).map(([key,p])=>'<option value="'+key+'" '+((s.votePack||'mix')===key?'selected':'')+'>'+esc(p.name)+'</option>').join('')}</select></label><div class="vote-pack-preview" hidden></div><label class="field">Duración de la junta<select name="voteRounds">${VOTE_ROUNDS.map(n=>'<option value="'+n+'" '+((+s.voteRounds||4)===n?'selected':'')+'>'+n+' preguntas · '+voteDuration(n)/1000+' s</option>').join('')}</select></label><label class="field">Ruta de Cruza el caos<select name="crossRoute"><option value="random">Aleatoria · recomendada</option>${Object.entries(CROSS_ROUTES).map(([id,r])=>'<option value="'+id+'" '+(crossRoute(s.crossRoute)===id?'selected':'')+'>'+esc(r.name)+'</option>').join('')}</select></label><div class="cross-route-preview" hidden></div><label class="field">Ritmo de obstáculos<select name="crossPace">${Object.entries(CROSS_PACES).map(([id,p])=>'<option value="'+id+'" '+(crossPace(s.crossPace)===id?'selected':'')+'>'+esc(p.name)+'</option>').join('')}</select></label><label class="field">Arena de la serpiente<select name="snakeMap">${Object.entries(SERPENT_MAPS).map(([id,m])=>'<option value="'+id+'" '+(serpentMap(s.snakeMap)===id?'selected':'')+'>'+esc(m.name)+'</option>').join('')}</select></label><div class="snake-map-preview" hidden></div><label class="field">Velocidad del duelo<select name="snakeSpeed">${Object.entries(SERPENT_SPEEDS).map(([id,m])=>'<option value="'+id+'" '+(serpentSpeed(s.snakeSpeed)===id?'selected':'')+'>'+esc(m.name)+'</option>').join('')}</select></label><label class="field">Arena de la corona<select name="crownMap"><option value="random">Aleatoria · recomendada</option>${Object.entries(CROWN_THEMES).map(([id,map])=>`<option value="${id}" ${s.crownMap===id?'selected':''}>${esc(map.name)}</option>`).join('')}</select></label><div class="crown-map-preview" hidden></div><label class="field">Mapa de plataformas<select name="floorMap"><option value="random">Aleatorio · recomendado</option>${Object.entries(FLOOR_THEMES).map(([id,map])=>`<option value="${id}" ${s.floorMap===id?'selected':''}>${esc(map.name)}</option>`).join('')}</select></label><div class="floor-map-preview crown-map-preview" hidden></div><label class="field">Estilo de la torre<select name="towerStyle"><option value="random">Aleatorio · recomendado</option>${Object.entries(TOWER_STYLES).map(([id,style])=>'<option value="'+id+'" '+(s.towerStyle===id?'selected':'')+'>'+esc(style.name)+'</option>').join('')}</select></label><div class="tower-style-preview" hidden></div><label class="field">Modalidad de Teclado Ciego<select name="blindVariant"><option value="rounds" ${s.blindVariant!=='race'?'selected':''}>Por rondas · Todos avanzan juntos</option><option value="race" ${s.blindVariant==='race'?'selected':''}>Contrarreloj · Primero en terminar</option></select></label><label class="field">Dificultad del teclado<select name="blindDifficulty"><option value="easy" ${s.blindDifficulty==='easy'?'selected':''}>Suave · palabras cortas</option><option value="normal" ${!['easy','hard'].includes(s.blindDifficulty)?'selected':''}>Normal · surtido</option><option value="hard" ${s.blindDifficulty==='hard'?'selected':''}>Desafiante · frases largas</option></select></label><details class="blind-reference" hidden><summary>⌨ Ver distribución del teclado · práctica sin puntos</summary><p>Repasa las posiciones antes de jugar. Las letras desaparecen en la partida y no afectan los puntos.</p><div class="blind-reference-layout">${BLIND_ROWS.map(row=>'<div>'+[...row].map(k=>'<span'+(['f','j'].includes(k)?' class="home-key"':'')+'>'+k.toUpperCase()+'</span>').join('')+'</div>').join('')}<div><span class="ref-space">ESPACIO</span></div></div><small>En PC, ubica F y J: son las teclas de referencia.</small></details><label class="field">Tamaño de equipos<select name="footballSize"><option value="0">Automático (1 a 5 por lado)</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${+s.footballSize===n?'selected':''}>${n} vs ${n}</option>`).join('')}</select></label><label class="field">Duración del partido<select name="footballTime">${[90,180,300].map(n=>`<option value="${n}" ${n===(+s.footballTime||180)?'selected':''}>${n===90?'Rápido · 90 s':n===180?'Normal · 3 min':'Largo · 5 min'}</option>`).join('')}</select></label><label class="field">Estadio<select name="footballPitch">${Object.entries(FOOTBALL_ARENAS).map(([id,a])=>`<option value="${id}" ${footballArena(s.footballPitch)===id?'selected':''}>${a.icon} ${esc(a.name)}</option>`).join('')}</select></label><div class="football-pitch-preview" hidden></div><label class="field">Nivel de la máquina<select name="footballDifficulty">${Object.entries(FOOTBALL_CPU).map(([id,a])=>`<option value="${id}" ${footballDifficulty(s.footballDifficulty)===id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label><label class="field">Puntos para ganar<select name="duelGoal">${[3,5,7].map(n=>`<option ${n===(s.duelGoal||5)?'selected':''}>${n}</option>`).join('')}</select></label><label class="field">Retos del duelo<select name="duelTheme">${Object.entries({mix:'Surtido fácil',trivia:'Cultura general',numbers:'Cálculo básico',sequence:'Series fáciles',stroop:'Colores'}).map(([v,t])=>`<option value="${v}" ${v===(s.duelTheme||'mix')?'selected':''}>${t}</option>`).join('')}</select></label><label class="field">Modo de bowling<select name="bowlingVariant"><option value="normal">Normal · 10 rondas</option><option value="quick" ${s.bowlingVariant==='quick'?'selected':''}>Rápido · 3 rondas</option></select></label><label class="field">Fichas de dominó<select name="dominoMax">${[6,9,10].map(n=>`<option value="${n}" ${n===(+s.dominoMax||6)?'selected':''}>Chancho ${n} · ${(n+1)*(n+2)/2} fichas</option>`).join('')}</select></label><label class="field">Rivales de la máquina<select name="dominoSeats">${[2,3,4].map(n=>`<option value="${n}" ${n===(+s.dominoSeats||2)?'selected':''}>${n-1} rival${n>2?'es':''} CPU</option>`).join('')}</select></label><label class="field">Modo de pool<select name="poolVariant"><option value="normal">Normal · Bola 8</option><option value="quick" ${s.poolVariant==='quick'?'selected':''}>Rápido · 4 de 7 bolas</option></select></label><label class="field">Reglas de Ludo<select name="variant"><option value="quick">Exprés · 1</option><option value="classic" ${s.variant==='classic'?'selected':''}>Clásico · 4</option></select></label><label class="field">Jugadores locales<select name="seats"><option>2</option><option>3</option><option>4</option></select></label><label class="field">Rondas<select name="count">${[6,8,10,15,20,30].map(n=>`<option ${n===s.count?'selected':''}>${n}</option>`).join('')}</select></label><label class="field">Tiempo para responder<select name="time">${[15,25,40,60].map(n=>`<option value="${n}" ${n===s.time?'selected':''}>${n} s</option>`).join('')}</select></label><label class="field">Dificultad<select name="difficulty">${[['easy','Suave'],['normal','Normal'],['hard','Desafiante']].map(([v,t])=>`<option value="${v}" ${v===s.difficulty?'selected':''}>${t}</option>`).join('')}</select></label></div><label class="field">Categoría de trivia<select name="category">${CATEGORIES.map(([v,t])=>`<option value="${v}" ${v===s.category?'selected':''}>${t}</option>`).join('')}</select></label><label class="check-row"><input type="checkbox" name="study" ${s.study?'checked':''}><span><b>Pausa para aprender</b><br>Avanza cuando terminen de leer la explicación.</span></label><details class="letter-settings"><summary>Letras que no saldrán en Bachillerato</summary><p class="hint">Marca las que quieras omitir. Bachillerato siempre empieza con 5 rondas de 1 minuto y permite sumar 3 rondas al terminar.</p><div class="omit-letters">${LETTERS.map(l=>`<label><input type="checkbox" name="omitLetters" value="${l}" ${(s.omitLetters||['K','Ñ','Q','W','X','Y','Z']).includes(l)?'checked':''}><span>${l}</span></label>`).join('')}</div></details>`;}
function bindSettings(form){
 const panel=form.querySelector('.garage8')
 if(panel)for(const [key,fallback] of Object.entries({motorStart:0,motorSeries:5,motorDifficulty:'normal',motorWeather:'clear'})){const pick=panel.querySelector('[name='+key+']');if(pick)pick.value=String((form.id==='room-settings'?room?.settings?.[key]:null)??fallback)}
 let dispose=null
 const release=()=>{dispose?.();dispose=null}
 if(panel)$('#dialog').addEventListener('close',release,{once:true})
 const select=form.querySelector('[name="mode"]');const refresh=()=>{const mode=select.value;const motorFields=form.querySelector('.motor-lobby-settings');if(motorFields){motorFields.hidden=mode!=='motor';motorFields.querySelectorAll('select').forEach(el=>el.disabled=motorFields.hidden)}
 if(panel){
   panel.hidden=mode!=='motor'
   if(panel.hidden)release()
   else if(!dispose)dispose=garagePicker(panel,preference(),reduced)
 }
 for(const [key,show] of Object.entries({votePack:mode==='vote',voteRounds:mode==='vote',crossRoute:mode==='cross',crossPace:mode==='cross',snakeMap:mode==='snake-online',snakeSpeed:mode==='snake-online',crownMap:mode==='crown',floorMap:mode==='floor',towerStyle:mode==='tower',blindVariant:mode==='blind',blindDifficulty:mode==='blind',footballSize:mode==='football',footballTime:mode==='football',footballPitch:mode==='football',footballDifficulty:mode==='football',bowlingVariant:mode==='bowling',poolVariant:mode==='pool',dominoMax:mode==='domino',dominoSeats:mode==='domino'&&!!form.querySelector('[value=solo]'),duelGoal:mode==='duel-online',duelTheme:mode==='duel-online',variant:mode==='ludo',seats:mode==='ludo'&&!!form.querySelector('[value=solo]'),count:!isRush(mode)&&!['galeria','blind','football','bowling','pool','domino','duel-online','motor','ludo','race','golf','bingo','bachillerato','karaoke'].includes(mode),time:!isRush(mode)&&!['galeria','blind','football','bowling','pool','domino','duel-online','motor','ludo','race','golf','impostor','bingo','bachillerato','karaoke'].includes(mode),difficulty:['trivia','party','numbers','memory','sequence','balance'].includes(mode),category:['party','trivia'].includes(mode),study:!isRush(mode)&&!['galeria','blind','football','bowling','pool','domino','duel-online','ludo','motor','race','golf','bingo','bachillerato','karaoke','impostor'].includes(mode)})){form.querySelector(`[name="${key}"]`).closest('label').hidden=!show;}form.querySelector('.letter-settings').hidden=mode!=='bachillerato';const blindReference=form.querySelector('.blind-reference');if(blindReference){blindReference.hidden=mode!=='blind'||form.id!=='setup-form';if(blindReference.hidden)blindReference.open=false;}const shared=form.querySelector('[value="shared"]'),solo=form.querySelector('[value="solo"]'),snakeLocal=form.querySelector('[value="snake-local"]');if(snakeLocal)snakeLocal.hidden=mode!=='snake-online';if(shared)shared.hidden=!['galeria','impostor','ludo'].includes(mode);if(solo){solo.hidden=['vote','snake-online','galeria','duel-online','impostor','karaoke'].includes(mode);solo.textContent=['pool','domino','ludo'].includes(mode)?'Jugar contra la máquina':'Jugar en solitario';}
 if(form.id==='setup-form'){
   const m=MODES.find(g=>g.id===mode);
   $('#modal-title').textContent=m.name;
   const intro=form.previousElementSibling
   const played=readProgress().filter(row=>!row.cup&&row.completed&&row.mode===mode)
   const best=played.reduce((points,row)=>Math.max(points,Number(row.score)||0),0)
   const blindRecord=mode==='blind'?blindPersonalRecords(played,form.querySelector('[name=blindVariant]').value,form.querySelector('[name=blindDifficulty]').value):null;
   const recordHTML=blindRecord?'<div class="blind-record-summary">'+Object.entries(blindRecord).map(([kind,v])=>'<span><small>'+ (kind==='solo'?'Individual':'En línea')+'</small><strong>'+ (v?v.points.toLocaleString('es-CL')+' pts':'Sin marca')+'</strong>'+(v?'<small>'+v.wpm+' ppm · '+v.played+(v.played===1?' partida':' partidas')+'</small>':'')+'</span>').join('')+'</div>':'';
   intro.innerHTML=`<img src="${coverPath(mode)}" alt=""><div><small>${mode==='vote'?voteDuration(form.querySelector('[name=voteRounds]').value)/1000+' s':esc(m.minutes)} · ${mode==='snake-online'?'2 jugadores':isRush(mode)?(mode==='vote'?'2–':'1–')+rushLimit(mode)+' jugadores': ['ludo','domino'].includes(mode)?'1–4 jugadores':mode==='duel-online'?'2 jugadores':mode==='pool'?'1–2 jugadores':mode==='galeria'?'2–30 jugadores':mode==='impostor'?'3–30 jugadores':'Hasta 30 jugadores'}</small><p>${esc(m.desc)}</p>${mode==='blind'?recordHTML:best?`<b>★ ${mode==='vote'?'Tu mayor participación · '+Math.floor(best/10)+' votos':'Tu mejor puntaje · '+best.toLocaleString('es-CL')}</b>`:''}</div>`;
 }
 const pitchPreview=form.querySelector('.football-pitch-preview');if(pitchPreview){pitchPreview.hidden=mode!=='football';if(!pitchPreview.hidden){const chosen=form.querySelector('[name="footballPitch"]');pitchPreview.innerHTML='<div class="football-arena-picks">'+Object.entries(FOOTBALL_ARENAS).map(([id,a])=>'<button type="button" data-fb-pitch="'+id+'" class="'+(chosen.value===id?'selected':'')+'" aria-pressed="'+String(chosen.value===id)+'" style="--fb-sky:'+a.sky+';--fb-grass:'+a.turf[0]+';--fb-grass2:'+a.turf[1]+';--fb-stand:'+a.stand[0]+'"><span class="football-arena-mini"><i></i></span><b>'+a.icon+' '+esc(a.name)+'</b></button>').join('')+'</div>';for(const b of pitchPreview.querySelectorAll('[data-fb-pitch]'))b.onclick=()=>{chosen.value=b.dataset.fbPitch;chosen.dispatchEvent(new Event('change',{bubbles:true}))}}}
 const mapSelect=form.querySelector('[name="crownMap"]'),preview=form.querySelector('.crown-map-preview');
 if(preview){preview.hidden=mode!=='crown';if(!preview.hidden){preview.innerHTML=crownMapPreview(mapSelect.value);}}
 const floorPreview=form.querySelector('.floor-map-preview');if(floorPreview){floorPreview.hidden=mode!=='floor';if(!floorPreview.hidden)floorPreview.innerHTML=floorMapPreview(form.querySelector('[name="floorMap"]').value)}
 const votePreview=form.querySelector('.vote-pack-preview');if(votePreview){votePreview.hidden=mode!=='vote';if(!votePreview.hidden){const pick=form.querySelector('[name="votePack"]'),selected=votePackInfo(pick.value);votePreview.innerHTML='<div class="vote-pack-grid">'+Object.entries(VOTE_PACKS).map(([key,p])=>'<button type="button" data-vote-pack="'+key+'" aria-pressed="'+String(key===pick.value)+'" class="'+(key===pick.value?'selected':'')+'"><span>'+p.icon+'</span><b>'+esc(p.name)+'</b></button>').join('')+'</div><small>'+esc(selected.desc)+'</small>';for(const button of votePreview.querySelectorAll('[data-vote-pack]'))button.onclick=()=>{pick.value=button.dataset.votePack;pick.dispatchEvent(new Event('change',{bubbles:true}));};}}
 const crossPreview=form.querySelector('.cross-route-preview');if(crossPreview){crossPreview.hidden=mode!=='cross';if(!crossPreview.hidden){const pick=form.querySelector('[name="crossRoute"]'),info=CROSS_ROUTES[pick.value];crossPreview.innerHTML='<div class="cross-route-grid">'+Object.entries(CROSS_ROUTES).map(([k,v])=>'<button type="button" data-cross-route="'+k+'" aria-pressed="'+String(k===pick.value)+'" class="'+(k===pick.value?'selected':'')+'" style="--cross-route:'+v.palette[2]+';--cross-accent:'+v.palette[0]+'"><span>'+v.icon+'</span><b>'+esc(v.name)+'</b></button>').join('')+'</div><small>'+esc(info?info.desc:'Una ruta distinta según la serie de partida.')+'</small>';for(const b of crossPreview.querySelectorAll('[data-cross-route]'))b.onclick=()=>{pick.value=pick.value===b.dataset.crossRoute?'random':b.dataset.crossRoute;pick.dispatchEvent(new Event('change',{bubbles:true}));};}}
 const snakePreview=form.querySelector('.snake-map-preview');if(snakePreview){snakePreview.hidden=mode!=='snake-online';if(!snakePreview.hidden){const pick=form.querySelector('[name="snakeMap"]'),m=SERPENT_MAPS[serpentMap(pick.value)];snakePreview.innerHTML='<div class="snake-map-grid">'+Object.entries(SERPENT_MAPS).map(([id,v])=>'<button type="button" data-snake-map="'+id+'" aria-pressed="'+String(id===pick.value)+'" class="'+(id===pick.value?'selected':'')+'" style="--snake-preview:'+v.palette[0]+';--snake-preview-accent:'+v.palette[2]+'"><span>'+v.icon+'</span><b>'+esc(v.name)+'</b></button>').join('')+'</div><small>'+esc(m.desc)+'</small>';for(const b of snakePreview.querySelectorAll('[data-snake-map]'))b.onclick=()=>{pick.value=b.dataset.snakeMap;pick.dispatchEvent(new Event('change',{bubbles:true}));};}}
 const towerPreview=form.querySelector('.tower-style-preview');if(towerPreview){towerPreview.hidden=mode!=='tower';if(!towerPreview.hidden){const selectStyle=form.querySelector('[name="towerStyle"]');towerPreview.innerHTML=towerStylePreview(selectStyle.value,true);for(const choice of towerPreview.querySelectorAll('[data-tower-style-choice]'))choice.onclick=()=>{selectStyle.value=choice.dataset.towerStyleChoice===selectStyle.value?'random':choice.dataset.towerStyleChoice;selectStyle.dispatchEvent(new Event('change',{bubbles:true}));}}}
 };select.addEventListener('change',refresh);form.querySelector('[name="crownMap"]')?.addEventListener('change',refresh);form.querySelector('[name="floorMap"]')?.addEventListener('change',refresh);form.querySelector('[name="towerStyle"]')?.addEventListener('change',refresh);form.querySelector('[name="crossRoute"]')?.addEventListener('change',refresh);form.querySelector('[name="crossPace"]')?.addEventListener('change',refresh);form.querySelector('[name="snakeMap"]')?.addEventListener('change',refresh);form.querySelector('[name="snakeSpeed"]')?.addEventListener('change',refresh);form.querySelector('[name="votePack"]')?.addEventListener('change',refresh);form.querySelector('[name="voteRounds"]')?.addEventListener('change',refresh);form.querySelector('[name="blindVariant"]')?.addEventListener('change',refresh);form.querySelector('[name="blindDifficulty"]')?.addEventListener('change',refresh);form.querySelector('[name="footballPitch"]')?.addEventListener('change',refresh);refresh();}
const readSettings=form=>{const fd=new FormData(form),d=Object.fromEntries(fd);if(d.mode==='bachillerato'&&fd.getAll('omitLetters').length===LETTERS.length)throw new Error('Deja al menos una letra disponible.');return validSettings({...d,countIn:true,study:d.study==='on',omitLetters:fd.getAll('omitLetters')});};
function celebrateResult(result){
 if(!result.firstCompletion)return
 const rows=readProgress(),before=journey(summarizeProgress(rows.filter(r=>r.id!==result.row.id))),after=journey(summarizeProgress(rows))
 const earned=after.medals.filter((m,i)=>m.earned&&!before.medals[i].earned).map(m=>m.name)
 const message=['+'+(after.xp-before.xp)+' XP']
 if(after.level>before.level)message.push('¡Subiste al nivel '+after.level+'!')
 if(earned.length)message.push('🏅 '+earned.join(' y '))
 if(['tower','vote','snake-online','cross','hockey','formula','blind','football','motor'].includes(result.row.mode)){
  const spec=result.row.mode, pattern=spec==='tower'?/Arquitecto|Pulso perfecto|Cimientos firmes|Rascacielos/:spec==='vote'?/Presente|Maratón de amigos|Pandilla constante|Explorador/:spec==='snake-online'?/Rey de la cosecha|Cazador dorado|Escamas intactas|Explorador de arenas/:spec==='hockey'?/Goleador de hielo|Portería invicta|Rebote maestro|Tour de pistas|Desafío experto/:spec==='formula'?/Piloto limpio|Bandera dorada|Gran tour GP|Punta de velocidad/:spec==='blind'?/Dedos rápidos|Precisión ·|Teclado perfecto|Tres dificultades|Colección · 50/:spec==='football'?/Goleador|Asistente|Muro defensivo|Pase maestro|Hat-trick|Tour de estadios/:spec==='motor'?/Piloto de costa|Turbo maestro|Derrape experto|A milímetros|Gran tour|Velocidad prisma/:/Llegué a la meta|Corredor relámpago|Intacto|Explorador urbano/;
  const next=progressGameMedals(rows).find(x=>x.mode===spec),prior=progressGameMedals(rows.filter(r=>r.id!==result.row.id)).find(x=>x.mode===spec);
  const special=gameMedals(next||{}).filter(m=>pattern.test(m.name)&&!gameMedals(prior||{}).some(v=>v.name===m.name));
  if(special.length)message.push('🏅 '+special.map(m=>m.name).join(' y '));
 }
 toast(message.join(' · '))
}
function saveArcadeResult(row){
 const result=upsertProgress(row)
 celebrateResult(result)
 cloud.schedule()
 return result
}
const newGames={hockey:hockeyView,formula:gpView,snake:snakeView,partes:partsView,galeria:passGallery}
function openArcade(id,options={}){
 if(room)return
 cleanup();view=id;specialKind=id
 document.body.dataset.game=id;document.body.classList.add('in-match')
 navActive('games');window.scrollTo(0,0)
 const exit=()=>options.fromPulso?feel():navigate('games')
 function record(score,total,detail,kind='solo',win=null,extra=null,stableId=null){
   const date=Date.now(),recordId=id==='partes'&&partsRecordKey(stableId)||id==='galeria'&&typeof stableId==='string'&&/^[-a-z0-9]{8,64}$/i.test(stableId)&&id+':'+stableId||id+':'+date
   saveArcadeResult({id:recordId,mode:id,date,kind,score,total,correct:0,streak:0,detail,accuracy:false,win,completed:true,final:true,...(id==='hockey'&&extra?{hockeyStats:extra}:id==='formula'&&extra?{formulaStats:extra}:id==='snake'&&extra?{snakeRetroStats:extra}:id==='partes'&&extra?{partsStats:extra}:id==='galeria'&&extra?{galleryStats:extra}:{})})
 }
 Audio.setScene(id);specialView=newGames[id](main,{exit,record,reduced,...(['hockey','galeria'].includes(id)?{profile}:id==='snake'?{profileScope:()=>cloud.accountId||'guest',history:()=>readProgress()}:id==='partes'?{profileScope:()=>cloud.accountId||'guest'}:{}),online:(m,d)=>setup('snake-online','online',retroDuelSettings(m,d)),...options})
}
function setup(id='party',intent=null,snakeDefaults=null){if(['hockey','formula','snake','partes'].includes(id))return openArcade(id);if(['duel-online','snake-online','vote'].includes(id))intent='online';if(id==='duel'){openDuel();return;}if(id==='cruci'){openCrossword();return;}const m=mode(id);if(id==='karaoke'&&!intent){navigate('karaoke');return;}modal(m.name,`<div class="setup-art"></div><form id="setup-form">${garageUI()}${settingsFields({mode:id,count:8,time:25,difficulty:'normal',category:'chile',study:true,...(id==='snake-online'&&snakeDefaults?{snakeMap:serpentMap(snakeDefaults.snakeMap),snakeSpeed:serpentSpeed(snakeDefaults.snakeSpeed)}:{})})}${cloud.configured?'':`<label class="field guest-alias">Apodo para jugar en línea<input class="input" name="guestName" value="${guestAlias()}" maxlength="20" autocomplete="off"></label>`}<div class="dialog-actions">${intent!=='online'?'<button class="btn btn-primary" type="submit" value="shared">Un teléfono para todos</button><button class="btn btn-primary" type="submit" value="solo">Jugar en solitario</button>':''}<button class="btn ${intent==='online'?'btn-primary':'btn-outline'}" type="submit" value="online">Crear sala para el grupo</button><button class="btn btn-outline" type="submit" value="snake-local" hidden>Duelo local · 2 jugadores</button></div><p class="error-text" id="setup-error"></p></form>`);bindSettings($('#setup-form'));$('#setup-form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;const label=button.textContent;const feedback=$('#setup-error');feedback.textContent='';if(button.value==='online')button.textContent='Creando sala…';try{const s=readSettings(e.target);if(button.value==='snake-local'){if(s.mode!=='snake-online')throw Error('Elige Serpiente para el duelo local.');$('#dialog').close();openArcade('snake',{localDuel:true,initialMode:{neon:'classic',oasis:'wrap',ruins:'maze'}[serpentMap(s.snakeMap)],initialDifficulty:{relax:'easy',normal:'normal',turbo:'turbo'}[serpentSpeed(s.snakeSpeed)]});return;}if(s.mode==='ludo'&&button.value!=='online'){s.seats=+e.target.elements.seats.value;s.pass=button.value==='shared';}else if(button.value==='shared'){$('#dialog').close();if(s.mode==='galeria')openArcade('galeria');else sharedSetup(s);return;}if(button.value==='online'){await prepareRoomProfile();const r=await api('create',{...roomIdentityFields(e.target.elements.guestName?.value),vehicle:preference(),settings:s},null);enterOnline(r);}else await startLocal(s);$('#dialog').close();}catch(err){if(button.value==='online')roomError(feedback,err,e.target.elements.mode.value);else feedback.textContent=err.message;}finally{button.disabled=false;button.textContent=label;}};}
function editProfile(options={}){
 const first=!!options.first,inLobby=room?.phase==='lobby',canSwitch=!room&&!session.get()?.token;let look=sanitizeLook(inLobby?me()?.look:profile.look),preview,finished=false;
 const d=modal(first?'¡Bienvenido a GameQuiz!':'Tu perfil y vestidor',`${canSwitch?`<details class="cloud-profile-panel" id="profile-login"><summary>¿Ya tienes una cuenta? Iniciar sesión</summary><form id="login-profile-form"><label class="field">Nombre de perfil<input class="input" name="name" autocomplete="username" maxlength="20" required></label><label class="field">Contraseña<input class="input" name="password" type="password" autocomplete="current-password" maxlength="128" required></label><button class="btn btn-primary full" type="submit">Iniciar sesión</button><p class="hint">Solo si configuraste una contraseña. No usamos correo electrónico. También puedes recuperar una cuenta con su clave privada.</p><p id="login-feedback" class="error-text" role="status"></p></form></details>`:''}<form id="profile-form" class="cloud-profile-form"><p class="muted">${first?'Elige tu nombre y tu avatar. Lo llevarás contigo en los juegos y podrás compartir tus logros con tus amigos.':'Personaliza el avatar que te representa en los juegos.'}</p><div class="avatar-showcase"><div id="character-preview" class="profile-stage"></div><span class="avatar-live-tag">VESTIDOR 3D</span><div class="avatar-turn-controls"><button type="button" data-avatar-turn="-1" aria-label="Girar avatar a la izquierda">↶</button><button type="button" data-avatar-turn="1" aria-label="Girar avatar a la derecha">↷</button></div></div><div class="avatar-emotes"><div class="avatar-emote-title"><b>Prueba sus emotes</b><span id="avatar-emote-status" role="status">14 expresiones · toca para probar</span></div><div class="avatar-emote-list" role="group" aria-label="Emotes del avatar">${EMOTE_CHOICES.map(([k,e,n])=>`<button type="button" class="avatar-emote" data-preview-emote="${k}" aria-pressed="false"><span>${e}</span><small>${n}</small></button>`).join('')}</div></div><label class="field">Tu nombre<input class="input" name="name" maxlength="20" placeholder="Ej. Vale" value="${esc(inLobby?me()?.name:profile.name==='Jugador'&&first?'':profile.name)}" ${inLobby?'readonly':''} required autocomplete="nickname"></label><label class="field">Elige tu avatar · 40 personajes</label><div class="character-picker profile-portraits">${CHARACTERS.map(c=>`<button type="button" data-character="${c.id}" class="${c.id===look.character?'selected':''}" aria-pressed="${c.id===look.character}" title="${esc(c.name)}">${portrait({...look,character:c.id,color:c.color})}<small>${esc(c.name)}</small></button>`).join('')}</div><div class="color-picker">${COLORS.map(c=>`<button type="button" data-color="${c}" style="--swatch:${c}" aria-label="Color ${c}" class="${c===look.color?'selected':''}"></button>`).join('')}</div><div class="form-grid"><label class="field">Ropa<select id="look-outfit">${OUTFITS.map(o=>`<option ${o===look.outfit?'selected':''}>${o}</option>`).join('')}</select></label><label class="field">Accesorio<select id="look-accessory">${[['none','Sin accesorio'],['glasses','Lentes'],['crown','Corona'],['headphones','Audífonos'],['bow','Lazo'],['visor','Visera'],['scarf','Bufanda']].map(([v,n])=>`<option value="${v}" ${v===look.accessory?'selected':''}>${n}</option>`).join('')}</select></label></div><label class="check-row cloud-share-setting"><input type="checkbox" name="shareProgress" ${profile.shareProgress!==false?'checked':''}><span><b>Mostrar mi progreso en salas y ranking</b><br><small>Se podrá buscar tu nombre y ver tu avatar, nivel, medallas y totales por juego. Tu historial y clave permanecen privados.</small></span></label><button class="btn btn-primary full" type="submit">${first?'Crear mi perfil':'Guardar cambios'}</button><p id="profile-name-feedback" class="error-text" role="alert"></p><p class="hint">Tu nombre es único. Si no hay internet, queda provisional hasta sincronizar. Tus puntos se guardan en este dispositivo incluso sin conexión.</p></form><div class="cloud-profile-panel"><p class="cloud-profile-status" role="status" data-cloud-status>${esc(cloudLabel())}</p><button type="button" class="btn btn-outline full" id="sync-profile">Sincronizar ahora</button>${cloud.credential&&cloud.profile.shareProgress!==false?'<button type="button" class="btn btn-outline full" id="share-profile">Compartir mi perfil público</button>':''}${!canSwitch?'<p class="hint">Puedes cambiar de perfil al salir de la sala.</p>':`<details id="profile-security"><summary>Seguridad y contraseña</summary><p id="security-status" class="hint" role="status">Abre para consultar tu cuenta.</p><form id="security-form" hidden><label class="field" id="security-current-field" hidden>Contraseña actual<input class="input" name="currentPassword" type="password" autocomplete="current-password" maxlength="128"></label><label class="field">Nueva contraseña<input class="input" type="password" name="password" autocomplete="new-password" minlength="15" maxlength="128" required></label><label class="field">Repetir contraseña<input class="input" type="password" name="confirm" autocomplete="new-password" minlength="15" maxlength="128" required></label><button class="btn btn-primary full" type="submit">Guardar contraseña</button><p class="hint">Usa entre 15 y 128 caracteres. Se guarda solo un verificador irreversible; no guardamos tu contraseña en este dispositivo. No existe recuperación por correo: conserva tu clave privada.</p></form><button class="btn btn-outline full" id="logout-profile" type="button" hidden>Cerrar sesión en este dispositivo</button><form id="revoke-form" hidden><label class="field" id="revoke-current-field" hidden>Confirma con tu contraseña<input class="input" name="currentPassword" type="password" autocomplete="current-password" maxlength="128"></label><button class="btn btn-outline full" type="submit">Cerrar todas las sesiones con contraseña</button><p class="hint">Tu clave privada de recuperación seguirá funcionando.</p></form></details><details id="profile-recovery"><summary>Mi clave privada · recuperar perfil</summary><p class="muted">Guarda esta clave para recuperar tu nombre, avatar y progreso en otro dispositivo. No la compartas. Cuando entras con contraseña, la clave privada no se puede mostrar; usa tu copia anterior.</p><button type="button" class="btn btn-outline full" id="reveal-profile-key" ${cloud.credentialType==='session'?'hidden':''}>Mostrar mi clave</button><div id="private-key" hidden><label class="field">Clave de recuperación<input class="input" id="recovery-key-value" readonly spellcheck="false" autocomplete="off"></label><button type="button" class="btn btn-outline full" id="copy-profile-key">Copiar clave</button></div><label class="field">¿Ya tienes una clave? <input id="restore-profile-key" class="input" type="password" placeholder="Pega tu clave privada" autocomplete="off" autocapitalize="none" spellcheck="false"></label><p class="hint">Al recuperar otro perfil, sus partidas se cargarán aquí. El progreso de este dispositivo se conservará como respaldo local separado.</p><button type="button" class="btn btn-outline full" id="restore-profile">Recuperar perfil</button><p id="restore-feedback" class="error-text" role="status"></p>${storage.get('gq-profile-device-backups',[]).length?'<button type="button" class="btn btn-outline full" id="download-profile-backup">Descargar respaldo local anterior</button>':''}</details>`}</div>${first?'<button type="button" id="defer-profile" class="btn btn-text full">Más tarde</button>':''}`);
 const draw=()=>{preview?.destroy();preview=createCharacterStage($('#character-preview'),[{id:'preview',name:characterFor(look).name,look}],{reduced,me:'preview'});};draw();
 const tryEmote=kind=>{const found=EMOTE_CHOICES.find(e=>e[0]===kind);if(!found)return;preview?.playEmote?.('preview',kind);$('#avatar-emote-status').textContent=found[2];document.querySelectorAll('[data-preview-emote]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.previewEmote===kind)));};
 d.addEventListener('close',()=>{preview?.destroy();if(first&&!finished)cloud.dismiss();if(first&&options.after)options.after();if(view==='progress'&&!room)progress();},{once:true});
 $('#profile-form').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.avatarTurn){if(!preview?.rotateView?.(+b.dataset.avatarTurn*Math.PI/6))toast('Vista 3D no disponible en este dispositivo');return;}if(b?.dataset.previewEmote){Audio.sfx('tap');tryEmote(b.dataset.previewEmote);return;}if(b?.dataset.character){look.character=b.dataset.character;document.querySelectorAll('#profile-form [data-character]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b));});draw();tryEmote('wave');}if(b?.dataset.color){look.color=b.dataset.color;document.querySelectorAll('#profile-form [data-color]').forEach(x=>x.classList.toggle('selected',x===b));draw();}};
 $('#look-outfit').onchange=e=>{look.outfit=e.target.value;draw();};$('#look-accessory').onchange=e=>{look.accessory=e.target.value;draw();};
 $('#profile-form').onsubmit=async e=>{e.preventDefault();const name=new FormData(e.target).get('name').trim();if(!name)return;const b=e.target.querySelector('[type=submit]');b.disabled=true;try{
   if(inLobby&&token)await action({type:'look',look});
   const feedback=$('#profile-name-feedback');feedback.textContent='';
   profile=cloud.configure({name,look,shareProgress:e.target.elements.shareProgress.checked});updateProfile();
   if(navigator.onLine){await cloud.sync();if(cloud.nameConflict){feedback.textContent='Ese nombre ya está ocupado. Prueba otro; no perderás tus puntos.';e.target.elements.name.focus();return;}}
   finished=true;d.close();toast(cloud.status==='synced'?'Perfil guardado. Nombre reservado y progreso sincronizado.':'Perfil y puntos guardados aquí. El nombre se confirmará cuando vuelva la conexión.');if(!room&&view==='home')home();
  }catch(err){toast(err.message)}finally{b.disabled=false}};
 $('#sync-profile').onclick=async e=>{const b=e.currentTarget;if(!cloud.configured){toast('Guarda primero tu nombre y avatar.');return;}b.disabled=true;await cloud.sync();b.disabled=false;refreshCloudLabel();};
 if($('#reveal-profile-key'))$('#reveal-profile-key').onclick=async()=>{if(!cloud.recoveryCredential){if(cloud.configured&&!cloud.credential)await cloud.sync();if(!cloud.recoveryCredential){toast('No hay una clave de recuperación visible en esta sesión.');return;}}const panel=$('#private-key');panel.hidden=!panel.hidden;$('#recovery-key-value').value=panel.hidden?'':cloud.recoveryCredential;$('#reveal-profile-key').textContent=panel.hidden?'Mostrar mi clave':'Ocultar mi clave';};
 if($('#copy-profile-key'))$('#copy-profile-key').onclick=async()=>{try{if(!cloud.recoveryCredential)return;await navigator.clipboard.writeText(cloud.recoveryCredential);toast('Clave privada copiada.')}catch{const el=$('#recovery-key-value');el.focus();el.select();toast('Selecciona y copia la clave.')}};
 if($('#restore-profile'))$('#restore-profile').onclick=()=>{const feedback=$('#restore-feedback'),input=$('#restore-profile-key'),key=input.value.trim();input.value='';if(!key){feedback.textContent='Escribe tu clave privada.';return;}if(key.startsWith('gqs1.')){feedback.textContent='Esa es una sesión, no una clave de recuperación.';return;}if(!confirm('¿Recuperar este perfil? Tus partidas actuales se guardarán en un respaldo separado.'))return;withAccount(null,async()=>{feedback.textContent='Recuperando tu perfil…';try{profile=await cloud.recover(key);finished=true;updateProfile();d.close();if(view==='home')home();toast('Perfil y progreso recuperados.');}catch(err){feedback.textContent=authError(err)}})};
 // Account-changing actions are serialized and block dialog dismissal so that games
 // and existing guest rows cannot start using the wrong account.
 let accountBusy=false;
 const withAccount=async (form,work)=>{
  if(accountBusy)return;accountBusy=true;const close=$('#close-dialog'),cancel=e=>e.preventDefault();
  const controls=Array.from(d.querySelectorAll('button,input,select')).filter(el=>!el.disabled);
  controls.forEach(el=>el.disabled=true);close.disabled=true;d.addEventListener('cancel',cancel);
  try{return await work()}finally{controls.forEach(el=>el.disabled=false);close.disabled=false;accountBusy=false;d.removeEventListener('cancel',cancel)}
 }
 function authError(err){if(['PASSWORD_WEAK','PASSWORD_LENGTH','PASSWORD_UNAVAILABLE'].includes(err?.code))return err.message;return err?.status===401||err?.status===403?'No se pudo verificar la cuenta o contraseña.':err?.status===429?'Demasiados intentos. Espera un momento.':err?.status===400?'Revisa los datos ingresados.':err?.status===409?'La cuenta cambió. Vuelve a intentarlo.':'No se pudo completar la solicitud. Revisa tu conexión.'}
 const loginForm=$('#login-profile-form');
 if(loginForm)loginForm.onsubmit=e=>{e.preventDefault();const name=loginForm.elements.name.value.trim(),password=loginForm.elements.password.value;loginForm.elements.password.value='';const feedback=$('#login-feedback');if(!confirm('¿Entrar a esta cuenta? Las partidas actuales se guardarán como respaldo local separado, sin mezclarse con esta cuenta.'))return;
  withAccount(loginForm,async()=>{feedback.textContent='Iniciando sesión…';try{profile=await cloud.login(name,password);finished=true;updateProfile();d.close();if(view==='home')home();toast('Sesión iniciada. Cargamos tu propio progreso.')}catch(err){feedback.textContent=authError(err)}})
 }
 const securityPanel=$('#profile-security'),securityForm=$('#security-form'),revokeForm=$('#revoke-form');
 async function securityStatus(){
  const feedback=$('#security-status');if(!feedback)return;
  securityForm.hidden=true;revokeForm.hidden=true;$('#logout-profile').hidden=!cloud.credential;
  if(!cloud.credential){feedback.textContent='Crea y sincroniza tu perfil antes de configurar una contraseña.';return}
  feedback.textContent='Consultando seguridad…';
  try{
   const state=await cloud.security();if(!feedback.isConnected)return;
   feedback.textContent=state.passwordEnabled?'Contraseña configurada · puedes cambiarla.':'Tu cuenta aún no tiene contraseña.';
   securityForm.hidden=false;revokeForm.hidden=!state.passwordEnabled;
   const requires=state.credentialType==='session';$('#security-current-field').hidden=!requires;securityForm.elements.currentPassword.required=requires;
   $('#revoke-current-field').hidden=!requires;revokeForm.elements.currentPassword.required=requires;
  }catch(err){feedback.textContent=authError(err)}
 }
 if(securityPanel)securityPanel.ontoggle=()=>{if(securityPanel.open&&!accountBusy)securityStatus()};
 if(securityForm)securityForm.onsubmit=e=>{e.preventDefault();const {password,confirm:again,currentPassword}=securityForm.elements;const secret=password.value,old=currentPassword.value,feedback=$('#security-status');if(secret!==again.value){feedback.textContent='Las contraseñas no coinciden.';return;}password.value='';again.value='';currentPassword.value='';withAccount(securityForm,async()=>{feedback.textContent='Guardando contraseña…';try{await cloud.security({password:secret,...(old?{currentPassword:old}:{})});await securityStatus();feedback.textContent='✓ Contraseña guardada. Las sesiones anteriores con contraseña se cerraron.'}catch(err){feedback.textContent=authError(err)}})};
 if($('#logout-profile'))$('#logout-profile').onclick=()=>{if(!confirm('¿Cerrar sesión? Tu progreso de esta cuenta quedará respaldado en este dispositivo y tendrás que iniciar sesión o recuperar tu clave para volver.'))return;withAccount(null,async()=>{try{await cloud.logout();finished=true;d.close();if(view==='home')home();toast('Sesión cerrada. Tu progreso anterior quedó respaldado.')}catch(err){$('#security-status').textContent=authError(err)}})};
 if(revokeForm)revokeForm.onsubmit=e=>{e.preventDefault();const currentPassword=revokeForm.elements.currentPassword.value;revokeForm.reset();if(!confirm('¿Cerrar todas las sesiones abiertas con contraseña? La clave privada seguirá funcionando.'))return;withAccount(revokeForm,async()=>{try{await cloud.logout({revoke:true,currentPassword});if(!cloud.credential){finished=true;d.close();if(view==='home')home()}else await securityStatus();toast('Sesiones con contraseña cerradas.')}catch(err){$('#security-status').textContent=authError(err)}})};
 if($('#share-profile'))$('#share-profile').onclick=()=>sharePayload({title:profile.name+' · GameQuiz',text:'Mira mis medallas y progreso en GameQuiz',url:profileShareURL(location.href,profile.name)},'Compartir perfil');
 if($('#download-profile-backup'))$('#download-profile-backup').onclick=()=>download('GameQuiz-progreso-respaldo.json',JSON.stringify(storage.get('gq-profile-device-backups',[]),null,2),'application/json');
 if($('#defer-profile'))$('#defer-profile').onclick=()=>d.close();
}
function joinDialog(code='',onJoined=null){const dialog=modal('Tu grupo te espera',`<form id="join-form"><label class="field">Tu nombre<input class="input" name="name" maxlength="20" placeholder="Tu apodo" value="${!cloud.configured?guestAlias():esc(profile.name)}" ${cloud.credential?'readonly':''} required></label><label class="field">Código de 5 caracteres<input class="input input-code" name="code" maxlength="5" minlength="5" pattern="[A-Za-z0-9]{5}" value="${esc(code)}" placeholder="ABCDE" autocapitalize="characters" autocomplete="off" required></label><button class="btn btn-primary full" type="submit">Entrar a la sala</button><p class="error-text" id="join-error"></p><p class="hint">¿Tienes un código de 4 letras de una sala clásica? <a href="classic.html"><u>Entra aquí</u></a>.</p></form>`);$('#join-form').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button'),close=$('#close-dialog'),blockCancel=event=>event.preventDefault();if(b.disabled)return;b.disabled=true;close.disabled=true;dialog.addEventListener('cancel',blockCancel);try{const d=Object.fromEntries(new FormData(e.target));if(cloud.configured&&!cloud.credential&&d.name.trim()!==profile.name)profile=cloud.configure({name:d.name,look:profile.look,shareProgress:profile.shareProgress});await prepareRoomProfile();const r=await api('join',{...d,...roomIdentityFields(d.name),vehicle:preference()},null);updateProfile();enterOnline(r);onJoined?.();dialog.close();}catch(err){const error=$('#join-error');if(error)roomError(error,err,null,e.target.elements.code.value);}finally{b.disabled=false;close.disabled=false;dialog.removeEventListener('cancel',blockCancel);}};}
async function loadBank(category){if(['learn','english'].includes(category))return[];const r=await fetch(`data/${category}.json`);if(!r.ok)throw new Error('No se pudo cargar la categoría.');return(await r.json()).questions||[];}
async function startLocal(settings){settings={...settings,countIn:true};const parent=view;
 const bank=['party','trivia'].includes(settings.mode)?await loadBank(settings.category):[];
 if(parent!==view)return;
 cleanup();pausedAt=0;lastQuestion='';lastResult='';currentCup=null;
 localRoom=createMatch({code:'SOLO',seed:settings.day?+settings.day:settings.challengeSeed??Math.floor(Math.random()*2147483647),settings});addPlayer(localRoom,{id:'local',...profile,vehicle:settings.mode==='motor'&&settings.motorVehicle?model(settings.motorVehicle).id:preference()});
 if(settings.mode==='ludo'){
   for(let i=1;i<(settings.seats||2);i++){
     let name=settings.pass?'Jugador '+(i+1):['Lima','Chispa','Chicle'][i-1]
     if(name.toLowerCase()===profile.name.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').toLowerCase())name+=' II'
     addPlayer(localRoom,{id:'seat'+i,name})
   }
 }
 begin(localRoom,Date.now(),bank,settings.day||settings.practice?[]:quizRecent(settings.category));offset=0;renderKey='';view='room';accept(snapshot(localRoom,'local'));}
function enterOnline(data){deferredRoom=null;stopStream();polling=!!data.poll;localRoom=null;token=data.token;session.set({token,code:data.state.code});view='room';renderKey='';accept(data.state);connectStream();}
async function pollState(generation,attempt=0){
 if(!token||generation!==streamGeneration)return;
 const requested=Date.now();
 try{
   const result=await api('state?since='+room.version);
   if(generation!==streamGeneration||!token)return;
   connection('');
   const received=Date.now(),fresh=result.state&&result.state.version>=room.version;
   if(fresh)accept(result.state,{requestedAt:requested,receivedAt:received});
   if(result.state?.version===room.version||result.serverNow){
    if(['fruit','tower','snake-online','cross'].includes(room.settings.mode)){if(!fresh)calibrateFruitClock(room,requested,received,result.serverNow??result.state?.serverNow);}
    else offset=(result.serverNow??result.state.serverNow)-(received+requested)/2;
   }
   const distance=['countdown','duel-countdown'].includes(room.phase)?room.startedAt-now():room.deadline-now();
   const normal=document.hidden?6500:room.phase==='rush'?(room.settings.mode==='snake-online'?155:room.settings.mode==='cross'&&room.rush?.crossRules===3?crossPollInterval(room.rush,room.me):300):room.phase==='football'?(room.football?.role==='player'?420:850):room.pause?300:(room.phase.startsWith('duel-')||['blind','pool','domino','bowling'].includes(room.phase))?300:room.phase==='playing'?650:1100;
   const delay=distance>0?Math.min(normal,Math.max(80,distance+30)):normal;
   reconnectTimer=setTimeout(()=>pollState(generation),delay);
 }catch(err){
   if(generation!==streamGeneration||!token)return;
   if(err.status===401){
     token=null;leave();navigate('home');toast('La sala terminó o saliste de ella.');return;
   }
   connection('Reconectando con tu sala…');
   reconnectTimer=setTimeout(()=>pollState(generation,attempt+1),Math.min(5000,750*2**attempt));
 }
}
function stopStream(){streamGeneration++;clearTimeout(reconnectTimer);streamAbort?.abort();streamAbort=null;}
async function connectStream(attempt=0){const generation=++streamGeneration;clearTimeout(reconnectTimer);if(polling)return pollState(generation);streamAbort?.abort();const controller=new AbortController();streamAbort=controller;try{const r=await fetch(roomEndpoint('events'),{headers:{Authorization:'Bearer '+token},signal:controller.signal});if(!r.ok)throw new Error('No se pudo recuperar la sala.');connection('');const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';while(generation===streamGeneration){const {done,value}=await reader.read();if(done)throw new Error('Conexión interrumpida');buffer+=decoder.decode(value,{stream:true});let i;while((i=buffer.indexOf('\n\n'))>=0){const event=buffer.slice(0,i);buffer=buffer.slice(i+2);if(event.startsWith('event: replaced')){stopStream();token=null;session.remove();room=null;renderKey='';navigate('home');toast('Esta sesión se abrió en otra pestaña.');return;}if(event.startsWith('event: ended')){stopStream();token=null;session.remove();room=null;renderKey='';navigate('home');toast('La sala terminó o saliste de ella.');return;}const line=event.split('\n').find(s=>s.startsWith('data: '));if(line)accept(JSON.parse(line.slice(6)));}}}catch(e){if(controller.signal.aborted||generation!==streamGeneration||!token)return;connection('Reconectando con tu sala… Tus respuestas confirmadas se conservan.');reconnectTimer=setTimeout(async()=>{try{const r=await api('state');accept(r.state);connectStream(0);}catch{if(attempt>=5){connection('No pudimos recuperar la sala. Puedes salir y volver a entrar.');return;}connectStream(attempt+1);}},Math.min(5000,800*2**attempt));}}
function accept(state,clockSample={}){
 if(!state||(!localRoom&&room&&state.code===room.code&&state.version<room.version))return;
 if(!room||state.phase!==room.phase&&['lobby','ludo','bingo','bach-ready','bach-writing','spy-role','karaoke'].includes(state.phase))window.scrollTo(0,0);
 document.body.dataset.game=state.settings.mode;document.body.classList.toggle('in-match',state.phase!=='lobby');
 if(localRoom){offset=0;fruitClock=null;fruitClockKey='';}
 else if(['fruit','tower','snake-online','cross'].includes(state.settings.mode))calibrateFruitClock(state,clockSample.requestedAt,clockSample.receivedAt);
 else {offset=state.serverNow-Date.now();fruitClock=null;fruitClockKey='';}
 room=state;recordTrivia(state);
 const fb=state.football,fbKey=fb?JSON.stringify([state.matchId,fb.rules===2?[fb.stats?.goals,fb.stats?.assists,fb.stats?.passes,fb.stats?.tackles,fb.stats?.shots,Math.floor((fb.stats?.playMs||0)/15000),Math.floor(fb.stats?.distance||0)>0]:fb.stats,fb.score,fb.phase==='finished',fb.playMs>=1000]):'';
 const changedProgress=!fb||fbKey!==footballProgressKey;footballProgressKey=fbKey;
 const recorded=changedProgress?recordRoomProgress(state):{row:progressRow,firstCompletion:false};progressRow=recorded.row;if(recorded.row&&changedProgress)cloud.schedule();
 if(recorded.firstCompletion)celebrateResult(recorded)
 if(recorded.firstCompletion&&state.settings.day){
   const prior=storage.get('gq-cup',null),p=state.players.find(x=>x.id===state.me);
   currentCup=finishCup(prior,state.settings.day,p.score,p.correct);
   storage.set('gq-cup',currentCup);
   currentCup.newRecord=prior?.day===state.settings.day&&p.score>prior.best;
 }
 groupChat.update(state);view='room';renderRoom();Audio.setScene(['lobby','results'].includes(state.phase)?'':state.settings.mode);startShield(state);}
async function action(a){if(localRoom){if(a.type==='ludo'){
 const actor=localRoom.settings.pass?localRoom.ludo.turn:0
 gameAction(localRoom,localRoom.players[actor],a,Date.now())
 }else if(['rush','blind','football','race','golf','impostor','emote','bingo','bach','bachExtend','pool','domino','bowling','pause','resume'].includes(a.type))gameAction(localRoom,localRoom.players[0],a,Date.now());else if(a.type==='answer')answer(localRoom,'local',a.value,a.roundId,Date.now());else if(a.type==='next'&&['reveal','bach-score'].includes(localRoom.phase))nextRound(localRoom,Date.now());else if(a.type==='replay'){const s=localRoom.settings;await startLocal(s);return;}accept(snapshot(localRoom,'local'));return;}const active=token,requestedAt=Date.now();
 const r=await api('action',a);
 if(token&&active===token&&r.state&&room&&r.state.version>=room.version)accept(r.state,{requestedAt,receivedAt:Date.now()});}
async function safeAction(a){try{await action(a);}catch(e){toast(e.message);}}
async function submit(value){if(room?.pause||pausedAt||submitBusy||!room||room.myAnswer||room.phase!=='playing')return;submitBusy=true;try{Audio.sfx('tap');await action({type:'answer',roundId:room.question.id,value});}catch(e){toast(e.message);}finally{submitBusy=false;}}
function leave(){
 const resume=localRoom&&!token?deferredRoom:null;deferredRoom=null;
 footballProgressKey='';lobbyDraft=null;pauseSound='';pauseStateKey='';originalResult=null;pausedAt=0;stopStream();if(token)api('action',{type:'leave'}).catch(()=>{});
 token=null;if(!resume)session.remove();localRoom=null;room=null;groupChat.update(null);renderKey='';connection('');cleanup();Audio.setScene('lobby');
 if(resume){session.set(resume);queueMicrotask(()=>{if(room||token)return;if(navigator.onLine)restoreSaved(resume);else connection('Tu sala sigue guardada. Vuelve a abrir GameQuiz con conexión para recuperarla.');});}
}
function confirmLeave(after=()=>navigate('home')){modal('¿Salir de la partida?',`<p class="muted">${localRoom?'Esta partida de práctica terminará.':'El grupo podrá seguir jugando. Si eres anfitrión, otra persona tomará tu lugar.'}</p><div class="dialog-actions"><button class="btn btn-outline" id="stay">Seguir jugando</button><button class="btn btn-danger" id="leave-confirm">Salir</button></div>`);$('#stay').onclick=()=>$('#dialog').close();$('#leave-confirm').onclick=()=>{$('#dialog').close();leave();after();};}
let shieldClock
function startShield(state){
 const time=state.introUntil||0
 clearInterval(shieldClock);$('#shield13')?.remove()
 if(now()>=time)return
 const div=document.createElement('div');div.id='shield13';div.setAttribute('role','status');document.body.append(div)
 const check=()=>{
  const n=Math.ceil((time-now())/1000)
  if(n<=0||!room||room.introUntil!==time){div.remove();clearInterval(shieldClock);if(room&&n<=0)Audio.sfx('go');return}
  if(div.dataset.n!==String(n)){div.dataset.n=n;div.innerHTML=`<span>${esc(mode(state.settings.mode).name)}</span><b>${n}</b>`;Audio.sfx('count')}
 }
 shieldClock=setInterval(check,50);check()
}
function renderRoom(){if(!room)return;
 if(isRush(room.settings.mode)&&room.phase!=='lobby'&&room.rush){if(specialKind==='rush:'+room.rush.roundId){specialView.update(room);return;}cleanup();specialKind='rush:'+room.rush.roundId;specialView=rushView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('games')):confirmLeave(),now,reduced});window.scrollTo(0,0);return;}
 if(room.settings.mode==='domino'&&room.phase!=='lobby'&&room.domino){if(specialKind==='domino'){specialView.update(room);return;}cleanup();specialKind='domino';specialView=dominoView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('home')):confirmLeave(),now,reduced});return;}
 if(room.settings.mode==='galeria'&&room.phase!=='lobby'&&room.gallery){
   if(specialKind==='galeria'){specialView.update(room);return}
   cleanup();specialKind='galeria'
   specialView=galleryView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('games')):confirmLeave(),now,reduced})
   return
 }
 if(room.settings.mode==='blind'&&room.phase!=='lobby'&&room.blind){if(specialKind==='blind'){specialView.update(room);return;}cleanup();specialKind='blind';specialView=blindView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('home')):confirmLeave(),now});return;}if(room.settings.mode==='football'&&room.phase!=='lobby'&&room.football){if(specialKind==='football'){specialView.update(room);return;}cleanup();specialKind='football';specialView=footballView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('home')):confirmLeave(),now,reduced});return;}if(room.settings.mode==='bowling'&&room.phase!=='lobby'&&room.bowling){if(specialKind==='bowling'){specialView.update(room);return;}cleanup();specialKind='bowling';specialView=bowlingView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('home')):confirmLeave(),now,reduced});return;}if(room.settings.mode==='pool'&&room.phase!=='lobby'&&room.pool){if(specialKind==='pool'){specialView.update(room);return;}cleanup();specialKind='pool';specialView=poolView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('home')):confirmLeave(),now,reduced});return;}if(room.settings.mode==='duel-online'&&room.phase!=='lobby'&&room.duel){if(specialKind==='duel-online'){specialView.update(room);return;}cleanup();specialKind='duel-online';specialView=createOnlineDuelView(main,room,{send:action,onExit:()=>room?.phase==='results'?(leave(),navigate('home')):confirmLeave(),now});return;}if(room.phase==='karaoke'){if(karaoke){karaoke.update(room);return;}cleanup();karaoke=createKaraoke(main,{room,send:action,onExit:()=>confirmLeave()});return;}
 if(room.phase==='results'&&room.ludo?.winner&&specialKind==='ludo'&&!reduced){
   specialKind='ludo-victory'
   specialView.update(room)
   const board=specialView
   setTimeout(()=>{if(board===specialView){specialKind='';renderRoom()}},1150)
   return
 }
 if(room.phase==='results'&&specialKind==='ludo-victory')return
 if(room.phase==='ludo'){
   if(specialKind==='ludo'){specialView.update(room);return}
   cleanup();specialKind='ludo';specialView=ludoView(main,room,{send:action,onExit:()=>confirmLeave(),now,reduced});return
 }
 if(room.phase==='bingo'){if(specialKind==='bingo'){specialView.update(room);return;}cleanup();specialKind='bingo';specialView=createBingoView(main,room,{send:action,onExit:()=>confirmLeave()});return;}
 if(room.phase.startsWith('bach-')){if(specialKind==='bach'){specialView.update(room);return;}cleanup();specialKind='bach';specialView=createBachView(main,room,{send:action,onExit:()=>confirmLeave(),now});return;}
 if(room.settings.mode==='impostor'&&(room.phase.startsWith('spy-')||room.phase==='reveal')){if(specialKind==='impostor'){specialView.update(room);return;}cleanup();specialKind='impostor';specialView=createImpostorView(main,room,{send:action,onExit:()=>confirmLeave(),now});return;}
 if(['motor','race','golf'].includes(room.settings.mode)&&(['playing','reveal'].includes(room.phase)||['motor','race'].includes(room.settings.mode)&&room.phase==='countdown')){
   const key=room.settings.mode+room.question.id;
   if(specialKind===key){specialView.update(room);return;}
   cleanup();specialKind=key;specialView=sportsView(main,room,{send:action,relay:data=>api('race',data),onExit:()=>confirmLeave(),now,reduced});return;
 }
 const q=room.question;const key=room.phase+':'+room.index+':'+!!room.myAnswer+':'+(q?.study?'study':'')+':'+room.hostId+':'+room.canPause;
 if(room.phase==='lobby'){renderLobby();return;}if(room.phase==='results'){if(renderKey!==key){renderKey=key;results();window.scrollTo(0,0);}else characterStage?.update([...room.players].sort((a,b)=>b.score-a.score));return;}
 if(key===renderKey){updateGameBits();return;}renderKey=key;
 if(room.phase==='countdown'){
    window.scrollTo(0,0);
    page(`<div class="game-shell quiz">${header(room)}<section class="stage countdown">
      <h2>${room.index===0?'¡Prepárate!':'Siguiente reto'}</h2><div class="count-number" id="count-number"></div>
      <p>${room.settings.practice?'Practica sin cambiar el resultado original.':room.settings.day?'Consigue seis aciertos para ganar el oro.':room.settings.mode==='motor'?model(me().vehicle).name+' · Gira con las flechas. Poder con E y nitro con espacio.':room.settings.mode==='golf'?'Toca para apuntar y tira hacia abajo para golpear.':room.settings.mode==='race'?'Esquiva los muros y salta las barras. Usa los botones o las flechas y la barra espaciadora.':'Suma puntos por tu rapidez y tus rachas.'}</p>
    </section></div>`);
    updateGameBits();return;
 }
 if(!q)return;if(lastQuestion!==q.id){lastQuestion=q.id;window.scrollTo(0,0);selectedTokens=[];toastCount=-1;}
 const revealing=room.phase==='reveal',mine=room.myAnswer,studying=q.study&&!revealing&&(room.pause?.at??now())<room.startedAt+q.studyMs;
 page(roundHTML(room,studying));
 const photo=$('.quiz-photo');
 if(photo){const fallback=()=>{if(photo.dataset.fallback&&photo.getAttribute('src')!==photo.dataset.fallback){photo.src=photo.dataset.fallback;photo.alt='Ilustración temática';photo.parentElement.querySelector('figcaption')?.remove();}};photo.addEventListener('error',fallback,{once:true});if(photo.complete&&!photo.naturalWidth)fallback();}
 if(q.kind==='words'){renderWords(revealing||!!mine);$('#check-sentence').onclick=()=>submit(selectedTokens.map(i=>q.tokens[i]).join(' '));}
 if(q.kind==='reaction')$('#reaction-pad').onclick=()=>submit('go');
 if(revealing){Audio.sfx(mine?.correct?'correct':'wrong');if(mine?.correct)celebrate(reduced);
  requestAnimationFrame(()=>{
   const panel=$('.quiz .feedback');
   if(panel&&panel.getBoundingClientRect().bottom>innerHeight-12)panel.scrollIntoView({block:'end',behavior:reduced?'instant':'smooth'});
  });}
 updateGameBits();}
function renderWords(disabled=false){const q=room.question;if(!$('#token-pool'))return;$('#sentence-tray').innerHTML=selectedTokens.length?selectedTokens.map((i,j)=>`<button class="token" data-unpick="${j}" ${disabled?'disabled':''}>${esc(q.tokens[i])}</button>`).join(''):'<span class="hint">Tu frase aparecerá aquí…</span>';$('#token-pool').innerHTML=q.tokens.map((t,i)=>`<button class="token" data-token="${i}" ${disabled||selectedTokens.includes(i)?'disabled':''}>${esc(t)}</button>`).join('');$('#check-sentence').disabled=disabled||selectedTokens.length!==q.tokens.length;}
function updatePause(t){
 const pause=room?.pause,overlay=$('#group-pause');
 if(!pause){if(overlay)overlay.remove();if(pauseStateKey)Audio.sfx('go');main.querySelector('.game-shell')?.removeAttribute('inert');main.querySelector('.gallery-v2')?.removeAttribute('inert');main.querySelector('.blind-shell')?.removeAttribute('inert');pauseSound='';pauseStateKey='';return false}
 const key=room.code+':'+room.index+':'+pause.at, resumeAt=pause.resumeAt||(t>=pause.until?pause.until+3000:0);
 let box=overlay,created=false;
 if(!box||pauseStateKey!==key){created=true;
  box?.remove();pauseStateKey=key;pauseSound='';
  box=document.createElement('section');box.id='group-pause';box.className='group-pause';
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','pause-title');
  box.innerHTML='<div class="pause-card"><div class="pause-symbol" aria-hidden="true">Ⅱ</div><h2 id="pause-title">Juego pausado</h2><p id="pause-by"></p><div id="pause-count" class="pause-count"></div><p id="pause-hint" class="muted"></p><button id="group-resume" class="btn btn-primary full" data-action="resume-group">▶ Continuar partida</button></div>';
  main.append(box);main.querySelector('.game-shell')?.setAttribute('inert','');main.querySelector('.gallery-v2')?.setAttribute('inert','');main.querySelector('.blind-shell')?.setAttribute('inert','');
  $('#pause-by').textContent='Pausado por '+pause.name;
 }
 main.querySelector('.gallery-v2')?.setAttribute('inert','');main.querySelector('.blind-shell')?.setAttribute('inert','');
 const left=Math.max(0,Math.ceil(((resumeAt||pause.until)-t)/1000)),digits=resumeAt?String(Math.max(1,left)):Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 if($('#pause-count').textContent!==digits)$('#pause-count').textContent=digits;
 $('#pause-title').textContent=resumeAt?'¡Prepárate!':'Juego pausado';
 $('#pause-hint').textContent=resumeAt?'La partida se reanuda en breve':'El juego continuará automáticamente';
 $('#group-resume').hidden=!!resumeAt||!(room.me===pause.by||isHost());
 if(created&&['galeria','blind'].includes(room.settings.mode)){box.tabIndex=-1;const target=$('#group-resume');(target.hidden?box:target).focus()}
 if(resumeAt&&left>0&&left<=3&&pauseSound!==key+':'+left){pauseSound=key+':'+left;Audio.sfx('count')}
 return true;
}
function updateGameBits(){if(!room||pausedAt||isRush(room.settings.mode))return;if(room.settings.mode==='blind'){updatePause(now());return}if(['motor','race'].includes(room.settings.mode)&&room.phase==='countdown'&&(specialKind.startsWith('race')||specialKind.startsWith('motor')))return;const t=now();if(updatePause(t))return;if(room.phase==='countdown'){const n=Math.max(1,Math.ceil((room.startedAt-t)/1000));if(n!==toastCount){if($('#count-number'))$('#count-number').textContent=n;toastCount=n;Audio.sfx('count');}return;}
 const board=$('#live-board');
 if(board){
   const sig=room.version+':'+room.answeredIds.length;
   if(board.dataset.state!==sig){
    board.dataset.state=sig;
    $('#answered-count').textContent=room.answeredIds.length+'/'+room.players.length+' respuestas recibidas';
    board.innerHTML=[...room.players].sort((a,b)=>b.score-a.score).slice(0,5).map(p=>`<span class="live-player">${portrait(p.look,"game-avatar")} ${esc(p.name)} · <b>${p.score}</b></span>`).join('');
   }
 }
 if(room.phase==='playing'&&room.question){
 const observation=room.question.study && room.startedAt+room.question.studyMs>t;
 const left=Math.max(0,((observation?room.startedAt+room.question.studyMs:room.deadline)-t)/1000);if($('#timer-label')&&$('#timer-label').textContent!==Math.ceil(left)+'s')$('#timer-label').textContent=Math.ceil(left)+'s';if($('#timer-fill'))$('#timer-fill').style.width=Math.max(0,Math.min(100,left/(observation?room.question.studyMs/1000:room.settings.time+(room.question.waitMs||0)/1000)*100))+'%';$('#timer-row')?.classList.toggle('urgent',!observation&&left<=5);
 const q=room.question;if(q?.kind==='memory'&&q.study&&t>=room.startedAt+q.studyMs){q.study=null;renderKey='';renderRoom();}
 if(q?.kind==='reaction'&&!room.myAnswer){const ready=t>=room.startedAt+q.waitMs;$('#reaction-pad')?.classList.toggle('go',ready);if(ready&&$('#reaction-label')?.textContent!=='¡Ahora!'){$('#reaction-label').textContent='¡Ahora!';Audio.sfx('go');}}
 }if(room.phase==='reveal'&&room.deadline&&$('#auto-next'))$('#auto-next').textContent=`Siguiente ronda en ${Math.max(0,Math.ceil((room.deadline-t)/1000))}s.`;
}
function footballLobby(s,self){
 if(s.mode!=='football')return '';
 const teams=footballTeams(room.players,+s.footballSize||0),count=teams.seats.filter(p=>!p.bot).length,host=room.hostId===self.id;
 const pref=p=>`<option value="auto" ${p.footballTeam!==0&&p.footballTeam!==1?'selected':''}>Automático</option><option value="0" ${p.footballTeam===0?'selected':''}>Azul</option><option value="1" ${p.footballTeam===1?'selected':''}>Coral</option>`;
 return `<section class="football-lobby"><h3>⚽ ${teams.size} vs ${teams.size} · ${esc(FOOTBALL_ARENAS[footballArena(s.footballPitch)].name)}</h3><p>${count} en cancha · ${teams.reserves.length} suplentes · ${teams.observers.length} observadores</p><label class="field">Mi participación<select id="football-role"><option value="play" ${self.footballRole!=='watch'?'selected':''}>Jugar / suplente</option><option value="watch" ${self.footballRole==='watch'?'selected':''}>Solo observar</option></select></label><label class="field" ${self.footballRole==='watch'?'hidden':''}>Mi equipo preferido<select id="football-team">${pref(self)}</select></label>
 <div class="football-lobby-teams">${[0,1].map(t=>`<div><b>${t===0?'Azul':'Coral'}</b><p>${teams.seats.filter(p=>p.team===t).map(p=>esc(p.name)+(p.bot?' (bot)':'')).join(' · ')}</p><small>Suplentes: ${teams.reserves.filter(r=>r.team===t).map(r=>esc(room.players.find(p=>p.id===r.id)?.name||'')).join(', ')||'ninguno'}</small></div>`).join('')}</div>
 ${host&&room.players.length>1?`<details class="football-team-manager"><summary>Organizar equipos</summary>${room.players.filter(p=>p.id!==self.id&&p.footballRole!=='watch').map(p=>`<label class="field">${esc(p.name)}<select data-fb-team="${esc(p.id)}">${pref(p)}</select></label>`).join('')}</details>`:''}
 <p class="hint">La preferencia se respeta si hay cupo. Los bots completan equipos iguales; suplentes entran al salir alguien o en el descanso.</p></section>`;
}
function renderLobby(){const lk=JSON.stringify([room.hostId,room.settings,room.locked,room.players.map(p=>[p.id,p.ready,p.connected,p.chatMuted,p.vehicle,p.look,p.name,p.profileSummary,p.footballRole,p.footballTeam])]);if(lobbyRenderKey===lk&&$('#lobby-stage')){characterStage?.update(room.players);return;}lobbyRenderKey=lk;const focused=document.activeElement,focusId=focused?.id,focusValue=focused?.value,settingsDraft=lobbyDraft?.code===room.code&&lobbyDraft?.token===token?lobbyDraft.settings:null;const host=isHost(),self=me(),s=room.settings,rushInfo=rushLobbyInfo(s.mode,room.players,room.hostId,s),capacity=rushInfo?.limit??(['duel-online','pool'].includes(s.mode)?2:['ludo','domino'].includes(s.mode)?4:30);renderKey='lobby';page(`<div class="back-row"><h1>Sala de espera</h1><button class="back" data-action="leave">Salir</button></div><div class="panel room-hero"><div><small>${esc(mode(s.mode).name)}</small><button type="button" class="room-code" data-action="copy-room" aria-label="Copiar código ${esc(room.code)}">${esc(room.code)}<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/></svg></button><p>Hasta ${capacity} personas · ${room.locked?'Ingreso cerrado':'Sala abierta'}</p></div><button class="btn btn-outline" data-action="share">Compartir sala</button></div><div class="lobby-grid"><div><section class="panel"><div class="section-head"><h2>Tu grupo</h2><span class="badge">${room.players.length}/${capacity}</span></div><div class="lobby-metrics"><span><b>${rushInfo?.ready??room.players.filter(p=>p.ready||p.id===room.hostId).length}/${rushInfo?.connected??room.players.length}</b> listos</span><span><b>${Math.max(0,capacity-room.players.length)}</b> lugares disponibles</span><span><b>40</b> personajes</span></div>${s.mode==='motor'?`<label class="field">Tu vehículo<select id="my-vehicle">${vehicles.map(v=>`<option value="${v.id}" ${v.id===self.vehicle?'selected':''}>${v.name} · ${v.kind}</option>`).join('')}</select></label><p class="hint">${model(self.vehicle).perk}</p>`:''}${footballLobby(s,self)}<button class="btn btn-outline" data-action="customize-room">Elegir mi personaje</button><div id="lobby-stage" class="lobby-stage"></div><div class="emote-bar">${emoteButtons()}</div><div class="player-grid">${room.players.map(p=>`<div class="player-tile ${p.ready||p.id===room.hostId?'ready':''} ${p.connected?'':'offline'}"><span class="room-avatar">${portrait(p.look)}</span><b>${esc(p.name)}</b><em class="player-look">${s.mode==='motor'?model(p.vehicle).name:esc(characterFor(p.look).name)}</em><small>${p.id===room.hostId?'♛ Anfitrión':!p.connected?'Reconectando':p.ready?'✓ Listo':'Preparándose'}</small>${roomProfileSummary(p)}${p.id!==room.me?`<button class="sticker-target" data-sticker="${esc(p.id)}" aria-label="Enviar un sticker privado a ${esc(p.name)}">✉ Sticker</button>`:''}${host&&p.id!==room.me?`<button class="manage-player" data-manage="${esc(p.id)}" aria-label="Gestionar ${esc(p.name)}">⋯</button>`:''}</div>`).join('')}${Array.from({length:Math.max(0,Math.min(4,Math.max(0,capacity-room.players.length)))},()=>'<div class="player-tile player-empty">＋</div>').join('')}</div><div class="lobby-actions">${host?`<button class="btn btn-primary full" data-action="start" ${rushInfo&&!rushInfo.canStart?'disabled':''}>Empezar la partida</button>`:`<button class="btn btn-primary full" data-action="ready">${self.ready?'✓ Estoy listo (cambiar)':'Estoy listo para jugar'}</button>`}</div><div class="room-bottom"><span class="hint">${host?(rushInfo&&rushInfo.connected<rushInfo.min?'Invita a otro jugador con el código.':rushInfo&&rushInfo.canStart?'¡Todos listos para jugar!':['duel-online','pool','domino'].includes(s.mode)&&room.players.length<2?'Invita a un amigo con el código.':'Todos deben marcar «Estoy listo».'):'La partida empieza cuando el anfitrión la inicia.'}</span>${host?`<button class="btn-text" data-action="lock">${room.locked?'Abrir ingreso':'Cerrar ingreso'}</button>`:''}</div></section><section class="panel"><h2>Chat del grupo</h2><p class="muted">Responde mensajes, reacciona y conversa también en la cámara de puntos.</p><button class="btn btn-outline" data-openchat="yes">Abrir chat del grupo 💬</button></section></div><section class="panel"><h2>${host?'Diseña tu partida':'Nuestra próxima partida'}</h2>${host?`<form id="room-settings">${settingsFields(settingsDraft||s)}${motorLobbySettings(settingsDraft||s)}<p id="settings-status" class="hint" role="status">✓ Los cambios se aplican automáticamente.</p></form>`:`<h3>${mode(s.mode).name}</h3><p class="muted">${rushInfo?esc(rushInfo.duration+(s.mode==='vote'?' · '+votePackInfo(s.votePack).name:''))+(s.mode==='crown'?' · '+esc(s.crownMap&&s.crownMap!=='random'?crownTheme(s.crownMap).name:'Arena aleatoria'):s.mode==='floor'?' · '+esc(s.floorMap&&s.floorMap!=='random'?floorTheme(s.floorMap).name:'Mapa aleatorio'):s.mode==='tower'?' · '+esc(s.towerStyle&&s.towerStyle!=='random'?towerStyle(s.towerStyle).name:'Estilo aleatorio'):''):s.mode==='blind'?'5 desafíos · '+(s.blindVariant==='race'?'Contrarreloj':'Por rondas')+' · '+({easy:'Suave',hard:'Desafiante'}[s.blindDifficulty]||'Normal'):s.mode==='football'?'Fútbol · '+(s.footballSize?s.footballSize+' vs '+s.footballSize:'equipos automáticos')+' · '+((s.footballTime||180)/60)+' min · '+esc(FOOTBALL_ARENAS[footballArena(s.footballPitch)].name)+' · CPU '+esc(FOOTBALL_CPU[footballDifficulty(s.footballDifficulty)].name):s.mode==='bowling'?(s.bowlingVariant==='quick'?'Bowling rápido · 3 rondas':'Bowling normal · 10 rondas'):s.mode==='domino'?'Dominó · chancho '+(s.dominoMax||6)+' · 2 a 4 jugadores':s.mode==='pool'?(s.poolVariant==='quick'?'Pool rápido · 4 de 7 bolas':'Pool normal · Bola 8'):s.mode==='duel-online'?'Duelo de rapidez · a '+(s.duelGoal||5)+' puntos':s.mode==='ludo'?(s.variant==='classic'?'Ludo clásico · 4 fichas':'Ludo exprés · primera ficha') :s.mode==='motor'?(s.motorSeries||5)+((s.motorSeries||5)===1?' pista':' pistas')+' · '+esc(circuits[+s.motorStart||0]?.name||circuits[0].name)+' · '+MOTOR_WEATHER[motorWeather(s.motorWeather)].name+' · 75 s por pista':s.mode==='race'?'5 pistas · 75 s por pista':s.mode==='golf'?'8 hoyos · 90 s por hoyo':s.mode==='bachillerato'?'5 rondas · 60 segundos + revisión':s.mode==='bingo'?'90 bolitas · línea y cartón completo':s.mode==='impostor'?'Roles privados · pistas · votación':s.count+' rondas · '+(s.mode==='golf'?'90':s.time)+' segundos'}${['trivia','party'].includes(s.mode)?'<br>'+esc(CATEGORIES.find(c=>c[0]===s.category)?.[1]||s.category):''}</p>${s.mode==='crown'?'<div class="crown-map-preview">'+crownMapPreview(s.crownMap)+'</div>':s.mode==='floor'?'<div class="crown-map-preview">'+floorMapPreview(s.floorMap)+'</div>':s.mode==='tower'?'<div class="tower-style-preview">'+towerStylePreview(s.towerStyle)+'</div>':''}`}<div class="notice">Si alguien pierde la conexión, puede volver a esta misma pestaña. La sala recupera sus puntos y respuestas.</div></section></div>`);
 if($('#football-role'))$('#football-role').onchange=e=>safeAction({type:'footballRole',role:e.target.value});
 const teamValue=v=>v==='auto'?null:+v;if($('#football-team'))$('#football-team').onchange=e=>safeAction({type:'footballTeam',team:teamValue(e.target.value)});
 for(const el of main.querySelectorAll('[data-fb-team]'))el.onchange=e=>safeAction({type:'footballTeam',targetId:e.target.dataset.fbTeam,team:teamValue(e.target.value)});
 if($('#my-vehicle'))$('#my-vehicle').onchange=async e=>{
   const el=e.currentTarget,vehicle=el.value
   el.disabled=true
   try{await action({type:'vehicle',vehicle});storage.set('gq8-vehicle',vehicle)}
   catch(err){el.value=self.vehicle;toast(err.message)}finally{el.disabled=false}
 }
 if($('#room-settings'))bindSettings($('#room-settings'));
 if($('#room-settings')){
  const form=$('#room-settings');form.onchange=()=>saveLobbySettings(form);
  form.onsubmit=e=>{e.preventDefault();saveLobbySettings(form)};
 }
 characterStage=createCharacterStage($('#lobby-stage'),room.players,{reduced,me:room.me,now});
 if(focusId&&document.getElementById(focusId)){const el=document.getElementById(focusId);if(focusValue!==undefined&&el.tagName==='INPUT')el.value=focusValue;el.focus();}
}
function manage(id){const p=room.players.find(p=>p.id===id);if(!p)return;modal('Gestionar jugador',`<p class="muted">${esc(p.avatar)} ${esc(p.name)}</p><div class="dialog-actions"><button class="btn btn-outline" id="transfer-host">Dar rol de anfitrión</button><button class="btn btn-outline" id="mute-player">${p.chatMuted?'Permitir mensajes':'Pausar mensajes'}</button><button class="btn btn-danger" id="kick-player">Sacar de la sala</button></div>`);$('#mute-player').onclick=()=>{$('#dialog').close();safeAction({type:'chatMute',player:id});};$('#transfer-host').onclick=()=>{$('#dialog').close();safeAction({type:'transfer',player:id});};$('#kick-player').onclick=()=>{$('#dialog').close();safeAction({type:'kick',player:id});};}
function tryAgain(){
 if(!missed(localRoom).length)return;
 originalResult??=localRoom;
 localRoom=practiceRoom(localRoom,profile,Math.floor(Math.random()*2147483647),Date.now());
 renderKey='';lastQuestion='';toastCount=-1;pausedAt=0;selectedTokens=[];
 accept(snapshot(localRoom,'local'));
}
function practiceButton(){
 const count=missed(localRoom).length;
 return count?`<button class="btn btn-outline" data-action="practice">Repasar ${count} ${count===1?'fallo':'fallos'}</button>`:'';
}
function practiceResult(){
 const solved=me().correct;
 const done=solved===room.total;
 Audio.sfx(done?'win':'finish');if(done)celebrate(reduced);
 page(`<div class="game-shell cup-end">
   <img class="cup-prize" src="arcade/media/${done?'trophy':'memory'}.webp" alt="">
   <div class="kind-label">Repaso individual</div>
   <h1>${done?(room.total===1?'¡Ahora sí!':'¡Los acertaste todos!'):'¡Repaso terminado!'}</h1>
   <p>Aciertos del repaso · ${solved}/${room.total}. Tu partida original conserva su puntaje.</p>
   <div class="dialog-actions">${practiceButton()}<button class="btn btn-primary" data-action="original">Volver al resultado</button>
   <button class="btn btn-text" data-action="finish">Inicio</button></div>
   <section class="review"><h2>Soluciones</h2>${room.history.map(h=>`<details><summary>${h.mine?.correct?'✓':'○'} ${esc(h.prompt)}</summary><p>${esc(h.answer)}</p><p>${esc(h.explanation)}</p></details>`).join('')}</section>
 </div>`);
}
function motorResults(){
 const p=me(),table=motorChampionship(room),stats=motorStatsOf(room),resultId=progressRow?.id||room.matchId||room.startedAt,win=stats?.win===true,tie=stats?.win===null&&stats?.ended&&table.filter(r=>!r.retired).length>1&&table[0]?.points===p.score;
 const title=win?'🏆 ¡Campeón de Costa Nitro!':tie?'¡Empate en la cima!':stats?.completed?'¡Campeonato terminado!':'¡Carrera terminada!';
 if(lastResult!==resultId){lastResult=resultId;Audio.sfx(win?'win':'motor-finish');if(win)celebrate(reduced)}
 const races=stats?.races||[],total=races.reduce((n,r)=>n+r.elapsed,0),speed=races.length?Math.max(...races.map(r=>r.maxKmh)):0;
 const target=room.settings.target,challenge=target!=null?(p.score>target?'¡Superaste el reto!':p.score===target?'Igualaste la marca':'Te faltaron '+(target-p.score)+' puntos para superar la marca'):'';
 page(`<div class="game-shell motor-championship"><div class="result-hero"><div class="finish-game"><img src="${coverPath('motor')}" alt="">Costa Nitro 3D</div><h1>${title}</h1><p>${p.correct}/${room.total} metas · ${MOTOR_WEATHER[motorWeather(room.settings.motorWeather)].name}${challenge?' · '+esc(challenge):''}</p></div>
 <div class="rematch7 motor-primary-actions">${isHost()?'<button class="btn btn-primary" data-action="replay">Revancha</button>':''}<button class="btn btn-outline" data-action="dare">Compartir ${room.code==='SOLO'&&p.correct?'marca':'juego'}</button><button class="btn btn-text" data-action="leave">Salir</button></div>
 <div class="stats-grid">${[[p.score,'Puntos'],[p.correct+'/'+room.total,'Metas'],[speed?speed+' km/h':'—','Velocidad máxima'],[total?(total/1000).toFixed(2)+' s':'—','Tiempo acumulado'],[races.reduce((n,r)=>n+r.slides,0),'Derrapes'],[races.reduce((n,r)=>n+r.nitros,0),'Nitros']].map(([n,label])=>'<div class="stat"><b>'+n+'</b><small>'+label+'</small></div>').join('')}</div>
 <section class="panel"><h2>Clasificación general</h2><p class="hint">Por puntos de las pistas. Los empates comparten posición.</p><div class="leaderboard">${table.map((r,i)=>`<div class="leader-row ${r.id===room.me?'motor-own':''} ${r.finishes&&!r.retired?'':'motor-dnf'}"><span class="rank">${r.finishes&&!r.retired?(i&&table[i-1].points===r.points?'=':i+1):'—'}</span><span>${r.id.startsWith('bot')?'🤖':'🏎️'}</span><b>${esc(r.name)}${r.id===room.me?' (tú)':''}<small>${r.finishes}/${room.total} metas${r.retired?' · Retirado':''}</small></b><strong>${r.points} pts</strong></div>`).join('')||'<p>Sin metas registradas.</p>'}</div></section>
 <section class="panel"><h2>Resultados por circuito</h2><div class="motor-rounds">${room.history.map(h=>{const r=h.mine?.motorStats;return '<details><summary>'+esc(h.prompt)+' · '+(r?(r.elapsed/1000).toFixed(2)+' s':'Sin llegar a meta')+'</summary>'+(r?'<div class="motor-result-splits">'+r.splits.map((f,i)=>'<span><small>Sector '+(i+1)+'</small><b>'+((f-(r.splits[i-1]||0))/30).toFixed(2)+' s</b></span>').join('')+'</div><p>'+r.maxKmh+' km/h · '+r.slides+' derrapes · '+r.nearMiss+' esquivas · '+r.points+' pts'+(r.penalty?' · +'+r.penalty+' s por pulso':'')+'</p>':'')+'<ol>'+ (h.motorRank||[]).map(x=>'<li>'+esc(x.name)+' · '+(x.finished?(x.elapsed/1000).toFixed(2)+' s':'Sin meta')+'</li>').join('')+'</ol></details>'}).join('')}</div></section>
 <div class="dialog-actions"><button class="btn btn-outline" data-action="export">Descargar resultados</button><button class="btn btn-text" data-action="leave">Salir</button></div></div>`)
}
function results(){
 if(room.settings.practice){practiceResult();return;}
 if(room.settings.mode==='motor'&&room.settings.motorRules===2){motorResults();return;}
 const p=me(),sorted=[...room.players].sort((a,b)=>b.score-a.score),tied=sorted.filter(x=>x.score===sorted[0]?.score);
 const race=room.race,champion=race?.champion,raceWin=champion===room.me,raceEliminated=race?.eliminated?.[room.me]!==undefined;
 const resultId=progressRow?.id||room.code+':'+room.startedAt;
 if(lastResult!==resultId){lastResult=resultId;Audio.sfx(race?raceWin?'win':'finish':tied.some(x=>x.id===room.me)?'win':'finish');if(!race||raceWin)celebrate(reduced);}
 if(room.settings.day&&!currentCup)currentCup=storage.get('gq-cup',null)||{attempts:1,best:p.score,bestEver:p.score};
 if(room.settings.day){
  const rank=medal(p.correct);
  page(`<div class="game-shell cup-end">
    <img class="cup-prize" src="arcade/media/trophy.webp" alt="">
    <div class="kind-label">Copa Relámpago · Intento ${currentCup.attempts}</div>
    <h1>${currentCup.newRecord?'¡Nuevo récord!':rank?'¡Medalla de '+rank.toLowerCase()+'!':'¡Copa completada!'}</h1>
    <p>${p.correct===6?'¡Seis de seis! Mañana te espera otra copa.':p.correct>=4?'Consigue 6 aciertos para ganar el oro.':p.correct>=2?'Consigue 4 aciertos para ganar la plata.':'Dos aciertos te dan el bronce. ¡Inténtalo otra vez!'}</p>
    <div class="stats-grid">${[[p.score,'Puntos'],[p.correct+'/6','Aciertos'],[p.bestStreak,'Mejor racha'],[currentCup.best,'Récord de hoy']].map(([n,t])=>`<div class="stat"><b>${n}</b><small>${t}</small></div>`).join('')}</div>
    <div class="dialog-actions"><button class="btn btn-primary" data-action="replay">Reintentar</button>${practiceButton()}
    <button class="btn btn-outline" data-action="share-score">Compartir resultado</button><button class="btn btn-text" data-action="finish">Inicio</button></div>
    <section class="review"><h2>Tus seis retos</h2>${room.history.map(h=>`<details><summary>${h.mine?.correct?'✅':'❌'} ${esc(h.prompt)}</summary><p>${esc(h.answer)} · +${h.mine?.points||0} pts</p><p>${esc(h.explanation)}</p></details>`).join('')}</section>
  </div>`);return;
 }
 page(`<div class="game-shell"><div class="result-hero"><div class="finish-game"><img src="${coverPath(room.settings.mode)}" alt="">${esc(mode(room.settings.mode).name)}</div>${race?(raceWin?'<h1>🏆 ¡Campeón de Salto Turbo!</h1><p>Ganaste la final.</p>':raceEliminated?'<h1>¡Fin de tu carrera!</h1><p>Fuiste eliminado en la pista '+(race.eliminated[room.me]+1)+'.</p>':'<h1>¡Torneo terminado!</h1>'):resultTitle(room,p,sorted,progressRow?.personal)}</div>
 <div class="rematch7">${isHost()?'<button class="btn btn-primary" data-action="replay">Revancha</button>':''}<button class="btn btn-outline" data-action="dare">${['ludo','impostor','bingo','bachillerato'].includes(room.settings.mode)?'Compartir juego':'Desafiar a un amigo'}</button>
 ${localRoom?'':isHost()?'<small>La revancha vuelve a abrir la misma sala.</small>':'<small>El anfitrión puede abrir la revancha.</small>'}</div>
 <div class="stats-grid">${scoreStats(room,p).map(([n,t])=>`<div class="stat"><b>${n}</b><small>${t}</small></div>`).join('')}</div><section class="score-chamber"><div class="section-head"><h2>La cámara de puntos</h2><span class="badge">${room.players.length} personajes únicos</span></div><div id="score-stage" class="score-stage"></div><div class="emote-bar">${emoteButtons()}</div><p class="hint">Elige un movimiento para celebrar.</p></section><div class="leaderboard">${sorted.map((p,i)=>`<div class="leader-row"><span class="rank">${i&&p.score===sorted[i-1].score?'=':i+1}</span><span>${portrait(p.look,"game-avatar")}</span><b>${esc(p.name)} ${p.id===room.me&&!room.settings.pass?'(tú)':''}</b><strong>${p.score} pts</strong></div>`).join('')}</div><div class="dialog-actions">${isHost()?`${room.settings.mode==='bachillerato'?'<button class="btn btn-lime" data-action="bachExtend">Jugar 3 rondas más</button>':''}${practiceButton()}`:'<span class="hint">El anfitrión puede abrir otra partida.</span>'}<button class="btn btn-outline" data-action="export">Descargar resultados</button><button class="btn btn-text" data-action="leave">Salir</button></div><section class="review"><h2>Tu partida al detalle</h2>${room.history.map(h=>`<details><summary>${h.mine?.correct?'✓':'○'} ${esc(h.prompt)}</summary><p><b>${esc(['race','motor'].includes(h.kind)?h.mine?.value||'Sin tiempo':h.answer)}</b><br>${esc(h.explanation)}</p></details>`).join('')}</section></div>`);characterStage=createCharacterStage($('#score-stage'),sorted,{reduced,me:room.me,now});}
let rankingMode='trivia',refreshRanking=null,offlineReady=false;
function progress(syncFirst=false){
 const rows=readProgress()
 if(syncFirst)rankingMode=rows.find(r=>MODES.some(m=>m.id===r.mode)||r.mode==='duel')?.mode||rankingMode
 page(`<div class="welcome-row"><div><h1>Mi progreso</h1><p>Tus partidas y rondas se guardan en tu dispositivo, aunque salgas antes del resultado final. Sincroniza tu perfil para llevar tu progreso contigo.</p></div></div>${`<section class="panel cloud-progress-card"><div class="profile-progress-identity">${portrait(profile.look)}<div><h2>${esc(profile.name)}</h2><p data-cloud-status role="status">${esc(cloudLabel())}</p><small data-offline-ready>${offlineReady?'✓ Juegos locales listos sin conexión':'Abre una vez con señal para descargar los juegos.'}</small></div></div><button class="btn btn-outline" data-action="customize-room">Mi perfil y seguridad</button></section>`}${levelsHTML(summarizeProgress(rows))}${gameMedalsSection(progressGameMedals(rows))}${rankingHTML(rankingMode)}${cupStats()}${progressStatsHTML(rows)}${duelProgress()}<section class="panel"><h2>Tus últimas partidas</h2>${progressListHTML(rows)}</section>`)
 refreshRanking=wireRanking({root:main,request:(path,auth=null)=>api(path,undefined,auth),mode:rankingMode,cloud,rows,syncFirst,onMode:m=>rankingMode=m});}
function help(){page(`<div class="welcome-row"><div><h1>Jugar es la parte fácil.</h1><p>Tres pasos para pasar un buen rato.</p></div></div><div class="game-grid">${[['01','Elige tu aventura','Practica en solitario o crea una sala. Party Mix combina seis tipos de reto.'],['02','Invita a tu grupo','Comparte el enlace o el código de 5 caracteres. Cada persona entra desde su dispositivo y marca «Estoy listo».'],['03','Juega y descubre','Responde, acumula puntos y lee la explicación. Puedes pausar entre rondas para conversar.']].map(([n,t,d])=>`<section class="panel"><span class="eyebrow">${n}</span><h2 style="margin-top:20px">${t}</h2><p class="muted">${d}</p></section>`).join('')}</div><section class="panel" style="margin-top:22px"><h2>Unos detalles que ayudan.</h2><p class="muted"><b>Duelo en mesa</b> · En posición vertical, siéntense uno frente al otro. El botón ↻ gira el lado superior. En computador se usan Q, W, A, S a la izquierda y U, I, J, K a la derecha.</p><p class="muted"><b>Puntaje</b> · en los quiz un acierto da 800 puntos, hasta 150 por rapidez y hasta 150 por racha. Un error da 0 y reinicia la racha. En Reflejo flash, adelantarse consume el intento.</p><p class="muted"><b>Sonido:</b> solo hay efectos locales con volumen y silencio propios. No hay música ambiental ni pistas de la carpeta Music. Ningún jugador puede activar tu sonido desde su dispositivo.</p><p class="muted"><b>Karaoke:</b> agrega enlaces de YouTube a la cola, usa una pista de tu dispositivo con letra LRC o prueba el calentamiento en inglés. Los videos dependen de su disponibilidad en YouTube.</p><p class="muted"><b>Conexión:</b> para crear una sala y jugar desde varios teléfonos necesitas conexión. Los juegos clásicos conservan su conexión Supabase. La práctica individual funciona con un servidor estático y, tras cargar sus recursos, sin conexión.</p><p class="hint">Hay 14 bancos nuevos con 150 preguntas cada uno, además de los bancos originales. Cruci Quiz trae 20 niveles con pistas de Chile y guarda el avance en este navegador.</p></section>`);}
async function share(){if(!room||room.code==='SOLO')return;const url=roomInvitationURL(location.href,room.code);return sharePayload({title:'Juega conmigo en GameQuiz',text:'Juguemos '+mode(room.settings.mode).name+' 🎮 · Entra con el código '+room.code,url},'Comparte tu sala');}
function exportResults(){const cell=s=>'"'+String(s).replace(/^[=+@-]/,"'").replace(/"/g,'""')+'"';const rows=room.settings.mode==='motor'&&room.settings.motorRules===2?[['Circuito','Piloto','Tiempo (s)','Penalización (s)','Puntos'],...room.history.flatMap(h=>(h.motorRank||[]).map(r=>[h.prompt,r.name,r.finished?(r.elapsed/1000).toFixed(2):'Sin meta',r.penalty||0,r.points]))]:[['Jugador','Puntos','Aciertos','Rondas','Mejor racha'],...[...room.players].sort((a,b)=>b.score-a.score).map(p=>[p.name,p.score,p.correct,room.total,p.bestStreak])];download('GameQuiz-resultados.csv','\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n'),'text/csv;charset=utf-8');}
// A drag that ends over a control must never activate it on release.
const drags=new Map()
let rejected=null
document.addEventListener('pointerdown',e=>{rejected=null;drags.set(e.pointerId,[e.clientX,e.clientY])},true)
document.addEventListener('pointermove',e=>{const d=drags.get(e.pointerId);if(d&&Math.hypot(e.clientX-d[0],e.clientY-d[1])>12)d[2]=true},true)
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{
 const d=drags.get(e.pointerId);drags.delete(e.pointerId)
 if(d?.[2])rejected={x:e.clientX,y:e.clientY,t:performance.now()}
},true)
document.addEventListener('click',e=>{
 if(e.detail&&rejected&&performance.now()-rejected.t<430&&Math.hypot(e.clientX-rejected.x,e.clientY-rejected.y)<16&&e.target.closest('button,a,[role="button"]')){e.preventDefault();e.stopImmediatePropagation()}
},true)
document.addEventListener('click',async e=>{const b=e.target.closest('button,a');if(!b)return;Audio.unlock();if(b.dataset.duel)return;if(!b.dataset.answer&&!b.dataset.token)Audio.sfx('tap');if(b.dataset.fav){
 const liked=favorite(b.dataset.fav);
 b.setAttribute('aria-pressed',String(liked));
 if(view==='games'&&filter==='fav'&&!liked)home(true,$('#find-game')?.value);
 return;
}
if(b.dataset.action==='copy-room'&&room){
 const code=room.code
 try{await navigator.clipboard.writeText(code);toast('Código '+code+' copiado')}
 catch{modal('Código de la sala',`<input class="input input-code" readonly aria-label="Código de sala" id="room-copy" value="${esc(code)}">`);$('#room-copy').select()}
 return
}
if(b.dataset.dare){await dare(b.dataset.dare,isRush(b.dataset.dare)&&room?.phase==='results'?localRoom||room:null,isRush(b.dataset.dare)&&room?.phase==='results'?me()?.score:undefined);return}
if(b.dataset.action==='dare'&&room){await dare(room.settings.mode,localRoom||room,me().score);return}
if(b.dataset.action==='pulso'){feel();return}
if(b.dataset.action==='surprise'){
 const list=MODES.filter(m=>!['galeria','duel-online','impostor','karaoke'].includes(m.id)&&m.id!==storage.get('last-surprise',''))
 const id=list[Math.floor(Math.random()*list.length)].id;storage.set('last-surprise',id);setup(id);return
}
if(b.dataset.nav)navigate(b.dataset.nav);if(b.dataset.game)setup(b.dataset.game);if(b.dataset.setup)setup(b.dataset.setup);if(b.dataset.create)setup(b.dataset.create,'online');if(b.dataset.filter){filter=b.dataset.filter;home(true,b.dataset.reset?'':$('#find-game')?.value);$('.filters .active')?.scrollIntoView({block:'nearest',inline:'nearest'});}if(b.dataset.answer!==undefined)submit(+b.dataset.answer);if(b.dataset.token!==undefined&&!room.myAnswer){selectedTokens.push(+b.dataset.token);renderWords();}if(b.dataset.unpick!==undefined&&!room.myAnswer){selectedTokens.splice(+b.dataset.unpick,1);renderWords();}if(b.dataset.manage)manage(b.dataset.manage);if(b.dataset.sticker)stickerDialog(b.dataset.sticker);if(b.dataset.openchat)groupChat.open();if(b.dataset.emote)safeAction({type:'emote',kind:b.dataset.emote});if(b.dataset.chat)safeAction({type:'chat',text:b.dataset.chat});const a=b.dataset.action;if(a==='cup')dailyCup(b);
if(a==='practice')tryAgain();
if(a==='original'&&originalResult){
 localRoom=originalResult;originalResult=null;renderKey='';accept(snapshot(localRoom,'local'));
}
if(a==='shared')sharedSetup({mode:'impostor',count:6});
if(a==='pause')pauseGame();
if(a==='resume-group'){b.disabled=true;await safeAction({type:'resume'});b.disabled=false;}
if(a==='finish'&&room?.phase==='results'){leave();navigate('home');}
if(a==='share-score'&&room?.settings.day){
 const text=`⚡ Copa Relámpago · ${me().score} puntos · ${me().correct}/6 aciertos
${room.history.map(h=>h.mine?.correct?'🟩':'🟪').join('')}
¿Puedes superar mi marca?`;
 const url=cleanShareURL(location.href).href;
 await sharePayload({title:'Copa Relámpago · GameQuiz',text,url},'Comparte tu resultado');
}
if(a==='customize-room')editProfile();if(a==='join')joinDialog();if(a==='leave'){if(room?.phase==='results'){leave();navigate('home');}else confirmLeave();}if(a==='next'){b.disabled=true;await safeAction({type:'next'});b.disabled=false;}if(a==='start'){b.disabled=true;try{await startLobby()}catch(e){toast(e.message)}finally{b.disabled=false;}}if(a==='ready')safeAction({type:'ready',ready:!me().ready});if(a==='lock')safeAction({type:'lock'});if(a==='share')share();if(a==='replay'){b.disabled=true;await safeAction({type:'replay'});b.disabled=false;}if(a==='bachExtend')safeAction({type:'bachExtend'});if(a==='export')exportResults();});
$('#profile-button').onclick=editProfile;
$('#motion-button').setAttribute('aria-pressed',String(reduced));
function audioIcon(){$('#audio-button').innerHTML=icon(Audio.effects&&Audio.volume?'volume':'muted');}
audioIcon();
$('#motion-button').onclick=()=>{reduced=!reduced;storage.set('gq3-reduced',reduced);document.body.classList.toggle('reduced',reduced);$('#motion-button').setAttribute('aria-pressed',String(reduced));if(view==='home'&&!room)home();toast(reduced?'Animaciones reducidas.':'Animaciones activadas.');};
$('#audio-button').onclick=()=>{modal('Sonido y vibración',`<label class="check-row"><input id="music-on" type="checkbox" ${Audio.enabled?'checked':''}>Música durante la partida</label><label class="check-row"><input id="buzz-on" type="checkbox" ${Audio.haptics?'checked':''} ${navigator.vibrate?'':'disabled'}>Vibración ${navigator.vibrate?'':'· no disponible en este navegador'}</label><label class="check-row"><input id="effects-on" type="checkbox" ${Audio.effects?'checked':''}><span>Activar efectos locales</span></label><label class="field">Volumen<input id="effects-volume" class="slider" type="range" min="0" max="100" value="${Audio.volume*100}"></label><button class="btn btn-outline" id="try-win">Probar sonido de victoria 🏆</button>`);$('#music-on').onchange=e=>Audio.setMusic(e.target.checked);$('#buzz-on').onchange=e=>Audio.setHaptics(e.target.checked);$('#effects-volume').oninput=e=>{Audio.setVolume(+e.target.value/100);audioIcon();};$('#effects-on').onchange=e=>{Audio.setEffects(e.target.checked);audioIcon();};$('#try-win').onclick=()=>Audio.sfx('win');};
function emoteButtons(){return EMOTE_CHOICES.map(([k,e,n])=>`<button class="chip room-emote" data-emote="${k}" aria-label="${n}"><span aria-hidden="true">${e}</span> ${n}</button>`).join('');}

window.addEventListener('online',()=>{cloud.sync();if(token)connectStream();else connection('');if(view==='progress')refreshRanking?.();});window.addEventListener('offline',()=>{if(!localRoom)connection('Sin conexión · sigue jugando en solitario; tus puntos se cargarán al volver la señal.');cloud.sync();if(view==='progress')refreshRanking?.();});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.isContentEditable||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||room?.pause||$('#dialog').open||room?.phase!=='playing'||room.myAnswer)return;
 const index=answerShortcut(e);
 const choice=index>=0?$('.quiz.asking [data-answer="'+index+'"]:enabled'):null;
 if(choice){e.preventDefault();choice.click();}
 if(e.code==='Space'&&room.question?.kind==='reaction'){e.preventDefault();submit('go');}
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){cloud.refresh();if(token&&polling)connectStream();}
 if(document.hidden&&localRoom&&!$('#dialog').open)pauseGame();
});
setInterval(()=>{if(!room||pausedAt)return;if(localRoom){const before=localRoom.phase+':'+localRoom.index+':'+localRoom.rush?.seq+':'+localRoom.blind?.seq+':'+localRoom.ludo?.seq+':'+localRoom.pool?.seq+':'+localRoom.domino?.seq+':'+localRoom.bowling?.seq+':'+localRoom.football?.seq+':'+localRoom.pause?.by+':'+localRoom.pause?.resumeAt+':'+localRoom.raceTourney?.seq;tick(localRoom,Date.now());const after=localRoom.phase+':'+localRoom.index+':'+localRoom.rush?.seq+':'+localRoom.blind?.seq+':'+localRoom.ludo?.seq+':'+localRoom.pool?.seq+':'+localRoom.domino?.seq+':'+localRoom.bowling?.seq+':'+localRoom.football?.seq+':'+localRoom.pause?.by+':'+localRoom.pause?.resumeAt+':'+localRoom.raceTourney?.seq;if(before!==after)accept(snapshot(localRoom,'local'));}updateGameBits();},60);
setInterval(()=>{if(token&&!polling)api('ping').catch(()=>{});},4000);
setInterval(()=>{if(!document.hidden)cloud.schedule(0)},8000);
window.addEventListener('hashchange',()=>{if(location.hash==='#home')navigate('home');});
navigate('home');
let invite=new URLSearchParams(location.search).get('room')?.trim().toUpperCase()||'';
function clearInvite(){const u=new URL(location.href);u.searchParams.delete('room');try{history.replaceState(history.state,'',u);}catch{}invite='';}
const saved=session.get();
async function restoreSaved(saved){
 try{const r=await api('state',null,saved.token);if(localRoom||token&&token!==saved.token)return false;connection('');enterOnline({token:saved.token,...r});return true}
 catch(err){
  if(localRoom||token&&token!==saved.token)return false;
  if(err.status===401||err.status===404){session.remove();connection('');if(invite)joinDialog(invite,clearInvite);return false}
  const d=modal('Recupera tu sala','<p class="muted">Tu sesión está guardada. Puede haber un problema temporal de conexión.</p><button class="btn btn-primary full" id="retry-room">Reconectar a mi sala</button><button class="btn btn-outline full" id="forget-room">Volver al inicio</button>')
  $('#retry-room').onclick=async()=>{d.close();await restoreSaved(saved)}
  $('#forget-room').onclick=()=>{session.remove();d.close();if(invite)joinDialog(invite,clearInvite)}
  return false
 }
}
function chooseInvitedRoom(saved,code){
 const d=modal('Tienes una nueva invitación',`<p>Recibiste una invitación a la sala <strong>${esc(code)}</strong>. Tu sesión anterior (${esc(saved.code||'sala guardada')}) sigue guardada.</p><p class="muted">Elige a cuál entrar. Si no consigues unirte a la nueva, puedes volver a la anterior.</p><button class="btn btn-primary full" id="open-invite">Entrar a ${esc(code)}</button><button class="btn btn-outline full" id="resume-saved">Volver a mi sala anterior</button>`);
 const resume=async()=>{if(token)return;const restored=await restoreSaved(saved);if(restored)clearInvite();};
 d.addEventListener('close',resume,{once:true});
 $('#resume-saved').onclick=()=>d.close();
 // The join form replaces the open dialog. Its close event restores the prior
 // session only if no new room was successfully entered.
 $('#open-invite').onclick=()=>joinDialog(code,clearInvite);
}
function clearChallenge(){
 const u=new URL(location.href);
 for(const k of ['juego','marca','count','time','difficulty','category','blindVariant','blindDifficulty','motorStart','motorSeries','motorDifficulty','motorWeather','motorVehicle','serie','reglas'])u.searchParams.delete(k);
 try{history.replaceState(history.state,'',u)}catch{}
}
function openScoreChallenge(challenge,prior=null){
 const {id,config}=challenge;
 const d=modal('¿Superas esta marca?',`<div class="rush-challenge-card"><img src="${coverPath(id)}" alt=""><span>RETO DE UN AMIGO</span><h3>${esc(mode(id).name)}</h3><strong>${config.target.toLocaleString('es-CL')} puntos</strong><p>${config.challengeSeed!=null?'La misma serie, en el mismo orden. ¡Intenta superar su récord!':esc(mode(id).desc)}</p></div>${prior?`<p class="muted">Tu sala ${esc(prior.code||'guardada')} se conserva. Puedes jugar el reto ahora y recuperar tu sala al salir.</p>`:''}<button id="accept7" class="btn btn-primary full">${prior?'Jugar el reto':'Aceptar reto'}</button>${prior?'<button id="resume-challenge-room" class="btn btn-outline full">Volver a mi sala</button>':''}`);
 let accepted=false,busy=false;
 if(prior){
  const resume=()=>{if(accepted||busy||room||token)return;clearChallenge();if(navigator.onLine)restoreSaved(prior);else connection('Tu sala queda guardada hasta que vuelvas a tener conexión.');};
  d.addEventListener('close',resume,{once:true});
  $('#resume-challenge-room').onclick=()=>d.close();
 }
 $('#accept7').onclick=async e=>{
  if(busy)return;busy=true;const b=e.currentTarget;b.disabled=true;
  const close=$('#close-dialog'),other=$('#resume-challenge-room'),cancel=e=>e.preventDefault();
  close.disabled=true;if(other)other.disabled=true;d.addEventListener('cancel',cancel);
  deferredRoom=prior;
  try{await startLocal({...config,study:true});if(!localRoom)throw Error('No se pudo iniciar el reto.');accepted=true;clearChallenge();d.close()}
  catch(err){deferredRoom=null;toast(err.message)}
  finally{busy=false;b.disabled=false;close.disabled=false;if(other)other.disabled=false;d.removeEventListener('cancel',cancel)}
 };
}
async function launchInitial(){
 const challenge=parseChallenge(location.href),challengeChoice=challengeInitialChoice(saved,invite,challenge);
 const tool=new URLSearchParams(location.search).get('herramienta');
 const publicName=new URLSearchParams(location.search).get('perfil')?.trim();
 if(!invite&&publicName&&publicName.length<=20){
   const u=new URL(location.href);u.searchParams.delete('perfil');try{history.replaceState(history.state,'',u)}catch{}
   const open=()=>showPublicProfile(publicName,(path)=>api(path,undefined,null))
   if(saved?.token){
    const d=modal('Perfil compartido',`<p>Recibiste el perfil público de <strong>${esc(publicName)}</strong>. Tu sala guardada se conserva.</p><button class="btn btn-primary full" id="open-public-profile">Ver perfil</button><button class="btn btn-outline full" id="resume-public-room">Volver a mi sala</button>`)
    d.addEventListener('close',()=>{if(!room&&!token){if(navigator.onLine)restoreSaved(saved);else connection('Tu sala queda guardada hasta que vuelvas a tener conexión.')}},{once:true})
    $('#open-public-profile').onclick=open;$('#resume-public-room').onclick=()=>d.close()
   }else open()
   return
 }

 if(!invite&&(isTool(tool)||tool==='catalogo')){
   if(saved?.token){
    const d=modal('Herramienta compartida',`<p>Tu sala ${esc(saved.code||'guardada')} se conserva. Puedes abrir esta herramienta y volver a tu sala en cualquier momento.</p><button class="btn btn-primary full" id="open-linked-tool">Abrir herramienta</button><button class="btn btn-outline full" id="resume-tool-room">Volver a mi sala</button>`);
    let opened=false;
    const clearTool=()=>{const u=new URL(location.href);u.searchParams.delete('herramienta');try{history.replaceState(history.state,'',u)}catch{}};
    d.addEventListener('close',()=>{if(opened||room||token)return;clearTool();if(navigator.onLine)restoreSaved(saved);else connection('Tu sala queda guardada hasta que vuelvas a tener conexión.')},{once:true});
    $('#open-linked-tool').onclick=()=>{opened=true;deferredRoom=saved;clearTool();d.close();navigate('tools',isTool(tool)?tool:null)};
    $('#resume-tool-room').onclick=()=>d.close();
   }else navigate('tools',isTool(tool)?tool:null);
   return;
 }
 if(challengeChoice==='choose'||challengeChoice==='challenge'){openScoreChallenge(challenge,challengeChoice==='choose'?saved:null);return;}
 const choice=roomInviteChoice(saved,invite,navigator.onLine);
 if(choice==='choose'){chooseInvitedRoom(saved,invite);}
 else if(choice==='restore'){if(await restoreSaved(saved)&&invite)clearInvite();}
 else if(choice==='offline'&&saved?.token){connection('Sin conexión · puedes jugar en solitario. Tu sala queda guardada para volver a entrar con señal.');}
 else if(choice==='join')joinDialog(invite,clearInvite);

 if(!room&&!invite&&challenge)setup(challenge.id);else if(!room&&!invite&&!saved?.token&&(/^#(feel|pulso)(?:\/|$)/.test(location.hash)||storage.get('view13','normal')==='feel'))feel();
}
const incomingTool=new URLSearchParams(location.search).get('herramienta');
if(cloud.needsSetup&&!saved?.token&&!new URLSearchParams(location.search).get('perfil')&&!['encuestas','eventos','compras','contador','vida'].includes(incomingTool))editProfile({first:true,after:launchInitial});else launchInitial();
startDayReminderHeartbeat();
startRaffleCloudSync({credential:()=>storage.get('gq-profile-cloud-v1',{}).credential||''});
if(cloud.configured)cloud.sync();
if(!navigator.onLine&&!room)connection('Sin conexión · juega en solitario. Tus puntos quedan guardados en este dispositivo.');
if('serviceWorker'in navigator && !['localhost','127.0.0.1'].includes(location.hostname)){
 let updateReady=false,knownController=!!navigator.serviceWorker.controller,swReg;
 const update=()=>{if(updateReady&&!room&&!newGames[specialKind]&&!$('#dialog').open){location.reload();return}if(swReg&&navigator.onLine)swReg.update().catch(()=>{})};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(knownController){updateReady=true;if(!room&&!newGames[specialKind]&&!$('#dialog').open)location.reload();else toast('Actualización lista. Se aplicará al volver al inicio.')} knownController=true});
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{swReg=r;update();return navigator.serviceWorker.ready}).then(()=>{offlineReady=true;document.querySelectorAll('[data-offline-ready]').forEach(el=>el.textContent='✓ Juegos locales listos sin conexión')}).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
 setInterval(()=>{if(!document.hidden&&!room&&!newGames[specialKind]&&!$('#dialog').open)update()},30000);
}

async function openCrossword(){try{if(room){toast('Sal de tu sala antes de abrir el crucigrama.');return;}const response=await fetch('data/cruci-chile.json');if(!response.ok)throw new Error('No se pudieron cargar los niveles.');const data=await response.json();cleanup();view='cruci';document.body.dataset.game='cruci';window.scrollTo(0,0);specialKind='cruci';specialView=createCrossword(main,data,{onExit:()=>navigate('home'),reduced,onComplete:(id,words,hints)=>saveArcadeResult({id:'cruci-level:'+id,mode:'cruci',kind:'solo',date:Date.now(),score:0,total:words,correct:words,streak:0,completed:true,win:null,accuracy:false,detail:'Nivel '+id+' completado · '+hints+' pistas'})});}catch(e){toast(e.message);}}
function sharedSetup(settings){modal('Impostor · pasa el teléfono',`<p class="muted">Entre 3 y 30 personas. Escribe un nombre por línea. Los roles y votos se ocultarán antes de pasar el teléfono.</p><form id="shared-form"><label class="field">Participantes<textarea id="shared-names" class="input" rows="8" required>${esc(profile.name)}
Jugador 2
Jugador 3</textarea></label><button class="btn btn-primary full">Repartir roles privados</button><p class="error-text" id="shared-error"></p></form>`);$('#shared-form').onsubmit=e=>{e.preventDefault();const names=$('#shared-names').value.split('\n').map(n=>n.trim()).filter(Boolean);if(names.length<3||names.length>30){$('#shared-error').textContent='Escribe entre 3 y 30 nombres.';return;}try{cleanup();view='pass-impostor';window.scrollTo(0,0);specialKind='pass';specialView=createPassImpostor(main,{names,settings,onExit:()=>navigate('home'),onProgress:state=>recordRoomProgress(state)});$('#dialog').close();}catch(e){$('#shared-error').textContent=e.message;}};}
function stickerDialog(target){const p=room?.players.find(p=>p.id===target);if(!p)return;modal('Un sticker para '+p.name,`<p class="muted">Solo tú y ${esc(p.name)} lo verán en el chat. No activará sonidos en otros dispositivos.</p><div class="sticker-picker">${['👏','💚','🔥','🥳','😎','🤝','🏆','😂','🦊','🐸','🦖','🌟'].map(e=>`<button data-send-sticker="${e}" aria-label="Enviar ${e}">${e}</button>`).join('')}</div>`);document.querySelectorAll('[data-send-sticker]').forEach(b=>b.onclick=async()=>{try{await action({type:'sticker',target,emoji:b.dataset.sendSticker});$('#dialog').close();groupChat.open();toast('Sticker enviado a '+p.name);}catch(e){toast(e.message);}});}
