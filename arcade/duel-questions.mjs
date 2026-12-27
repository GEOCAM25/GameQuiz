import {EASY} from './easy.mjs'

// Short, accessible questions for a reaction duel. Every group spans a
// different topic; the first answer in each row is the correct one.
const cards={}
function add(category,rows){
 cards[category]=rows.trim().split('\n').map(line=>{
  const [q,...o]=line.split('|');return {q,o,c:0,category}
 })
}
add('trivia',`
¿Cuántos días tiene una semana?|7|5|6|8
¿Qué instrumento indica la hora?|Reloj|Brújula|Regla|Balanza
¿Qué se usa para cortar papel?|Tijeras|Cuchara|Aguja|Martillo
¿Cuántos meses tiene un año?|12|10|11|13
¿Qué color resulta de azul y amarillo?|Verde|Rojo|Morado|Naranja
¿Cuál es el opuesto de frío?|Caliente|Suave|Lento|Oscuro
`)
add('chile',`
¿Cuál es la capital de Chile?|Santiago|Temuco|Valdivia|Talca
¿Qué océano baña las costas de Chile?|Pacífico|Atlántico|Índico|Ártico
¿Qué cordillera recorre Chile?|Los Andes|Los Alpes|Himalaya|Pirineos
¿Qué ciudad es famosa por sus ascensores?|Valparaíso|Calama|Chillán|Osorno
¿Qué isla es famosa por sus moáis?|Rapa Nui|Chiloé|Juan Fernández|Tierra del Fuego
¿Qué baile es nacional de Chile?|Cueca|Tango|Samba|Merengue
`)
add('animales',`
¿Qué animal tiene una trompa larga?|Elefante|Jirafa|Rinoceronte|Hipopótamo
¿Qué animal lleva a sus crías en una bolsa?|Canguro|Panda|Tigre|Zorro
¿Qué insecto produce miel?|Abeja|Mosca|Hormiga|Grillo
¿Qué animal tiene ocho brazos?|Pulpo|Delfín|Tiburón|Ballena
¿Qué ave no puede volar?|Pingüino|Águila|Paloma|Loro
¿Cuál es un mamífero marino?|Ballena|Sardina|Medusa|Merluza
`)
add('gastronomia',`
¿Qué fruta es la base del guacamole?|Palta|Manzana|Pera|Kiwi
¿De qué se hace principalmente el pan?|Harina|Azúcar|Sal|Aceite
¿Qué alimento se obtiene de la leche?|Queso|Arroz|Tomate|Papa
¿De qué país es originaria la pizza?|Italia|México|China|Chile
¿Qué fruta se usa para hacer vino?|Uva|Naranja|Plátano|Pera
¿Qué se usa para preparar una tortilla de huevo?|Huevos|Fideos|Lechuga|Chocolate
`)
add('deportes',`
¿En qué deporte se lanza a una canasta?|Básquetbol|Tenis|Fútbol|Rugby
¿Qué deporte se practica en Wimbledon?|Tenis|Golf|Natación|Boxeo
¿Qué se usa para jugar golf?|Palos|Raquetas|Patines|Guantes
¿En qué deporte se nada?|Natación|Ciclismo|Atletismo|Vóleibol
¿Cuántos anillos tiene el símbolo olímpico?|5|3|4|6
¿Qué deporte se practica sobre hielo con patines?|Hockey sobre hielo|Rugby|Béisbol|Handball
`)
add('futbol',`
¿Cuántos jugadores tiene un equipo de fútbol en cancha?|11|7|9|13
¿Cómo se llama el jugador que cuida el arco?|Arquero|Delantero|Árbitro|Capitán
¿Qué tarjeta indica expulsión?|Roja|Verde|Azul|Blanca
¿Cuánto dura un tiempo reglamentario de fútbol?|45 minutos|30 minutos|60 minutos|90 minutos
¿Qué indica un gol?|Balón en la portería|Saque de banda|Tiro de esquina|Fuera de juego
¿Qué selección es conocida como la Roja en Chile?|Chile|Brasil|Uruguay|Argentina
`)
add('espacio',`
¿Cuál es el planeta rojo?|Marte|Venus|Saturno|Mercurio
¿Qué astro nos da luz durante el día?|Sol|Luna|Marte|Cometa
¿Qué orbita alrededor de la Tierra?|Luna|Júpiter|Sol|Saturno
¿Cuál es el planeta más grande del sistema solar?|Júpiter|Tierra|Venus|Marte
¿Qué planeta es famoso por sus anillos?|Saturno|Mercurio|Tierra|Marte
¿Cómo se llama nuestra galaxia?|Vía Láctea|Andrómeda|Orión|Halcón
`)
add('banderas',`
¿Cuál es la capital de Argentina?|Buenos Aires|Lima|Asunción|Montevideo
¿Cuál es la capital de España?|Madrid|Barcelona|Sevilla|Valencia
¿Cuál es la capital de Francia?|París|Roma|Lisboa|Berlín
¿Cuál es la capital de Perú?|Lima|Cusco|Quito|La Paz
¿Qué país tiene forma de bota?|Italia|Grecia|Islandia|Portugal
¿Qué país tiene una hoja de arce en su bandera?|Canadá|Chile|México|Japón
`)
add('cuerpo',`
¿Qué órgano bombea la sangre?|Corazón|Pulmón|Hígado|Estómago
¿Cuántos dedos tiene normalmente una mano?|5|4|6|7
¿Con qué órgano respiramos?|Pulmones|Riñones|Ojos|Oídos
¿Qué sentido permite oler?|Olfato|Gusto|Tacto|Vista
¿Qué parte protege el cerebro?|Cráneo|Rodilla|Codo|Costilla
¿Qué órgano usamos principalmente para pensar?|Cerebro|Corazón|Piel|Páncreas
`)
add('tecnologia',`
¿Qué usamos para escribir en un computador?|Teclado|Parlante|Monitor|Cámara
¿Qué permite escuchar sonido sin molestar a otros?|Audífonos|Micrófono|Impresora|Teclado
¿Qué dispositivo captura fotografías?|Cámara|Router|Reloj|Cargador
¿Qué se usa para conectar a internet sin cable?|Wi-Fi|USB|HDMI|DVD
¿Qué elemento permite mover el cursor?|Ratón|Micrófono|Impresora|Parlante
¿Qué dispositivo imprime en papel?|Impresora|Escáner|Monitor|Router
`)
add('cine',`
¿Qué personaje vive en un pantano?|Shrek|Simba|Elsa|Nemo
¿Quién es el vaquero de Toy Story?|Woody|Buzz|Rex|Nemo
¿Qué personaje usa una capa y es de Gotham?|Batman|Hulk|Thor|Aquaman
¿En qué película hay dinosaurios en un parque?|Jurassic Park|Titanic|Frozen|Cars
¿Qué personaje busca a su hijo Nemo?|Marlin|Dory|Simba|Woody
¿En qué película aparece el ogro Shrek?|Shrek|Aladdín|Frozen|Moana
`)
add('historia',`
¿Qué civilización construyó las pirámides de Guiza?|Egipcia|Romana|Vikinga|Maya
¿Quién fue el primer ser humano en pisar la Luna?|Neil Armstrong|Isaac Newton|Albert Einstein|Galileo
¿Dónde se originaron los Juegos Olímpicos antiguos?|Grecia|Italia|Chile|Egipto
¿Qué ciudad romana sepultó el Vesubio?|Pompeya|Atenas|Esparta|Venecia
¿Qué civilización tenía su capital en Cusco?|Inca|Romana|Egipcia|China
¿Qué país regaló la Estatua de la Libertad a EE. UU.?|Francia|Italia|España|Canadá
`)
add('pop',`
¿Qué personaje amarillo vive en una piña?|Bob Esponja|Pikachu|Simba|Snoopy
¿Qué personaje de Pokémon es amarillo?|Pikachu|Charmander|Squirtle|Bulbasaur
¿Cómo se llama el padre de Bart Simpson?|Homero|Ned|Moe|Milhouse
¿Quién usa un martillo llamado Mjolnir?|Thor|Iron Man|Hulk|Batman
¿Qué héroe tiene un escudo redondo?|Capitán América|Flash|Thor|Loki
¿Qué personaje es un erizo azul de videojuegos?|Sonic|Mario|Kirby|Yoshi
`)
add('naturaleza',`
¿Qué necesitan las plantas para crecer?|Agua y luz|Solo sal|Petróleo|Arena seca
¿Qué es el agua al congelarse?|Hielo|Vapor|Sal|Tierra
¿Qué fenómeno ilumina el cielo durante una tormenta?|Relámpago|Arcoíris|Niebla|Nieve
¿Qué tipo de árbol produce bellotas?|Roble|Pino|Palmera|Cerezo
¿Qué estación suele ser la más fría?|Invierno|Verano|Otoño|Primavera
¿Qué instrumento mide la temperatura?|Termómetro|Reloj|Brújula|Regla
`)

