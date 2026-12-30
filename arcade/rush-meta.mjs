import {CROSS_ROUTES,CROSS_PACES,crossRoute,crossPace} from './cross-modern.mjs'
import {SERPENT_MAPS,SERPENT_SPEEDS,serpentMap,serpentSpeed} from './serpent-modern.mjs'
import {voteDuration} from './vote-prompts.mjs'
// Original micro-games, one common lobby, countdown and scoring protocol.
export const RUSH_GAMES=Object.freeze({
 bomb:{name:'La bomba loca',emoji:'💣',seconds:60,max:10,tag:'PASA LA BOMBA',desc:'Pasa la bomba a un rival antes de que se acabe la mecha. ¡El último en pie gana!',skill:'Reflejos y persecución',color:'peach',family:'arena'},
 crown:{name:'Roba la corona 3D',emoji:'👑',seconds:90,max:10,tag:'REY DE LA ARENA',desc:'Atrapa la corona y escapa de tus amigos. Gana quien la conserve durante más tiempo.',skill:'Agilidad y estrategia',color:'yellow',family:'arena'},
 floor:{name:'Piso que desaparece',emoji:'🧊',seconds:60,max:10,tag:'ÚLTIMO EN PIE',desc:'Corre sobre plataformas que desaparecen bajo tus pies. Esquiva los huecos y sobrevive.',skill:'Supervivencia',color:'blue',family:'arena'},
 fruit:{name:'Corta frutas',emoji:'🍉',seconds:30,max:30,tag:'9 TIPOS · 30 S',desc:'Corta nueve tipos de fruta en tres fases. Encadena cortes en 1,3 s y esquiva las bombas (−75). Toca, arrastra o usa teclas 1–9.',skill:'Precisión y reflejos',color:'mint',family:'skill'},
 tower:{name:'Torre imposible',emoji:'🗼',seconds:45,max:30,tag:'GRÚA DE PRECISIÓN',desc:'Apila bloques con precisión en cuatro etapas. Conserva la anchura y encadena perfectos. Toca o pulsa Espacio.',skill:'Ritmo y precisión',color:'purple',family:'skill'},
 odd:{name:'Encuentra al diferente',emoji:'🔎',seconds:30,max:30,tag:'128 FIGURAS · 8 FAMILIAS',desc:'Encuentra la ficha distinta entre 8 familias de ilustraciones. Cuatro niveles, rachas, retos dorados ×2 y penalización por error. Toca o usa flechas y Enter.',skill:'Atención visual',color:'pink',family:'social'},
 vote:{name:'¿Quién es más probable?',emoji:'😂',seconds:60,max:12,tag:'VOTACIÓN SECRETA',desc:'Solo con amigos: 5 colecciones, 240 preguntas y rondas de 4, 6 u 8. Elijan en secreto y descubran juntos el resultado, sin ganador general. Toca o usa flechas y Enter.',skill:'Conocerse y reír',color:'purple',family:'social'},
 'snake-online':{name:'Serpiente en línea',emoji:'🐍',seconds:120,max:2,tag:'1 VS 1',desc:'Duelo entre amigos: tres vidas, seis frutas, doradas ×3 y obstáculos anunciados. Tres arenas y ritmos. Gana el último en pie o la mayor puntuación al finalizar.',skill:'Reflejos',color:'mint',family:'serpent'},
 cross:{name:'Cruza el caos',emoji:'🐸',seconds:60,max:30,tag:'CRUZA Y SOBREVIVE',desc:'Cruza tráfico, canales y balsas en 3 rutas y 3 ritmos. Salta de forma precisa, guarda refugios y llega antes que los demás. Solo o hasta 30 amigos.',skill:'Reflejos y precisión',color:'mint',family:'cross'}
});
export const RUSH_IDS=Object.freeze(Object.keys(RUSH_GAMES));
export const isRush=mode=>Object.hasOwn(RUSH_GAMES,mode);
export const rushLimit=mode=>isRush(mode)?RUSH_GAMES[mode].max:30;

// Lobby labels and readiness agree with the same per-game rules as the server.
export function rushLobbyInfo(mode,players=[],hostId,settings={}){
 if(!isRush(mode))return null;
 const meta=RUSH_GAMES[mode],limit=meta.max,min=meta.family==='arena'||['vote','snake-online'].includes(mode)?2:1;
 const connected=players.filter(p=>p.connected),ready=connected.filter(p=>p.ready||p.id===hostId).length;
 return {limit,min,connected:connected.length,ready,available:Math.max(0,limit-players.length),canStart:connected.length>=min&&players.length<=limit&&ready===connected.length,duration:(mode==='vote'?voteDuration(settings.voteRounds)/1000:meta.seconds)+' s · '+(min===limit?String(limit):min+'–'+limit)+' jugadores · '+meta.tag+(mode==='snake-online'?' · '+SERPENT_MAPS[serpentMap(settings.snakeMap)].name+' · '+SERPENT_SPEEDS[serpentSpeed(settings.snakeSpeed)].name:mode==='cross'?' · '+(crossRoute(settings.crossRoute)==='random'?'Ruta aleatoria':CROSS_ROUTES[settings.crossRoute].name)+' · '+CROSS_PACES[crossPace(settings.crossPace)].name:'')};
}
