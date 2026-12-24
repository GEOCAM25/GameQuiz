// Cada bloque reúne cuatro respuestas posibles. Cada fila aporta la pista de
// su respuesta y un breve dato para la revisión. El motor baraja las opciones.
export const EASY = {};
function pack(category, prompt, rows) {
  const cards = rows.trim().split('\n').map(row => row.trim().split('|'));
  if (cards.length !== 4 || cards.some(card => card.length !== 3)) {
    throw new Error('Grupo incompleto en ' + category);
  }
  const options = cards.map(card => card[0]);
  (EASY[category] ??= []).push(...cards.map(([, clue, detail], c) => ({
    q: '¿' + prompt.replace('…', clue) + '?',
    o: [...options],
    c,
    explanation: detail + '.'
  })));
}

pack('chile','Qué lugar de Chile reconocerías por …',`
Santiago|su Metro y el cerro San Cristóbal|El cerro está en pleno Parque Metropolitano
Valparaíso|sus ascensores y el puerto junto a los cerros Alegre y Concepción|Los ascensores conectan el plan con los cerros
Rapa Nui|los moáis frente al Pacífico|La isla también se conoce como Isla de Pascua
Chiloé|los palafitos de Castro|Estas casas de madera se alzan sobre pilotes`)
pack('chile','Qué encontrarías …',`
El desierto de Atacama|en el Norte Grande, con dunas y salares|Allí está el famoso Valle de la Luna
La cordillera de los Andes|al mirar al oriente desde Santiago|En invierno sus cumbres se cubren de nieve
El océano Pacífico|al navegar al oeste desde Viña del Mar|Baña toda la costa continental chilena
Torres del Paine|en Magallanes, con tres enormes torres de granito|El parque está en la Patagonia chilena`)

pack('onepiece','Quién … en la tripulación del Sombrero de Paja',`
Luffy|es el capitán|Sueña con ser el rey de los piratas
Nami|traza el rumbo del barco|Es la navegante del grupo
Sanji|cocina para todos|Suele pelear con patadas
Zoro|combate con tres espadas|Puede sostener una espada con la boca`)
pack('onepiece','Qué …',`
Un sombrero de paja|lleva Luffy en la cabeza|Lo recibió de Shanks
Un tesoro|buscan los piratas cuando hablan del One Piece|Su búsqueda impulsa la aventura
Un barco|tipo de transporte es el Going Merry|Fue el primer gran navío del grupo
Un reno|animal es Chopper|Es un reno que ejerce como médico`)

pack('rapidos','Quién … en la saga Rápido y Furioso',`
Dominic Toretto|lidera al grupo y llama familia a sus amigos|Todos lo conocen como Dom
Brian O’Conner|es el policía encubierto que se enamora de Mia|Paul Walker interpretó a Brian
Letty Ortiz|es la pareja de Dom|La piloto es interpretada por Michelle Rodríguez
Mia Toretto|es hermana de Dom y pareja de Brian|Mia también sabe manejar a gran velocidad`)
pack('rapidos','Qué …',`
Autos|vehículos protagonizan las carreras callejeras de la saga|Los motores y las carreras son parte central de la historia
Tokio|ciudad japonesa es la sede de las carreras de la tercera película|La tercera película se centra en el derrape
La familia|vínculo defiende Dom al hablar de su equipo|Dom trata a sus amigos como parientes
El nitro|usan los pilotos para obtener un impulso extra de velocidad|En la saga aparece en botellas conectadas al motor`)

pack('simpsons','Quién … en la familia Simpson',`
Homero|trabaja en la planta nuclear|Es el padre de Bart, Lisa y Maggie
Marge|lleva un peinado azul altísimo|Es la mamá de la familia
Bart|anda en patineta y hace travesuras|Es el hermano mayor
Lisa|toca el saxofón|La música es una de sus pasiones`)
pack('simpsons','Cómo se llama … en Los Simpson',`
Maggie|la bebé que usa chupete|Es la hija menor
Milhouse|el mejor amigo de Bart, de anteojos rojos|Es compañero de curso de Bart
Krusty|el payaso de la televisión|Es uno de los ídolos de Bart
Moe|el dueño de la taberna que frecuenta Homero|Atiende la barra de su propio local`)

pack('harrypotter','Quién … en Harry Potter',`
Harry|tiene una cicatriz con forma de rayo|La lleva en la frente
Ron|es el amigo pelirrojo de Harry que se apellida Weasley|Es hermano de Ginny
Hermione|es la amiga de Harry que se apellida Granger|Destaca por su afición a los libros
Voldemort|es el villano al que muchos temen nombrar|También lo llaman el Señor Tenebroso`)
pack('harrypotter','Qué …',`
Hogwarts|nombre tiene la escuela de magia de Harry|El colegio está en un castillo
Una escoba|monta Harry para volar en los partidos|Cada jugador vuela en una
Quidditch|deporte se juega en el aire en Hogwarts|Harry juega como buscador
Una varita|objeto agita Harry para lanzar hechizos|La suya tiene una pluma de fénix en su interior`)

