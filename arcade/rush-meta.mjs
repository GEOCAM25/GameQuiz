// Original micro-games, one common lobby, countdown and scoring protocol.
export const RUSH_GAMES=Object.freeze({
 bomb:{name:'La bomba loca',emoji:'💣',seconds:60,max:10,tag:'PASA LA BOMBA',desc:'Pasa la bomba a un rival antes de que se acabe la mecha. ¡El último en pie gana!',skill:'Reflejos y persecución',color:'peach',family:'arena'},
 crown:{name:'Roba la corona 3D',emoji:'👑',seconds:90,max:10,tag:'REY DE LA ARENA',desc:'Atrapa la corona y escapa de tus amigos. Gana quien la conserve durante más tiempo.',skill:'Agilidad y estrategia',color:'yellow',family:'arena'},
 floor:{name:'Piso que desaparece',emoji:'🧊',seconds:60,max:10,tag:'ÚLTIMO EN PIE',desc:'Corre sobre plataformas que desaparecen bajo tus pies. Esquiva los huecos y sobrevive.',skill:'Supervivencia',color:'blue',family:'arena'},
 fruit:{name:'Corta frutas',emoji:'🍉',seconds:30,max:30,tag:'COMBOS EN 30 S',desc:'Desliza o toca las frutas, encadena cortes y esquiva las bombas.',skill:'Precisión y reflejos',color:'mint',family:'skill'},
 tower:{name:'Torre imposible',emoji:'🗼',seconds:45,max:30,tag:'APILA SIN CAER',desc:'Coloca cada bloque en su momento justo. ¡Haz la torre más alta sin derrumbarla!',skill:'Ritmo y precisión',color:'purple',family:'skill'},
 odd:{name:'Encuentra al diferente',emoji:'🔎',seconds:30,max:30,tag:'OJOS RÁPIDOS',desc:'Encuentra el intruso entre decenas de figuras. Cada acierto hace el desafío más intenso.',skill:'Atención visual',color:'pink',family:'social'},
 vote:{name:'¿Quién es más probable?',emoji:'😂',seconds:60,max:12,tag:'VOTA Y RÍETE',desc:'Solo con amigos. Voten en secreto y descubran a quién eligió el grupo.',skill:'Conocerse y reír',color:'purple',family:'social'},
 'snake-online':{name:'Serpiente en línea',emoji:'🐍',seconds:120,max:2,tag:'1 VS 1',desc:'Invita a un amigo. Tres vidas por jugador, seis frutas y obstáculos que aparecen con el tiempo. Gana el último en pie o quien sume más puntos al terminar.',skill:'Reflejos',color:'mint',family:'serpent'},
 cross:{name:'Cruza el caos',emoji:'🐸',seconds:60,max:30,tag:'CRUZA Y SOBREVIVE',desc:'Cruza calles, ríos y obstáculos a tiempo. Llega a la meta antes que tus rivales.',skill:'Reflejos y precisión',color:'mint',family:'cross'}
});
export const RUSH_IDS=Object.freeze(Object.keys(RUSH_GAMES));
export const isRush=mode=>Object.hasOwn(RUSH_GAMES,mode);
export const rushLimit=mode=>isRush(mode)?RUSH_GAMES[mode].max:30;