// Do not include lyric-completion questions or very niche themes in the
// default deck. Other curated short questions enrich the same topics.
const extra=['disney','pixar','anime','curiosos','prehistoria','marvel','dc','shrek','geek','famosos','simpsons','harrypotter']
export const duelCategories={trivia:'Cultura general',chile:'Chile',animales:'Animales',espacio:'Espacio',deportes:'Deportes',cine:'Cine',futbol:'Fútbol',tecnologia:'Tecnología',banderas:'Geografía y capitales',gastronomia:'Gastronomía',cuerpo:'Cuerpo humano',historia:'Historia',pop:'Cultura pop',naturaleza:'Naturaleza',disney:'Disney',pixar:'Pixar',anime:'Anime',curiosos:'Curiosidades',prehistoria:'Prehistoria',marvel:'Marvel',dc:'DC',shrek:'Shrek',geek:'Videojuegos y geek',famosos:'Famosos',simpsons:'Los Simpson',harrypotter:'Harry Potter'}
export function curatedDuelBank(category=null){
 const ids=category?[category]:[...Object.keys(cards),...extra]
 const seen=new Set()
 return ids.flatMap(id=>[...(cards[id]||[]),...(EASY[id]||[]).map(q=>({...q,category:id}))]).filter(q=>{
  const ok=q.q.length<=63&&q.o.length===4&&q.o.every(o=>o.length<=17)&&new Set(q.o).size===4&&q.o[q.c]&&!seen.has(q.q)
  if(ok)seen.add(q.q)
  return ok
 }).map(q=>({...q,easy:true}))
}