pack('gastronomia','Qué plato pedirías si te ofrecen …',`
Un completo italiano|vienesa en pan con tomate, palta y mayonesa|Sus colores recuerdan a la bandera italiana
Una empanada de pino|masa rellena de carne, cebolla, huevo y aceituna|El pino se prepara con carne y cebolla
Una humita|pasta de choclo cocida en sus propias hojas|Las hojas suelen ir amarradas con una pita
Una sopaipilla|un disco frito de masa con zapallo para acompañar el pebre|En el centro de Chile es común agregar zapallo a la masa`)
pack('gastronomia','Qué ingrediente es la base de …',`
Palta|un guacamole|Se muele para darle una textura cremosa
Papa|un puré de acompañamiento que se hace con tubérculos|La papa se cuece antes de molerla
Garbanzo|un hummus tradicional|Se procesa cocido junto con tahini
Tomate|la salsa roja clásica de la pizza margarita|También lleva mozzarella y albahaca`)

pack('letras','Quién popularizó la canción «…»',`
Shakira|Waka Waka|Fue la canción oficial del Mundial de 2010
Luis Fonsi y Daddy Yankee|Despacito|Los dos artistas son puertorriqueños
Los Prisioneros|El baile de los que sobran|El grupo nació en San Miguel, Santiago
Violeta Parra|Gracias a la vida|La compositora chilena también la grabó`)
pack('letras','Qué palabra falta en «…»',`
Macarena|___, de Los del Río|Su coreografía se hizo famosa en los años noventa
Bicicleta|La ___, de Carlos Vives y Shakira|El título nombra un vehículo de dos ruedas
Camisa|La ___ negra, de Juanes|El cantante colombiano le dedicó el título a una prenda
Copa|La ___ de la vida, de Ricky Martin|Fue la canción oficial del Mundial de 1998`)

pack('stranger','Quién … en Stranger Things',`
Once|mueve objetos con la mente y adora los waffles|Sus amigos también la llaman El
Will|desaparece al comienzo de la primera temporada|Sus amigos lo buscan por todo Hawkins
Hopper|es el jefe de policía de Hawkins|Jim Hopper investiga la desaparición de Will
Joyce|es la madre de Will|Intenta comunicarse con él usando luces`)
pack('stranger','Qué … en Stranger Things',`
Bicicletas|usan los chicos para pedalear por Hawkins|Las usan para salir a investigar
Luces de Navidad|cuelga Joyce en la pared para hablar con Will|Escribe letras debajo de las luces
Walkie-talkies|aparatos portátiles usan para hablar por radio|Se comunican por el mismo canal
Calabozos y dragones|juego de rol reúne al grupo al comienzo|De allí sacan nombres para los monstruos`)

pack('cuerpo','Qué parte del cuerpo …',`
Corazón|bombea sangre a las arterias|Cada latido impulsa la sangre
Pulmones|se llena de aire al respirar|En los pulmones el oxígeno pasa a la sangre
Estómago|recibe la comida desde el esófago|Allí el alimento se mezcla con jugos digestivos
Cerebro|nos permite pensar y recordar|Es parte del sistema nervioso`)
pack('cuerpo','Qué usamos principalmente para …',`
Los ojos|ver los colores de un arcoíris|La retina capta la luz
La nariz|oler una flor|En la nariz hay receptores del olfato
La lengua|distinguir lo dulce de lo salado|Contiene receptores del gusto
Los oídos|escuchar un aplauso|El tímpano vibra con las ondas sonoras`)

pack('tronos','Qué apellido lleva …',`
Stark|Arya, la hermana de Sansa|Su familia es de Invernalia
Lannister|Tyrion, el hermano de Cersei|El león es el símbolo de su casa
Targaryen|Daenerys, la Madre de Dragones|Su casa tiene un dragón de tres cabezas como emblema
Baratheon|Robert, el rey al inicio de Juego de Tronos|Un ciervo coronado representa a su casa`)
pack('tronos','Qué … en Juego de Tronos',`
Dragones|criaturas aladas cría Daenerys|Sus tres dragones nacen al final de la primera temporada
Espadas|armas forman el Trono de Hierro|Se forjó con armas de enemigos vencidos
Hielo|material helado forma la gran barrera del norte|La Guardia de la Noche vigila el Muro
Cuervos|aves llevan mensajes entre castillos|Los maestres se encargan de enviarlos`)

pack('memes','Qué expresión usarías en un chat para …',`
JAJAJA|imitar una carcajada con la sílaba «ja»|La repetición imita las carcajadas
F|rendir homenaje en broma tras una derrota|El gesto viene de una instrucción de videojuego
POV|contar un meme desde un punto de vista|Son las iniciales en inglés de point of view
XD|dibujar una cara que ríe con los ojos apretados|Al girar la cabeza se ve una gran sonrisa`)
pack('memes','Qué ves en el meme de …',`
Un perro|Doge|Es un perro de raza shiba inu
Un gato|Grumpy Cat|Su expresión parece de enojo
Un dinosaurio|Chrome sin conexión y su pequeño corredor|El personaje salta sobre cactus
Una rana|Pepe the Frog|Se reconoce por su piel verde`)

pack('comerciales','Qué marca reconoces por …',`
McDonald’s|sus dos arcos dorados|Juntos se parecen a una M
Apple|su manzana mordida|Aparece en la parte de atrás del iPhone
Nike|su símbolo parecido a un visto bueno curvo|La marca lo llama Swoosh
Adidas|sus tres franjas en zapatillas deportivas|Las franjas también adornan prendas deportivas`)
pack('comerciales','Qué se anuncia cuando ves un comercial de …',`
Helados|Centella y Chirimoya Alegre en el congelador|Centella se vende en palito
Bebidas|Fanta y Sprite|Son bebidas gaseosas
Supermercados|Jumbo y Santa Isabel|Ambas cadenas tienen locales en Chile
Telefonía móvil|planes de minutos y datos de Entel|Los planes permiten hablar y navegar desde el celular`)

pack('telenovelas','Qué teleserie …',`
Yo soy Betty, la fea|tiene a Beatriz Pinzón trabajando en Ecomoda|Betty es una economista colombiana
Pasión de gavilanes|sigue a los hermanos Reyes y las hermanas Elizondo|La historia une a tres parejas
Machos|presenta a los siete hijos varones de Ángel Mercader|La familia Mercader vive en Viña del Mar
Romané|muestra a una comunidad gitana en Mejillones|Claudia Di Girolamo interpreta a Jovanka`)
pack('telenovelas','Qué palabra completa el título de la teleserie «…»',`
Cerro|___ Alegre|La historia se sitúa en Valparaíso
Oro|___ Verde|La trama gira en torno a la defensa de un bosque
Isla|___ Paraíso|La historia transcurre en una isla del sur de Chile
Amores|___ de Mercado|Dos gemelos intercambian sus vidas`)

pack('prehistoria','Qué animal prehistórico reconocerías por …',`
Triceratops|tres cuernos en la cara|Dos estaban sobre los ojos y uno en el hocico
Tiranosaurio rex|sus brazos diminutos frente a sus enormes mandíbulas|Caminaba sobre dos patas
Estegosaurio|las grandes placas a lo largo del lomo|También tenía púas en la cola
Mamut lanudo|su trompa y su espeso pelaje|Era un pariente de los elefantes`)
pack('prehistoria','Qué …',`
Fósiles|nombre reciben los restos de seres vivos conservados en las rocas|También pueden conservarse huellas
Paleontología|ciencia estudia los seres vivos a través de sus fósiles|Estudia desde microorganismos hasta dinosaurios
Huevos|ponían los dinosaurios en sus nidos|Se han encontrado huevos fosilizados
Aves|animales actuales descienden directamente de dinosaurios terópodos|Las gallinas y los gorriones pertenecen a este grupo`)

pack('learn','Cuántos …',`
3|lados tiene un triángulo|Sus lados se unen en tres vértices
4|cuartos forman una unidad|Cuatro cuartos completan un entero
7|días tiene una semana|Van del lunes al domingo
12|meses tiene un año|Van de enero a diciembre`)
pack('learn','Qué palabra es …',`
Grande|lo contrario de pequeño|Es un adjetivo de tamaño
Frío|lo contrario de caliente|Describe una temperatura baja
Noche|lo contrario de día|Es el período de oscuridad
Salir|lo contrario de entrar|Ambos verbos indican movimiento`)
pack('english','Cómo se dice «…» en inglés',`
Dog|perro|A dog es un perro
House|casa|My house significa mi casa
Water|agua|Cold water significa agua fría
Bread|pan|Fresh bread significa pan fresco`)
pack('english','Qué significa «…»',`
Buenos días|Good morning|Se usa por la mañana
Gracias|Thank you|Es una forma de agradecer
Por favor|Please|Suaviza una petición
Hasta luego|See you later|Es una despedida informal`)
pack('trivia','Qué usarías para …',`
Una brújula|encontrar el norte magnético|Su aguja se orienta con el campo magnético
Un paraguas|protegerte de la lluvia al caminar|La tela impide que el agua te moje
Una lupa|ampliar las letras pequeñas de un libro|Su lente aumenta la imagen
Un reloj|saber qué hora es|Puede ser digital o análogo`)
pack('trivia','Qué color …',`
Naranja|se obtiene al mezclar témpera roja y amarilla|El rojo y el amarillo forman el naranja
Verde|te permite avanzar en un semáforo|Es la señal que permite el paso
Azul|tiene el cielo despejado a mediodía|La atmósfera dispersa la luz azul
Blanco|tiene la nieve recién caída al sol|La nieve refleja casi toda la luz visible`)
pack('animales','Qué animal …',`
Jirafa|tiene un cuello muy largo y manchas marrones|Su altura le permite comer hojas altas
Elefante|aspira agua con la trompa|Después se la lleva a la boca
Cebra|tiene rayas blancas y negras y se parece al caballo|Es pariente de los caballos
Canguro|salta sobre sus grandes patas traseras y lleva a la cría en una bolsa|Es un marsupial`)
pack('animales','Qué animal …',`
Abeja|produce miel en una colmena|Transforma el néctar en miel
Araña|teje una red con seda para atrapar moscas|Muchas especies cazan con telas
Mariposa|antes de tener alas fue una oruga|Cambia de forma mediante la metamorfosis
Caracol|lleva una concha en espiral sobre el lomo|Es un molusco`)
pack('espacio','Qué astro …',`
Sol|es la estrella que nos ilumina de día|Está en el centro del sistema solar
Luna|es el satélite natural de la Tierra|Tarda cerca de un mes en dar una vuelta
Tierra|es nuestro hogar|Es el tercer planeta desde el Sol
Marte|recibe el apodo de planeta rojo|El óxido de hierro le da ese tono`)
pack('espacio','Cómo se llama …',`
Un astronauta|una persona que viaja al espacio|También se usa el término cosmonauta
Un telescopio|el instrumento que permite observar galaxias lejanas|Recoge luz de objetos distantes
La Vía Láctea|la galaxia en que vivimos|En ella se encuentra el sistema solar
Un eclipse solar|el fenómeno en que la Luna oculta al Sol|La Luna se interpone entre la Tierra y el Sol`)
pack('histchile','Qué se celebra en Chile …',`
Fiestas Patrias|el 18 de septiembre|Se recuerda la Primera Junta de Gobierno
Día de las Glorias Navales|el 21 de mayo|Se recuerda el Combate Naval de Iquique
Día del Trabajador|el 1 de mayo|La fecha también se conmemora en otros países
Año Nuevo|el 1 de enero|Comienza un nuevo año calendario`)
pack('histchile','Qué figura de Chile …',`
Gabriela Mistral|fue la primera latinoamericana en ganar el Nobel de Literatura|Recibió el premio en 1945
Arturo Prat|comandó la Esmeralda en Iquique|Fue capitán de la corbeta en 1879
Bernardo O’Higgins|lleva el mismo apellido que una región de la zona central|Fue director supremo de Chile
Pablo Neruda|tuvo una casa en Isla Negra y ganó el Nobel en 1971|También vivió en La Chascona`)
pack('disney','En qué película aparece …',`
El rey león|el cachorro Simba|Su papá se llama Mufasa
La sirenita|Ariel|Sueña con conocer el mundo de los humanos
Aladdín|un genio azul que concede deseos|Vive en una lámpara mágica
Frozen|el muñeco de nieve Olaf|Elsa tiene poderes de hielo`)
pack('disney','Qué objeto aparece en la historia de …',`
Un zapato de cristal|Cenicienta al perder algo en el baile|El príncipe intenta descubrir a quién le queda
Una manzana envenenada|Blancanieves al recibir un regalo de la reina|La reina se disfraza para engañarla
Una rosa encantada|La bella y la bestia al caer los pétalos|Marca cuánto tiempo queda para romper el hechizo
Una alfombra voladora|Aladdín al llevar a Jasmín por el cielo|Los lleva de paseo por la noche`)
pack('cine','Qué película trata de …',`
Titanic|un transatlántico que choca con un iceberg|Jack y Rose se conocen a bordo
Jurassic Park|un parque con dinosaurios vivos|Los visitantes quedan atrapados en la isla
Volver al futuro|un viaje en el tiempo en un DeLorean|Marty viaja en el auto del Doc
E.T.|un extraterrestre que quiere volver a casa|Un niño lo ayuda a contactar a los suyos`)
pack('cine','Quién se encarga de …',`
El director|dirigir a los actores en el rodaje|Coordina la interpretación y la puesta en escena
El guionista|escribir los diálogos del guion|También describe las acciones de cada escena
El actor|interpretar a un personaje frente a la cámara|Da vida al personaje
El montajista|unir las tomas en la sala de edición|Decide junto al director cómo encadenar las escenas`)
pack('deportes','En qué deporte se usa …',`
Tenis|una raqueta para sacar en Wimbledon|Se juega sobre césped en ese torneo
Básquetbol|un aro para encestar|El aro está sujeto a un tablero
Golf|un palo para meter una pelota en un hoyo|Gana quien necesita menos golpes
Boxeo|un par de guantes para pelear en un ring|Los combates se dividen en asaltos`)
pack('deportes','Qué disciplina practicarías con …',`
Natación|gorro y antiparras en una piscina|El crol es uno de sus estilos
Ciclismo|una bicicleta de ruta|El Tour de Francia es una de sus pruebas
Esquí|dos tablas largas y bastones en la nieve|Las tablas se ajustan a las botas
Surf|una tabla para montar olas en el mar|Pichilemu es famoso por sus olas`)
pack('tecnologia','Qué dispositivo usarías para …',`
Teclado|escribir tocando teclas|Incluye letras y números
Mouse|mover el puntero al deslizarlo por el escritorio|También se llama ratón
Impresora|pasar un documento digital al papel|Puede usar tinta o tóner
Micrófono|grabar tu voz|Convierte el sonido en una señal`)
pack('tecnologia','Qué símbolo suele indicar …',`
Una lupa|buscar en una aplicación|Abre un buscador
Un engranaje|ajustes del sistema|Permite cambiar preferencias
Un basurero|eliminar un archivo|Suele enviarlo a la papelera
Un triángulo hacia la derecha|reproducir un video|Es el botón de reproducción`)
pack('banderas','Qué capital visitarías si viajas a …',`
Santiago|Chile y paseas por el cerro Santa Lucía|El río Mapocho pasa por la capital
Buenos Aires|Argentina y visitas la Casa Rosada|Está junto al Río de la Plata
Lima|Perú y paseas por el malecón de Miraflores|Está frente al océano Pacífico
Montevideo|Uruguay y paseas por la rambla de Pocitos|Es la ciudad más poblada del país`)
pack('banderas','Qué país luce en su bandera …',`
Canadá|una hoja de arce roja|La hoja está en una franja blanca
Japón|un círculo rojo sobre fondo blanco|El disco representa al Sol
Brasil|un rombo amarillo sobre fondo verde|En el centro hay un círculo azul
Argentina|un sol entre dos franjas celestes|Es el Sol de Mayo`)
pack('pixar','En qué película de Pixar …',`
Toy Story|los juguetes cobran vida|Woody y Buzz son dos de ellos
Cars|compite el Rayo McQueen|El protagonista es un auto de carreras
Buscando a Nemo|un pez payaso busca a su hijo|Dory lo acompaña en su viaje
Ratatouille|una rata sueña con ser chef|Remy tiene un gran olfato`)
pack('pixar','Qué película de Pixar sigue a …',`
Coco|Miguel en el Día de Muertos|Miguel sueña con ser músico
Up|un anciano que hace volar su casa con globos|Russell viaja con él
Intensa-Mente|las emociones que viven dentro de Riley|Alegría y Tristeza viven una aventura
WALL·E|un pequeño robot que compacta basura|Su trabajo es limpiar la Tierra`)
pack('anime','En qué anime …',`
Pokémon|Ash viaja con Pikachu|Pikachu es su compañero eléctrico
Naruto|un joven ninja sueña con ser Hokage|Naruto vive en la Aldea de la Hoja
Sailor Moon|Serena se transforma en una guerrera de la Luna|La acompaña una gata llamada Luna
Supercampeones|Oliver Atom juega fútbol|Su sueño es triunfar con la pelota`)
pack('anime','Qué personaje de anime …',`
Goku|viaja en una nube voladora y hace el kamehameha|Es el protagonista de Dragon Ball
Luffy|busca el One Piece|Es capitán de una tripulación pirata
Doraemon|es un gato robot con un bolsillo lleno de inventos|Ayuda a Nobita
Pikachu|es amarillo y tiene la cola en forma de rayo|Es un Pokémon de tipo eléctrico`)
pack('futbol','Cuántos … en fútbol once',`
11|jugadores por equipo comienzan normalmente en cancha|Son diez de campo y un arquero
90|minutos dura el tiempo reglamentario adulto sin descuentos|Son dos tiempos de 45 minutos
2|tiempos tiene un partido sin alargue|Los separa el descanso
1|puntos suma cada equipo en un empate de liga con sistema 3-1-0|Ambos reciben una unidad`)
pack('futbol','A qué selección ha representado …',`
Argentina|Lionel Messi|Con la albiceleste ganó el Mundial de 2022
Chile|Alexis Sánchez|Es conocido como el Niño Maravilla
Portugal|Cristiano Ronaldo|Ganó la Eurocopa de 2016
Francia|Kylian Mbappé|Ganó el Mundial de 2018`)

pack('historia','Qué antigua civilización …',`
Egipcia|construyó las pirámides de Guiza|Los faraones gobernaban Egipto
Romana|levantó el Coliseo de Roma|Allí se celebraban combates de gladiadores
Inca|construyó Machu Picchu|Se encuentra en los Andes peruanos
Griega|celebraba los antiguos Juegos Olímpicos|Tenían lugar en Olimpia`)
pack('historia','Qué personaje histórico …',`
Neil Armstrong|fue la primera persona en pisar la Luna|Llegó en el Apolo 11
Leonardo da Vinci|pintó la Mona Lisa|La obra está en el Louvre
Cleopatra|fue reina de Egipto|Gobernó en la Antigüedad
Albert Einstein|desarrolló la teoría de la relatividad|Fue un físico nacido en Alemania`)
pack('geek','En qué juego …',`
Minecraft|se construye un mundo con bloques y se esquivan creepers|Hay modos creativo y supervivencia
Tetris|se acomodan piezas que caen para completar líneas|Las líneas completas desaparecen
Pac-Man|se comen puntos en un laberinto con fantasmas|Las píldoras grandes permiten perseguir a los fantasmas
Among Us|hay que descubrir al impostor de la tripulación|Las reuniones permiten votar`)
pack('geek','Qué palabra se usa para …',`
Cosplay|vestirse e interpretar a un personaje|Combina disfraz e interpretación
Spoiler|un dato que revela el final de una historia|Se suele avisar antes de contar uno
Gamer|una persona aficionada a los videojuegos|Viene de game, juego en inglés
Avatar|el personaje que te representa en un juego|Puede personalizarse`)
pack('curiosos','Cuántas …',`
8|patas tiene una araña|Son cuatro pares
6|caras tiene un dado cúbico|Cada cara es un cuadrado
24|horas tiene un día completo por definición|Dos veces doce son veinticuatro
52|cartas tiene una baraja de póker sin comodines|Son cuatro palos de trece cartas`)
pack('curiosos','Qué objeto tiene …',`
Un peine|dientes para ordenar el pelo|Los dientes separan los mechones
Una aguja de coser|un ojo por donde pasa el hilo|Ese agujero se llama ojo
Un piano|teclas y pedales para hacer música|Las teclas accionan pequeños martillos
Un libro|lomo, hojas y portada|El lomo une las tapas`)
pack('pop','Qué artista es conocido por …',`
Michael Jackson|el paso de baile moonwalk|Parece que camina hacia atrás mientras se desliza
Lady Gaga|su vestido hecho de carne|Lo lució en una entrega de premios
Taylor Swift|la gira The Eras Tour|La gira recorre etapas de su carrera
Bad Bunny|el apodo de Conejo Malo|Es la traducción de su nombre artístico`)
pack('pop','Qué grupo …',`
The Beatles|reunió a John, Paul, George y Ringo|Nació en Liverpool
BTS|tiene siete integrantes y viene de Corea del Sur|Es una de las bandas más conocidas del K-pop
Queen|tuvo a Freddie Mercury como vocalista|Grabó Bohemian Rhapsody
Spice Girls|incluía a Baby Spice y Sporty Spice|Cada integrante tenía un apodo`)
pack('marvel','Qué héroe de Marvel …',`
Thor|usa un martillo y domina el trueno|Su martillo se llama Mjolnir
Hulk|es el gigante verde de los Vengadores|Bruce Banner se transforma en Hulk
Iron Man|es el alter ego de Tony Stark|Usa una armadura tecnológica
Capitán América|lleva un escudo redondo con una estrella|Steve Rogers fue el primer Capitán América`)
pack('marvel','Qué personaje de Marvel …',`
Groot|parece un árbol que camina|Es miembro de los Guardianes de la Galaxia
Rocket|tiene aspecto de mapache|Es un experto en tecnología
Thanos|busca las seis Gemas del Infinito|Quiere reunirlas en su guantelete
Loki|es el hermano adoptivo de Thor|Se le conoce como el dios del engaño`)
pack('dc','Qué héroe de DC …',`
Flash|es famoso por correr a supervelocidad|Lleva un rayo como emblema
Aquaman|puede comunicarse con animales marinos|Está vinculado a la Atlántida
Mujer Maravilla|usa el lazo de la verdad|Es la princesa Diana
Linterna Verde|crea objetos con un anillo de poder verde|El anillo responde a su voluntad`)
pack('dc','Cómo se llama …',`
Clark Kent|Superman cuando trabaja como periodista en la Tierra|Trabaja como periodista
Bruce Wayne|Batman cuando se quita la máscara|Vive en Ciudad Gótica
Krypton|el planeta de origen de Superman|Allí nació Kal-El
Lex Luthor|un archienemigo calvo de Superman|Es un empresario muy inteligente`)
pack('dragonball','Quién … en Dragon Ball',`
Vegeta|es el príncipe de los saiyajin|Es rival de Goku
Piccolo|es el guerrero verde de Namek que entrena a Gohan|Es un gran maestro de Gohan
Bulma|es la inventora de la Corporación Cápsula|Creó el radar del dragón
Gohan|es el hijo mayor de Goku|Es hermano de Goten`)
pack('dragonball','Qué … en Dragon Ball',`
Siete|cantidad de esferas de la Tierra se necesita para invocar al dragón|Cada esfera tiene un número distinto de estrellas
Shenlong|dragón concede deseos al reunir las esferas de la Tierra|Aparece tras la invocación
Dorada|tonalidad toma la cabellera de Goku al transformarse por primera vez en supersaiyajin|El pelo también se levanta
Una nube|tipo de transporte volador amarillo usa Goku de niño|La nube lo lleva por el cielo`)
pack('starwars','Quién … en Star Wars',`
Yoda|es un pequeño maestro verde de orejas puntiagudas|Entrena a Luke
Darth Vader|respira tras una máscara negra y es padre de Luke|Antes se llamaba Anakin
Chewbacca|es el compañero peludo de Han Solo|Es un wookiee
Leia|es la hermana gemela de Luke|Es una líder de la Rebelión`)
pack('starwars','Qué … en Star Wars',`
Sable de luz|arma de hoja luminosa llevan los Jedi|Puede desviar disparos
Halcón Milenario|nave pilotan Han y Chewbacca|Es un carguero espacial
Estrella de la Muerte|estación espacial puede destruir planetas|La construyó el Imperio
La Fuerza|energía usan los Jedi para mover objetos a distancia|También la utilizan los Sith`)
pack('lotr','Quién … en El señor de los anillos',`
Frodo|lleva el Anillo desde la Comarca hacia Mordor|Es sobrino de Bilbo
Sam|acompaña a Frodo y es su jardinero|Su amistad es clave para la misión
Gandalf|es el mago gris de la Comunidad|Más tarde regresa vestido de blanco
Gollum|llama su tesoro al Anillo|Antes se llamaba Sméagol`)
pack('lotr','Qué lugar de la Tierra Media …',`
La Comarca|es el hogar de los hobbits protagonistas|Allí empieza el viaje de Frodo
Mordor|es el territorio de Sauron|Allí se encuentra el Monte del Destino
Rivendel|es el refugio élfico de Elrond|Allí se forma la Comunidad
Moria|es famoso por sus minas subterráneas|La Comunidad atraviesa sus túneles`)
pack('batman','Qué personaje … en las aventuras de Batman',`
Alfred|es el mayordomo de Bruce Wayne|También es su confidente
Robin|acompaña al héroe como su joven compañero|Dick Grayson fue el primero
El Guasón|tiene aspecto de payaso y una risa siniestra|También se conoce como Joker
Gatúbela|es una ladrona con orejas de gato en su traje|Su nombre es Selina Kyle`)
pack('batman','Cómo se llama …',`
Batimóvil|el auto de Batman|Está equipado con tecnología especial
Baticueva|el escondite subterráneo de Batman|Allí guarda sus equipos
Batiseñal|la luz que proyecta un murciélago en el cielo|La policía la usa para pedir ayuda
Ciudad Gótica|la ciudad que protege Batman|En inglés se llama Gotham City`)
pack('spiderman','Qué personaje de Spider-Man …',`
Peter Parker|recibe la picadura que lo convierte en el Spider-Man original|También trabaja como fotógrafo
Tía May|cría a Peter junto al tío Ben|Es una figura maternal para Peter
Doctor Octopus|usa cuatro brazos mecánicos|También se llama Otto Octavius
Duende Verde|vuela en un planeador y lanza bombas con forma de calabaza|Norman Osborn es el villano original`)
pack('spiderman','Qué … en las aventuras de Spider-Man',`
Una araña|animal pica a Peter|La picadura le da habilidades especiales
Telarañas|lanza para balancearse entre edificios|Se sujetan a los edificios
Nueva York|ciudad protege Peter habitualmente|Peter creció en Queens
Sentido arácnido|poder le avisa de un peligro cercano|Le permite reaccionar rápidamente`)
pack('shrek','Quién …',`
Fiona|es la princesa que Shrek rescata|Se transforma al caer la noche
Burro|acompaña a Shrek y habla sin parar|Se hacen amigos durante el viaje
Lord Farquaad|quiere casarse con Fiona para convertirse en rey|Gobierna Duloc
El Gato con Botas|usa espada, sombrero y una mirada irresistible en Shrek 2|Aparece en la segunda película`)
pack('shrek','Qué …',`
Un pantano|lugar llama hogar el ogro Shrek|Al principio quiere vivir allí en paz
Verde|color tiene la piel de Shrek|También es el color de Fiona como ogra
Una cebolla|verdura usa Shrek para explicar que los ogros tienen capas|Se lo explica a Burro
Una dragona|criatura alada vigila la torre de Fiona|Se enamora de Burro`)
pack('netflix','En qué serie de Netflix …',`
Merlina|la hija de la familia Addams estudia en Nunca Más|Su compañera de cuarto es Enid
La casa de papel|los atracadores usan máscaras de Dalí|El Profesor dirige el plan
El juego del calamar|los participantes compiten en juegos infantiles mortales|El primer juego incluye una muñeca gigante
Stranger Things|un grupo de amigos investiga sucesos extraños en Hawkins|Encuentran a una niña con poderes`)
pack('netflix','Qué función usarías en Netflix para …',`
Subtítulos|leer en pantalla lo que dicen los personajes|Puedes elegir entre los idiomas disponibles
Mi lista|guardar una serie para verla más tarde|Reúne los títulos que agregas
Omitir intro|saltar los créditos de apertura|Te lleva al final de la introducción
Pausa|detener un capítulo mientras vas por cabritas|Puedes reanudarlo desde ese punto`)
pack('hbo','Qué serie de HBO …',`
Juego de Tronos|muestra la lucha por el Trono de Hierro|Varias familias se disputan el poder
The Last of Us|sigue a Joel y Ellie tras una pandemia|Se basa en un videojuego
Los Soprano|sigue a un jefe mafioso que va a terapia|El protagonista se llama Tony
Succession|muestra a los hijos de Logan Roy disputándose un imperio de medios|El futuro de la empresa divide a la familia`)
pack('hbo','En qué serie de HBO aparece …',`
La casa del dragón|la princesa Rhaenyra Targaryen|La historia sigue a su familia
Sex and the City|la columnista Carrie Bradshaw|Vive en Nueva York
Euphoria|Rue, interpretada por Zendaya|Rue es la narradora de la serie
Barry|un asesino a sueldo que quiere ser actor|El protagonista se inscribe en clases de actuación`)
pack('famosos','Qué persona es famosa por …',`
Usain Bolt|sus carreras de 100 metros planos|El velocista es jamaicano
Serena Williams|sus títulos en el tenis|También compitió en dobles junto a Venus
Lionel Messi|llevar la camiseta 10 de Argentina en el fútbol|Fue capitán en el Mundial de 2022
Michael Jordan|jugar básquetbol con los Chicago Bulls|Es famoso por su camiseta 23`)
pack('famosos','Quién interpretó a …',`
Daniel Radcliffe|Harry Potter en las ocho películas principales|Tenía once años cuando empezó el rodaje
Emma Watson|Hermione Granger en el cine|También protagonizó La bella y la bestia
Leonardo DiCaprio|Jack en Titanic|Compartió pantalla con Kate Winslet
Robert Downey Jr.|Tony Stark en los Vengadores|Su personaje usa la armadura de Iron Man`)
pack('greys','Qué … en Anatomía de Grey',`
Meredith|nombre tiene la doctora Grey protagonista|Es hija de Ellis Grey
Seattle|ciudad estadounidense es el escenario principal|Allí se encuentra el hospital de la serie
Cirugía|especialidad médica estudian los internos al inicio|Aprenden a operar en el hospital
Derek|nombre tiene el neurocirujano Shepherd que se enamora de Meredith|Lo interpreta Patrick Dempsey`)
pack('greys','Qué encontrarías en el hospital de Anatomía de Grey para …',`
Un quirófano|realizar una operación|Es una sala preparada para cirugía
Un estetoscopio|escuchar los latidos del corazón|También se usa para escuchar la respiración
Una ambulancia|trasladar pacientes por carretera|Está equipada para atender emergencias
Una radiografía|ver la imagen de un hueso con rayos X|Permite observar muchas fracturas`)
pack('terror','Qué película de terror …',`
It|tiene un payaso llamado Pennywise|Los globos rojos anuncian su presencia
Chucky, el muñeco diabólico|tiene un muñeco pelirrojo que cobra vida|Su apariencia de juguete engaña
Tiburón|muestra ataques de un depredador marino en una playa|La dirigió Steven Spielberg
El aro|gira en torno a un video maldito|Una llamada anuncia lo que ocurrirá después`)
pack('terror','Qué criatura de terror suele …',`
Un vampiro|beber sangre con sus colmillos|Drácula es el ejemplo más conocido
Un hombre lobo|transformarse en bestia con la luna llena|La leyenda mezcla rasgos humanos y de lobo
Una momia|salir de un sarcófago envuelta en vendas|Es habitual en relatos sobre tumbas egipcias
Un fantasma|atravesar paredes y aparecer como un espíritu|Suele habitar casas embrujadas`)
pack('farandula','Qué figura de la televisión chilena …',`
Don Francisco|animó Sábados Gigantes|Su nombre es Mario Kreutzberger
Felipe Camiroaga|era conocida como el Halcón de Chicureo|Animó Buenos días a todos
Cecilia Bolocco|ganó Miss Universo en 1987|Representó a Chile
Diana Bolocco|es hermana de Cecilia y animó Gran Hermano Chile|Ha conducido programas de conversación y concursos`)
pack('farandula','Qué palabra usarías al hablar de …',`
Paparazzi|fotógrafos que siguen a las celebridades|Buscan imágenes de su vida cotidiana
Alfombra roja|una pasarela donde las estrellas posan al llegar a una gala|Allí suelen mostrar sus atuendos
Reality|un programa que sigue la convivencia de concursantes|Gran Hermano es un ejemplo
Autógrafo|la firma que un fan le pide a su artista favorito|Puede estar en una foto o un cuaderno`)
