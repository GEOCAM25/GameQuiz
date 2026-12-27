// Banco original de preguntas breves. Cada ficha tiene cuatro alternativas
// inequívocas, una respuesta y un dato de repaso. El motor mezcla alternativas.
export const EXTRA = {};
function add(category, rows) {
  EXTRA[category] = rows.trim().split('\n').map(line => {
    const [q, correct, a, b, c, explanation] = line.split('|').map(s => s.trim());
    const o = [correct, a, b, c];
    if (!q || o.some(x => !x) || new Set(o).size !== 4 || !explanation)
      throw new Error('Ficha incompleta de ' + category + ': ' + line);
    return {q, o, c:0, explanation};
  });
}
add('chile', `
¿De qué color es la estrella solitaria ubicada en el cuadrado azul de la bandera chilena?|Blanco|Rojo|Verde|Amarillo|La estrella blanca está en el cantón azul.
¿Qué océano baña las costas de Chile continental?|Pacífico|Índico|Atlántico|Ártico|La larga costa chilena da al océano Pacífico.
¿Con qué país comparte Chile su frontera oriental más extensa?|Argentina|Perú|Brasil|Uruguay|Gran parte de la frontera con Argentina recorre los Andes.
¿Qué fruta da origen al mote con huesillos?|Durazno|Manzana|Pera|Cereza|Los huesillos son duraznos deshidratados.
¿Qué zona de Chile es especialmente conocida por el cultivo de la uva y el vino?|Zona central|Antártica|Altiplano|Islas Diego Ramírez|Los valles centrales poseen condiciones favorables para la viticultura.
¿Qué animal aparece junto al cóndor en el escudo nacional?|Huemul|Puma|Guanaco|Zorro|El huemul es un ciervo nativo del sur andino.
¿Qué baile es tradicionalmente asociado a la Chiloé insular?|Sirilla|Tango|Marinera norteña|Samba|La sirilla es uno de los bailes tradicionales chilotes.
¿En qué provincia están las famosas capillas de mármol del lago General Carrera?|General Carrera|Cordillera|Petorca|Chiloé|Las formaciones se encuentran junto a Puerto Río Tranquilo.
¿Qué significa la palabra «palafito»?|Casa elevada sobre pilotes|Un tipo de barco|Una pieza de cerámica|Un baile tradicional|Los palafitos permiten edificar sobre aguas poco profundas.
¿Qué ciudad es famosa por sus ascensores urbanos históricos?|Valparaíso|Talca|Calama|Punta Arenas|Los ascensores comunican el plan y los cerros porteños.
`);
add('onepiece', `
¿Quién es el hermano adoptivo de Luffy que posee el poder del fuego antes de Sabo?|Portgas D. Ace|Trafalgar Law|Usopp|Koby|Ace usaba el poder de la Mera Mera no Mi.
¿Qué instrumento suele tocar Brook en la tripulación?|Violín|Trompeta|Tambor|Acordeón|Brook es un músico que toca el violín, entre otros instrumentos.
¿Qué le permite hacer a Nico Robin su fruta del diablo?|Hacer brotar partes de su cuerpo|Leer la mente|Convertirse en luz|Controlar la arena|Robin puede hacer aparecer extremidades en diversas superficies.
¿Cómo se llama el padre de Usopp?|Yasopp|Shanks|Garp|Rayleigh|Yasopp pertenece a la tripulación de Shanks.
¿Qué animal representa la proa del Going Merry?|Oveja|León|Tiburón|Águila|El primer gran barco de los Sombrero de Paja tiene una figura de oveja.
¿Quién entrenó a Luffy en el uso del haki durante el salto temporal?|Silvers Rayleigh|Crocodile|Buggy|Smoker|Rayleigh, antiguo tripulante de Roger, fue su maestro.
¿Qué accesorio usa habitualmente Zoro en una de sus orejas?|Tres pendientes|Una pluma roja|Un reloj|Un parche verde|Tres pendientes dorados caracterizan su aspecto.
¿Qué isla celeste visitan los Sombrero de Paja?|Skypiea|Dressrosa|Alabasta|Wano|Skypiea se encuentra sobre el mar de nubes.
¿Qué nombre tiene la embarcación que reemplazó al Going Merry?|Thousand Sunny|Red Force|Moby Dick|Oro Jackson|Franky participó en la construcción del Thousand Sunny.
¿Quién es el autor del manga original de One Piece?|Eiichiro Oda|Akira Toriyama|Masashi Kishimoto|Tite Kubo|Eiichiro Oda inició la publicación del manga en 1997.
`);
add('rapidos', `
¿Qué actor interpreta a Roman Pearce?|Tyrese Gibson|Vin Diesel|Sung Kang|Jason Statham|Tyrese Gibson se incorporó a la saga en la segunda película.
¿Qué actor interpreta a Tej Parker?|Ludacris|Dwayne Johnson|John Cena|Kurt Russell|Ludacris da vida al experto en tecnología.
¿Qué automóvil clásico negro está asociado a Dominic Toretto?|Dodge Charger|Volkswagen Escarabajo|Mini Cooper|Fiat 500|El Dodge Charger de 1970 se hizo un icono de la saga.
¿En qué ciudad transcurre gran parte de Tokyo Drift?|Tokio|Seúl|Pekín|Singapur|La tercera película sigue a un joven piloto en Japón.
¿Qué forma de carreras es protagonista de Tokyo Drift?|Derrapes|Rally de hielo|Carrera de lanchas|Motocross|El drifting requiere controlar un deslizamiento lateral.
¿Qué actriz interpreta a Letty Ortiz?|Michelle Rodríguez|Jordana Brewster|Gal Gadot|Eva Mendes|Letty acompaña a Dom desde la primera entrega.
¿Qué nombre tienen los agentes protagonistas del derivado de 2019?|Hobbs y Shaw|Dom y Brian|Han y Sean|Roman y Tej|Hobbs & Shaw reúne a dos antiguos adversarios.
¿Qué vehículo lleva una escena de la saga hasta el espacio en F9?|Un Pontiac Fiero|Una bicicleta|Una lancha|Un tractor|Roman y Tej viajan en un Fiero modificado para una misión.
¿Qué película muestra un gran robo de una bóveda en Río de Janeiro?|Fast Five|Tokyo Drift|2 Fast 2 Furious|Hobbs & Shaw|Fast Five traslada la acción a Brasil.
¿Qué actor dio vida a Brian O’Conner?|Paul Walker|Lucas Black|Sung Kang|Tyrese Gibson|Paul Walker interpretó al expolicía desde la película original.
`);
add('simpsons', `
¿Qué tipo de animal es Ayudante de Santa Claus?|Perro|Gato|Hámster|Conejo|La familia adoptó al galgo en el primer episodio navideño.
¿Cómo se llama la taberna que frecuenta Homero?|La taberna de Moe|El Kwik-E-Mart|El Crustáceo Cascarudo|El Central Perk|Moe atiende el bar de Springfield.
¿Qué objeto perdido de la infancia intenta recuperar el señor Burns en un episodio?|Un oso de peluche llamado Bobo|Un trompo de madera|Una bicicleta|Una caja musical|Bobo es el osito de la infancia de Burns.
¿Qué instrumento toca habitualmente Lisa?|Saxofón|Arpa|Tuba|Violín|Lisa es aficionada al jazz y al saxofón.
¿Qué personaje es el portero escocés de la escuela?|Willy|Otto|Lenny|Carl|El jardinero Willy trabaja en la escuela primaria.
¿Qué medio de transporte suele conducir Otto?|Autobús escolar|Tren|Ambulancia|Helicóptero|Otto conduce el autobús de los alumnos.
¿Qué profesión tiene Troy McClure dentro de la serie?|Actor|Médico|Policía|Panadero|Troy presenta películas educativas y programas.
¿Qué objeto utiliza Bart a menudo para desplazarse por Springfield?|Su patineta|Una tabla de surf|Un trineo|Un remo|La patineta es uno de sus accesorios más reconocibles.
¿Qué aparato de comunicación usa Bart para llamar a Moe y gastar bromas?|Teléfono|Telégrafo|Brújula|Fax|Sus llamadas con nombres falsos son un gag recurrente.
¿Quién creó la familia Simpson para televisión?|Matt Groening|Seth MacFarlane|Trey Parker|Jim Davis|Matt Groening creó sus personajes para cortos televisivos.
`);
add('harrypotter', `
¿Qué personaje vigila la entrada a la sala común de Gryffindor desde un retrato?|La Dama Gorda|Un dragón|Un elfo doméstico|Un centauro|El retrato pide una contraseña a los estudiantes.
¿Qué posición juega Harry en el equipo de quidditch?|Buscador|Guardián|Golpeador|Cazador|El buscador intenta atrapar la snitch dorada.
¿Qué nombre tiene el hipogrifo que conoce Harry en tercer año?|Buckbeak|Fawkes|Nagini|Aragog|Buckbeak se defiende cuando Draco lo insulta.
¿Qué elemento usa el mapa del Merodeador para mostrar personas?|Sus nombres y huellas|Retratos fotográficos|Cartas de colores|Imanes|El mapa revela la ubicación de las personas en Hogwarts.
¿Quién es el fantasma de Gryffindor?|Nick Casi Decapitado|El Barón Sanguinario|La Dama Gris|El Fraile Gordo|Sir Nicholas flota por los pasillos de Hogwarts.
¿Qué objeto contiene los recuerdos que se pueden observar en un líquido brillante?|El pensadero|La piedra filosofal|El giratiempo|La espada de Gryffindor|El pensadero permite revisar recuerdos.
¿Qué materia enseña la profesora Sprout?|Herbología|Astronomía|Pociones|Adivinación|Pomona Sprout cuida plantas mágicas.
¿Qué criatura es Fawkes, el compañero de Dumbledore?|Fénix|Basilisco|Unicornio|Grifo|Los fénix renacen de sus cenizas.
¿Qué forma adopta el Patronus de Harry?|Ciervo|Nutria|Caballo|Gato|El ciervo está relacionado con su padre.
¿Qué criatura transporta carruajes de Hogwarts y solo ven algunos estudiantes?|Thestrals|Hippogriffs|Nifflers|Elfos|Los thestrals son caballos alados que pueden ver quienes han comprendido la muerte.
`);
add('gastronomia', `
¿Qué ingrediente aporta el color amarillo intenso a muchos curris?|Cúrcuma|Perejil|Vainilla|Pimienta blanca|La cúrcuma contiene pigmentos amarillos naturales.
¿Qué tipo de masa se utiliza para preparar una quiche clásica?|Masa quebrada|Masa para churros|Pan rallado|Tortilla de maíz|La base quebrada se hornea con un relleno salado.
¿Qué fruto seco se muele para el mazapán tradicional?|Almendra|Nuez de Brasil|Castaña|Maní|El mazapán suele elaborarse con almendras y azúcar.
¿Qué plato italiano se cocina añadiendo caldo poco a poco al arroz?|Risotto|Lasaña|Focaccia|Panna cotta|Remover y añadir caldo ayuda a darle cremosidad.
¿Qué legumbre es el ingrediente principal del hummus tradicional?|Garbanzo|Poroto negro|Lenteja|Arveja|El hummus combina garbanzos y pasta de sésamo.
¿Qué hierba aromática es esencial en el pesto genovés clásico?|Albahaca|Cilantro|Romero|Menta|La salsa tradicional usa albahaca, aceite, ajo y otros ingredientes.
¿Qué significa cocinar «al baño María»?|Calentar un recipiente dentro de agua caliente|Cocinar únicamente al vapor directo|Freír en aceite frío|Asar sobre brasas|El agua distribuye el calor de forma suave.
¿De qué se obtiene la polenta tradicional?|Maíz|Trigo sarraceno|Quinoa|Centeno|La harina o sémola de maíz se cocina con líquido.
¿Qué ingrediente da textura elástica al mochi japonés?|Arroz glutinoso|Papa|Maíz|Cebada|El arroz glutinoso molido aporta su textura característica.
¿Qué técnica convierte leche en yogur?|Fermentación|Congelación|Destilación|Evaporación|Las bacterias transforman lactosa en ácido láctico.
`);
add('letras', `
¿Qué grupo chileno publicó el álbum Corazones en 1990?|Los Prisioneros|Los Tres|Chancho en Piedra|La Ley|Corazones marcó una etapa electrónica de Los Prisioneros.
¿Qué banda popularizó la canción «La espada y la pared»?|Los Tres|Los Bunkers|La Ley|Lucybell|La obra da nombre a uno de sus álbumes.
¿Quién interpretó «Gracias a la vida» en su álbum Las últimas composiciones?|Violeta Parra|Cecilia|Myriam Hernández|Paloma San Basilio|Violeta Parra publicó la canción en 1966.
¿Qué canción de Queen comparte título con la película biográfica protagonizada por Rami Malek?|Bohemian Rhapsody|Radio Ga Ga|A Kind of Magic|Somebody to Love|La película toma el título de la obra de Queen.
¿Qué artista grabó «Imagine»?|John Lennon|Paul McCartney|David Bowie|Elton John|La canción integra el álbum homónimo de 1971.
¿Qué grupo sueco grabó «Dancing Queen»?|ABBA|A-ha|Roxette|Europe|La canción se convirtió en uno de sus mayores éxitos.
¿Qué músico publicó «Thriller»?|Michael Jackson|Prince|Stevie Wonder|James Brown|Es también el nombre de su álbum de 1982.
¿Qué agrupación chilena canta «Llueve sobre la ciudad»?|Los Bunkers|Los Tres|Los Jaivas|Sinergia|La canción se incluye en Vida de perros.
¿Qué cantante popularizó «La incondicional»?|Luis Miguel|Alejandro Sanz|Chayanne|Cristian Castro|La canción pertenece al álbum Busca una mujer.
¿Qué artista chilena publicó el álbum Mon Laferte Vol. 1?|Mon Laferte|Anita Tijoux|Francisca Valenzuela|Denise Rosenthal|Este álbum incluye «Tu falta de querer».
`);
add('stranger', `
¿Qué juego de mesa de fantasía juegan los amigos en el primer episodio?|Dungeons & Dragons|Monopoly|Catan|Scrabble|El grupo emplea el vocabulario del juego para nombrar amenazas.
¿Qué alimento favorito suele comer Eleven?|Waffles Eggo|Papas fritas|Hamburguesas|Helado de menta|Los waffles son uno de sus gustos más reconocibles.
¿Qué personaje trabaja en una heladería en el centro comercial Starcourt?|Steve Harrington|Joyce Byers|Jim Hopper|Jonathan Byers|Steve trabaja en Scoops Ahoy junto a Robin.
¿Qué medio usan los amigos para estar en contacto a distancia?|Walkie-talkies|Fax|Telégrafo|Correo aéreo|Las radios portátiles son habituales en sus aventuras.
¿Qué niña nueva llega a Hawkins en la segunda temporada?|Max Mayfield|Nancy Wheeler|Barb Holland|Erica Sinclair|Max destaca por su habilidad con el monopatín y los videojuegos.
¿Qué personaje es hermano mayor de Will?|Jonathan|Dustin|Lucas|Mike|Jonathan Byers es hijo de Joyce.
¿Cómo se llama la hermana menor de Lucas?|Erica|Robin|Holly|Suzie|Erica se une al grupo en sus aventuras.
¿Qué hobby desarrolla Jonathan?|Fotografía|Escultura|Patinaje profesional|Carpintería|Jonathan suele llevar una cámara fotográfica.
¿Qué objeto utiliza Joyce para comunicarse de forma extraordinaria en la primera temporada?|Luces navideñas|Una brújula|Una radio de coche|Una cámara de cine|Las luces forman un sistema de comunicación con el otro mundo.
¿En qué década se ambientan las primeras temporadas?|Década de 1980|Década de 1960|Década de 2000|Década de 2010|La estética, música y tecnología reflejan los años ochenta.
`);
add('cuerpo', `
¿Qué órgano produce la bilis?|Hígado|Páncreas|Estómago|Bazo|El hígado produce bilis, que puede almacenarse en la vesícula.
¿Qué articulación une brazo y antebrazo?|Codo|Rodilla|Muñeca|Tobillo|El codo permite doblar y extender el antebrazo.
¿Qué partes del pulmón son pequeños sacos donde se intercambian gases?|Alvéolos|Neuronas|Válvulas|Tendones|En los alvéolos, el oxígeno llega a la sangre.
¿Qué parte coloreada del ojo regula la entrada de luz?|Iris|Córnea|Retina|Cristalino|El iris modifica el tamaño de la pupila.
¿Qué tipo de célula sanguínea transporta principalmente oxígeno?|Glóbulo rojo|Plaqueta|Linfocito|Monocito|La hemoglobina de los glóbulos rojos transporta oxígeno.
¿Cuál es la capa más externa de la piel?|Epidermis|Dermis|Médula|Pleura|La epidermis actúa como barrera exterior.
¿Qué une normalmente un tendón?|Músculo y hueso|Hueso y hueso|Nervio y vena|Diente y lengua|El tendón transmite al hueso la fuerza muscular.
¿Qué órgano principal filtra desechos de la sangre y produce orina?|Riñón|Bazo|Corazón|Pulmón|Los riñones filtran sangre y regulan agua y sales.
¿Qué tejido flexible amortigua muchas articulaciones?|Cartílago|Esmalte|Médula espinal|Retina|El cartílago ayuda a reducir el roce entre huesos.
¿Qué parte de la lengua percibe sustancias disueltas para distinguir sabores?|Papilas gustativas|Vellosidades intestinales|Alvéolos|Glándulas sudoríparas|Las papilas contienen estructuras sensoriales del gusto.
`);
add('tronos', `
¿Cómo se llama el lobo huargo de Jon Snow?|Fantasma|Verano|Nymeria|Viento Gris|Fantasma es un lobo blanco, compañero de Jon.
¿Qué castillo guarda el hogar ancestral de los Stark?|Invernalia|Roca Casterly|Altojardín|Bastión de Tormentas|Invernalia se encuentra en el Norte.
¿Qué animal aparece en el emblema de la casa Lannister?|León|Ciervo|Pulpo|Halcón|El león dorado identifica a los Lannister.
¿Qué personaje se distingue por ser un hábil arquero y amigo de Arya?|Anguy|Varys|Pycelle|Bronn|Anguy pertenece a la Hermandad sin Estandartes.
¿En qué continente se encuentran los Siete Reinos?|Poniente|Essos|Sothoryos|Ulthos|La mayor parte de la historia política ocurre en Poniente.
¿Cómo se llama la isla ancestral de los Targaryen en Poniente?|Rocadragón|Pyke|Tarth|El Rejo|Rocadragón se asienta sobre una isla volcánica.
¿Qué personaje es conocido como la Mano del Rey al inicio de la serie, tras la muerte de Jon Arryn?|Eddard Stark|Jaime Lannister|Sandor Clegane|Loras Tyrell|Robert viaja al Norte para ofrecerle el cargo a Ned.
¿Qué animal es el símbolo de la casa Greyjoy?|Kraken|Lobo|León|Cuervo|La cultura de las Islas del Hierro está ligada al mar.
¿Qué personaje se hace amigo de Samwell Tarly en el Muro?|Jon Snow|Joffrey Baratheon|Viserys Targaryen|Gregor Clegane|La amistad se forja en la Guardia de la Noche.
¿Qué criatura cría Daenerys después de una ceremonia funeraria?|Dragón|Grifo|Basilisco|Unicornio|Tres dragones nacen de sus huevos.
`);
add('memes', `
¿Qué animal aparece en el meme internacional Doge?|Perro shiba inu|Gato persa|Conejo|Hámster|El meme se popularizó con una foto de Kabosu.
¿Qué dibujo representa la expresión Rage Guy?|Un rostro gritando|Una flor|Un mapa|Un reloj|Los rage comics utilizan rostros exagerados.
¿Qué animal aparece en la animación Nyan Cat?|Gato|Pato|Perro|Tortuga|El gato pixelado tiene un cuerpo de pastel y deja un arcoíris.
¿Qué hace el personaje del meme Hide the Pain Harold?|Sonríe con expresión incómoda|Baila|Corre una maratón|Duerme|La expresión del modelo se convirtió en símbolo de incomodidad.
¿En qué situación se suele usar un meme de comparación «Expectativa vs. realidad»?|Cuando algo sale distinto a lo previsto|Para dar direcciones|Para medir temperatura|Para calcular un impuesto|Contrasta lo esperado y lo ocurrido.
¿Qué unidad gráfica forma las caras expresivas de muchos memes en mensajes?|Emoji|Código postal|Firma digital|Fuente de alimentación|Los emojis representan emociones y conceptos.
¿Qué formato de imagen animada fue muy popular para compartir reacciones?|GIF|PDF|CSV|TXT|El formato GIF permite reproducir una secuencia de cuadros.
¿Qué personaje televisivo inspiró el meme del arbusto donde alguien desaparece?|Homero Simpson|Don Ramón|Mr. Bean|Barney|Homero retrocede hasta quedar oculto en un seto.
¿Qué expresión se representa con el gesto de taparse la cara con una mano?|Facepalm|Pulgar arriba|Saludo militar|Beso|El facepalm suele expresar vergüenza, frustración o incredulidad.
¿Qué objeto redondo suele servir para representar una inversión inesperada en memes de UNO?|Una carta de reversa|Una fichita de ajedrez|Una canica|Una moneda|La carta de reversa invierte el sentido de juego.
`);
add('comerciales', `
¿Qué marca de zapatillas se reconoce por su símbolo Swoosh?|Nike|Puma|Reebok|New Balance|La marca usa una forma curva conocida como Swoosh.
¿Qué cadena de supermercados utiliza un elefante verde como mascota de marca?|Jumbo|Unimarc|Lider|Santa Isabel|Jumbo se distingue por su mascota de elefante verde.
¿Qué marca de snacks produce los chips con forma de silla de montar vendidos en tubo?|Pringles|Doritos|Cheetos|Takis|Pringles utiliza un envase cilíndrico reconocible.
¿Qué nombre comercial identifica un chocolate con barquillo de Nestlé?|KitKat|Tic Tac|Skittles|Halls|KitKat se distingue por sus barras de barquillo cubiertas.
¿Qué cadena de comida rápida es conocida por su símbolo de dos arcos dorados?|McDonald’s|Subway|KFC|Pizza Hut|Los arcos forman la M de su logotipo.
¿Qué marca de construcción de juguetes es conocida por sus ladrillos encajables?|LEGO|Play-Doh|Hot Wheels|Rubik's|Los ladrillos LEGO se unen con protuberancias.
¿Qué producto suele vender una tienda especializada en la marca Bata?|Calzado|Parlantes|Muebles|Frutas|Bata es una marca histórica de zapatos.
¿Qué marca de cereales se asocia al tigre Tony?|Kellogg’s|Nescafé|Lipton|Quaker|Tony representa los cereales de maíz azucarados de la marca.
¿Qué marca tiene un logotipo de una manzana mordida?|Apple|LG|Samsung|Sony|Apple emplea una manzana con un mordisco en su silueta.
¿Qué refresco es conocido por un logotipo circular rojo, blanco y azul?|Pepsi|Fanta|Sprite|Schweppes|El círculo de Pepsi combina esos colores.
`);
add('telenovelas', `
¿Qué actor chileno interpreta al personaje Juan Herrera en la serie Los 80?|Daniel Muñoz|Francisco Melo|Álvaro Rudolphy|Jorge Zabaleta|Daniel Muñoz interpreta al padre de familia en la serie.
¿Qué telenovela tiene como protagonista a una mujer que trabaja en una empresa de moda, Ecomoda?|Yo soy Betty, la fea|María la del Barrio|La usurpadora|Rubí|Betty se desempeña como economista y secretaria en Ecomoda.
¿En qué país se estrenó la novela original Pasión de gavilanes?|Colombia|Chile|Argentina|Venezuela|La serie fue una producción colombiana.
¿Qué apellido tienen los tres hermanos protagonistas de Pasión de gavilanes?|Reyes|Elizondo|Montenegro|Mendoza|Juan, Óscar y Franco son hermanos Reyes.
¿Qué profesión tiene Betty en la novela colombiana original?|Economista|Enfermera|Cantante|Cocinera|Su talento financiero resulta fundamental en Ecomoda.
¿Qué actriz mexicana protagonizó María la del Barrio?|Thalía|Verónica Castro|Lucero|Adela Noriega|Thalía interpreta a María Hernández.
¿Qué actor interpreta a Armando Mendoza en Yo soy Betty, la fea?|Jorge Enrique Abello|Fernando Colunga|Mario Cimarro|Jaime Camil|Jorge Enrique Abello da vida al ejecutivo de Ecomoda.
¿Qué telenovela chilena estrenada en 2000 presenta una ambientación gitana?|Romané|Rompecorazón|La Fiera|Pampa Ilusión|Romané narra historias de una comunidad gitana en Mejillones.
¿Qué localidad inspira la ambientación de la telenovela chilena La Fiera?|Chiloé|Arica|Santiago|Isla Robinson Crusoe|La Fiera está ambientada en la isla de Chiloé.
¿Qué novela chilena se ambienta en una oficina salitrera ficticia?|Pampa Ilusión|Brujas|Machos|Aquelarre|Pampa Ilusión recrea la vida en el norte salitrero.
`);
add('prehistoria', `
¿Qué dinosaurio tenía largas placas a lo largo del lomo?|Stegosaurus|Triceratops|Velociraptor|Iguanodon|Las placas óseas del Stegosaurus son su rasgo más visible.
¿Qué animal marino prehistórico tenía un largo cuello y aletas?|Plesiosaurio|Tyrannosaurus|Triceratops|Mamut|Los plesiosaurios eran reptiles marinos, no dinosaurios.
¿Qué animal prehistórico famoso tenía largos colmillos curvados y pelaje abundante?|Mamut lanudo|Dodo|Avestruz|Tritón|El mamut lanudo estaba adaptado a ambientes fríos.
¿Qué estudia la paleontología?|Fósiles y vida del pasado|Fenómenos meteorológicos|Composición de estrellas|Idiomas antiguos|Los fósiles permiten reconstruir la historia de la vida.
¿Qué dinosaurio de tres cuernos se reconoce por su gran gola ósea?|Triceratops|Allosaurus|Diplodocus|Oviraptor|Triceratops tenía dos grandes cuernos sobre los ojos y otro sobre el hocico.
¿Qué grupo de animales actuales desciende de dinosaurios terópodos?|Aves|Tiburones|Ballenas|Cocodrilos|Las aves modernas son dinosaurios avianos.
¿Qué material suele conservar huellas antiguas al endurecerse?|Sedimento|Vapor de agua|Aceite|Gas helio|La huella puede quedar en barro o arena que se vuelve roca.
¿Qué nombre recibe la era que incluye Triásico, Jurásico y Cretácico?|Mesozoico|Cenozoico|Paleozoico|Hádico|El Mesozoico abarca gran parte de la historia de los dinosaurios no avianos.
¿Qué tipo de animal era el pterosaurio?|Reptil volador|Pez óseo|Mamífero marsupial|Insecto|Los pterosaurios no eran dinosaurios; constituían otro grupo de reptiles.
¿Qué fósil se reconoce por su concha enrollada en espiral?|Amonite|Trilobite|Mamut|Pterodáctilo|Los amonites eran moluscos marinos.
`);
add('learn', `
¿Cuánto es 7 por 8?|56|48|63|54|Siete grupos de ocho forman 56.
¿Qué parte de una planta absorbe agua del suelo?|Raíz|Flor|Fruto|Semilla|Las raíces absorben agua y sales minerales.
¿Qué figura tiene cinco lados?|Pentágono|Octágono|Hexágono|Triángulo|Penta indica cinco.
¿Qué unidad usarías para medir la masa de una mochila?|Kilogramo|Litro|Metro|Segundo|El kilogramo es una unidad de masa.
¿Cuál es el plural de luz?|Luces|Luzes|Luzs|Lucez|La Z cambia a C antes de E.
¿Qué gas necesitan los humanos para respirar?|Oxígeno|Helio|Hidrógeno|Metano|El cuerpo usa oxígeno para obtener energía.
¿Cuántos grados tiene un ángulo recto?|90|45|180|360|Un ángulo recto mide 90 grados.
¿Qué número romano representa diez?|X|V|L|C|X equivale a diez.
¿Qué instrumento señala el norte magnético?|Brújula|Termómetro|Cronómetro|Regla|Una aguja imantada se orienta con el campo terrestre.
¿Qué palabra es un adjetivo en «perro grande»?|Grande|Perro|Ambas|Ninguna|Grande describe al perro.
¿En qué estado de la materia se encuentra el vapor de agua invisible?|Gaseoso|Sólido|Líquido|Metálico|El vapor de agua es gas.
¿Qué continente está al sur de Europa, al otro lado del Mediterráneo?|África|Oceanía|América|Asia|El mar Mediterráneo separa parte de Europa de África.
¿Qué número es mayor, 0,8 o 0,75?|0,8|0,75|Son iguales|No se pueden comparar|0,8 equivale a 0,80, mayor que 0,75.
¿Cuántos mililitros tiene un litro?|1000|100|10|10 000|Mili representa una milésima.
¿Qué nombre tiene el cambio del agua líquida a sólido?|Congelación|Evaporación|Sublimación|Condensación|Al disminuir la temperatura suficientemente se forma hielo.
¿Cómo se llama el signo «¿» en español?|Interrogación de apertura|Admiración de cierre|Coma|Dos puntos|Las preguntas directas llevan signos de interrogación de apertura y cierre.
`);
add('english', `
¿Cómo dices «buenos días» en inglés?|Good morning|Good night|Goodbye|Good luck|Good morning es el saludo matutino.
¿Qué significa «window»?|Ventana|Puerta|Techo|Suelo|Window designa una ventana.
Completa: I ___ a student.|am|are|is|be|Con I usamos am.
¿Qué palabra corresponde a «jueves»?|Thursday|Tuesday|Friday|Sunday|Thursday es el cuarto día laboral de la semana.
¿Qué significa «red»?|Rojo|Azul|Verde|Blanco|Red es el color rojo.
Completa: She ___ two brothers.|has|have|having|had gotting|Con she, en presente, usamos has.
¿Cómo dices «doce» en inglés?|Twelve|Twenty|Two|Thirty|Twelve corresponde al número 12.
¿Qué significa «next to»?|Al lado de|Debajo de|Encima de|Lejos de|Next to indica proximidad.
Completa: They ___ playing football.|are|is|am|be|Con they el verbo to be es are.
¿Qué palabra significa «zapato»?|Shoe|Shirt|Sock|Hat|Shoe es un zapato.
¿Cuál es el pasado de eat?|Ate|Eated|Eats|Eating|Eat es irregular y su pasado es ate.
¿Qué pregunta sirve para conocer la hora?|What time is it?|How old are you?|Where are you?|What is your name?|What time is it? pregunta qué hora es.
¿Qué significa «hungry»?|Hambriento|Sediento|Cansado|Aburrido|Hungry indica hambre.
Completa: This book is ___ than that one.|cheaper|cheapest|cheaply|cheapness|Comparative cheaper significa más barato.
¿Cómo se traduce «I can swim»?|Sé nadar|Quiero dormir|Puedo correr|Estoy leyendo|Can expresa habilidad o posibilidad.
¿Qué palabra representa «otoño» en inglés británico?|Autumn|Winter|Spring|Summer|Autumn corresponde al otoño.
`);
add('trivia', `
¿Qué unidad monetaria se utiliza en Japón?|Yen|Won|Rupia|Dólar canadiense|La moneda japonesa es el yen.
¿Qué figura del ajedrez se mueve en forma de L?|Caballo|Torre|Alfil|Reina|El caballo salta dos casillas en una dirección y una perpendicular.
¿Qué metal es líquido a temperatura ambiente habitual?|Mercurio|Cobre|Hierro|Aluminio|El mercurio se funde cerca de −39 grados Celsius.
¿Qué instrumento permite medir la presión atmosférica?|Barómetro|Termómetro|Velocímetro|Anemómetro|El barómetro mide presión del aire.
¿Qué país tiene forma de bota en los mapas de Europa?|Italia|Portugal|Polonia|Suecia|La península italiana se reconoce por esa silueta.
¿Qué ciencia estudia el comportamiento de los astros?|Astronomía|Geología|Botánica|Lingüística|La astronomía estudia objetos y fenómenos celestes.
¿Qué animal representa una pieza del zodíaco de Piscis?|Peces|León|Cabra|Escorpión|Piscis suele representarse con dos peces.
¿Qué material se obtiene de las fibras de ciertas plantas y es habitual en camisetas?|Algodón|Mármol|Acero|Granito|El algodón es una fibra vegetal.
¿Qué número es VII en numeración romana?|7|8|9|11|V más dos I equivale a 7.
¿En qué deporte se usa un disco llamado puck?|Hockey sobre hielo|Baloncesto|Golf|Rugby|Los jugadores deslizan el disco sobre el hielo.
`);
add('animales', `
¿Qué ave no voladora es originaria de Nueva Zelanda?|Kiwi|Flamenco|Tucán|Pavo real|El kiwi es un ave pequeña, terrestre y nocturna.
¿Qué mamífero marino utiliza colmillos muy largos para apoyarse en el hielo?|Morsa|Delfín|Foca común|Nutria marina|Las morsas poseen caninos superiores alargados.
¿Qué invertebrado fabrica una telaraña con seda?|Araña|Escarabajo|Hormiga|Mariposa|Las arañas producen seda mediante hileras.
¿Qué mamífero se protege enrollándose en una bola y tiene escamas de queratina?|Pangolín|Capibara|Lémur|Mapache|Las escamas protegen al pangolín de depredadores.
¿Qué animal tiene una lengua larga y pegajosa para atrapar insectos y puede cambiar de color?|Camaleón|Iguana marina|Tortuga|Salamandra|Los camaleones coordinan ojos móviles y lengua rápida.
¿Qué animal es un primate de Madagascar conocido por su cola anillada?|Lémur de cola anillada|Suricata|Oso panda|Koala|Este lémur posee bandas alternadas en la cola.
¿Qué equinodermo marino tiene cinco brazos con frecuencia?|Estrella de mar|Calamar|Atún|Medusa|Muchas estrellas de mar tienen cinco brazos.
¿Qué mamífero pone huevos y tiene pico parecido al de un pato?|Ornitorrinco|Castor|Nutria|Marmota|El ornitorrinco pertenece a los monotremas.
¿Qué ave es capaz de volar hacia atrás?|Colibrí|Cigüeña|Cóndor|Avestruz|El colibrí mueve las alas de forma que puede retroceder.
¿Qué animal africano destaca por sus manchas y cuello muy largo?|Jirafa|Hipopótamo|Rinoceronte|Elefante|Su cuello le permite alcanzar hojas elevadas.
`);
add('espacio', `
¿Qué planeta alberga la Gran Mancha Roja?|Júpiter|Neptuno|Venus|Mercurio|Es una enorme tormenta de Júpiter.
¿Cómo se llama la galaxia en la que se encuentra el Sol?|Vía Láctea|Andrómeda|Sombrero|Triángulo|El Sol se encuentra dentro de la Vía Láctea.
¿Qué fenómeno provoca que la Luna parezca ocultar al Sol?|Eclipse solar|Equinoccio|Aurora boreal|Supernova|La Luna se interpone entre la Tierra y el Sol.
¿Qué nombre recibe la región de un agujero negro más allá de la cual la luz no puede escapar?|Horizonte de sucesos|Fotosfera|Corona|Cinturón de asteroides|El horizonte separa lo que puede escapar de lo que no.
¿Qué planeta tarda más en girar sobre su eje que en dar una vuelta al Sol?|Venus|Tierra|Marte|Júpiter|Venus gira muy lentamente sobre su eje.
¿Qué objeto de pequeño tamaño orbita el Sol y suele desarrollar una cola al acercarse a él?|Cometa|Planeta rocoso|Luna|Púlsar|El calor solar libera gases y polvo de los cometas.
¿Qué planeta es conocido por sus anillos más visibles?|Saturno|Mercurio|Venus|Tierra|Saturno posee un sistema de anillos de hielo y roca.
¿Cómo se llama el robot de la NASA que llegó a Marte en 2021?|Perseverance|Voyager 1|Hubble|Galileo|Perseverance aterrizó en el cráter Jezero.
¿Qué unidad mide distancias interestelares y equivale al recorrido de la luz en un año?|Año luz|Segundo|Unidad de masa solar|Grado|Un año luz es una distancia, no una duración.
¿Qué planeta tiene dos lunas llamadas Fobos y Deimos?|Marte|Saturno|Venus|Mercurio|Fobos y Deimos son sus pequeños satélites.
`);
add('histchile', `
¿Qué institución cultural conserva la memoria documental de Chile en Santiago?|Biblioteca Nacional|Palacio de la Moneda|Mercado Central|Estadio Nacional|La Biblioteca Nacional se fundó en 1813.
¿Qué presidente chileno gobernó entre 1990 y 1994?|Patricio Aylwin|Eduardo Frei Montalva|Jorge Alessandri|Ricardo Lagos|Aylwin inició el período democrático de 1990.
¿Qué edificio de Santiago fue construido originalmente para acuñar monedas?|La Moneda|La Chascona|La estación Mapocho|El Museo de Bellas Artes|Su función original explica su nombre.
¿Qué músico chileno compuso la obra «La cantata Santa María de Iquique»?|Luis Advis|Víctor Jara|Ángel Parra|Patricio Manns|Luis Advis creó la cantata popular sobre hechos históricos.
¿Con qué país se firmó el Tratado de Paz y Amistad de 1904?|Bolivia|Brasil|Ecuador|Paraguay|El tratado reguló relaciones entre Chile y Bolivia.
¿Qué escritora chilena creó el personaje Papelucho?|Marcela Paz|Isabel Allende|Marta Brunet|María Luisa Bombal|Papelucho es el protagonista de una serie de libros de Marcela Paz.
¿Qué científico de origen polaco exploró la naturaleza chilena en el siglo XIX?|Ignacio Domeyko|Alexander Fleming|Louis Pasteur|Gregor Mendel|Domeyko contribuyó a la mineralogía y a la educación chilena.
¿Qué ciudad universitaria acoge la Casa Central de la Universidad de Concepción?|Concepción|Talca|Ovalle|Los Andes|Su campus principal está en Concepción.
¿Qué denominación recibió el período de auge de las oficinas de nitrato en el norte?|Ciclo salitrero|Ciclo cauchero|Ciclo cafetero|Ciclo azucarero|El nitrato se utilizó como fertilizante e insumo industrial.
¿Cómo se llama el museo de la memoria y los derechos humanos ubicado en Santiago?|Museo de la Memoria y los Derechos Humanos|Museo de Historia Natural|Museo de Arte Contemporáneo|Museo Interactivo Mirador|El museo fue inaugurado en 2010.
¿Qué poetisa chilena usaba como seudónimo Gabriela Mistral?|Lucila Godoy Alcayaga|Elena Caffarena|Teresa Wilms Montt|María Luisa Bombal|Lucila Godoy escribió bajo el nombre Gabriela Mistral.
¿Qué personaje histórico chileno aparece en el billete de 5000 pesos de la familia de billetes estrenada en 2009?|Gabriela Mistral|Arturo Prat|Manuel Rodríguez|Andrés Bello|El billete tiene en su reverso imágenes de bosque y un tucúquere.
¿Qué navegante europeo atravesó en 1520 el estrecho que hoy lleva su nombre?|Hernando de Magallanes|Francis Drake|Américo Vespucio|Cristóbal Colón|El estrecho conecta el Atlántico y el Pacífico.
¿En qué ciudad se encuentra el cerro tutelar llamado La Campana, con parque nacional en la región circundante?|Olmué|Pucón|Vicuña|Ancud|Olmué da acceso al Parque Nacional La Campana.
¿Qué ciudad fue sede del Campeonato Mundial de Fútbol de 1962 donde Chile obtuvo el tercer puesto?|Santiago|Bogotá|Buenos Aires|Madrid|Chile derrotó a Yugoslavia en el Estadio Nacional.
¿Qué personalidad política y educadora chilena impulsó el sufragio femenino y fue abogada?|Elena Caffarena|Margot Duhalde|Cecilia Vicuña|Rosita Serrano|Caffarena fue una figura destacada en la campaña por los derechos civiles de las mujeres.
`);
add('disney', `
¿Qué objeto encantado marca el tiempo restante para romper el hechizo en La bella y la bestia?|Una rosa encantada|Un zapato de oro|Una manzana de plata|Un anillo|La rosa marca el tiempo del hechizo.
¿Qué mascota acompaña a Rapunzel en Enredados?|Camaleón Pascal|Perro Bolt|Gato Fígaro|Caballo Felipe|Pascal es pequeño, verde y muy expresivo.
¿Qué personaje protagoniza una aventura con el semidiós Maui?|Moana|Elsa|Ariel|Mulán|Moana atraviesa el océano para salvar a su pueblo.
¿Qué animal aparece como protagonista de Dumbo?|Elefante|Hipopótamo|Tigre|Mono|Dumbo tiene orejas muy grandes.
¿Qué personaje es un grillo que aconseja a Pinocho?|Pepe Grillo|Timón|Jaq|Iago|Es la conciencia de Pinocho.
¿Qué personaje es un cangrejo amigo de Ariel?|Sebastián|Flounder|Max|Eric|Sebastián es músico y consejero del rey Tritón.
¿Qué nombre tiene la hermana de Lilo?|Nani|Mulan|Sally|Anna|Nani cuida a Lilo en Hawái.
¿Qué objeto pierde Cenicienta al salir del baile?|Zapatilla de cristal|Collar|Guante|Corona|La zapatilla permite reconocerla.
¿Qué personaje se distingue por una mancha negra alrededor de un ojo y una correa con placa de rayo?|Bolt|Pluto|Goofy|Pongo|Bolt es el perro protagonista de la película de 2008.
¿Qué personaje se convierte en llama en Las locuras del emperador?|Kuzco|Pacha|Kronk|Yzma|El emperador Kuzco sufre una transformación.
`);
add('cine', `
¿Qué película clásica de Charlie Chaplin muestra una fábrica y máquinas enormes?|Tiempos modernos|Luces de la ciudad|El chico|El circo|Tiempos modernos satiriza el trabajo industrial.
¿Qué actor protagoniza la trilogía Regreso al futuro como Marty McFly?|Michael J. Fox|Tom Cruise|Harrison Ford|Keanu Reeves|Fox interpretó a Marty en las tres películas.
¿Qué película animada tiene un robot llamado WALL•E?|WALL•E|Robots|Bolt|Rango|WALL•E es un robot recolector de residuos.
¿Qué instrumento acompaña tradicionalmente la banda sonora de un cine mudo en vivo?|Piano|Walkie-talkie|Brújula|Proyector de diapositivas|El piano podía acompañar las escenas en directo.
¿Qué nombre se da al breve adelanto de una película?|Tráiler|Créditos|Storyboard|Doblaje|El tráiler anuncia la película mediante un montaje.
¿Qué película de Steven Spielberg transcurre en un parque de dinosaurios?|Jurassic Park|E.T.|Tiburón|Encuentros cercanos del tercer tipo|El parque es una creación ficticia llena de especies prehistóricas.
¿Qué personaje cinematográfico atraviesa una pared en la estación King’s Cross para llegar a un tren mágico?|Harry Potter|Peter Parker|Luke Skywalker|Marty McFly|El andén 9¾ conecta con Hogwarts.
¿Qué profesión desempeña el protagonista de Indiana Jones?|Arqueólogo|Médico|Astronauta|Pianista|Indiana Jones investiga y recupera artefactos históricos.
¿Qué término describe la voz añadida en otro idioma sobre un diálogo cinematográfico?|Doblaje|Montaje|Contraluz|Travelling|El doblaje adapta el diálogo hablado.
¿Qué director creó la trilogía cinematográfica original de El señor de los anillos?|Peter Jackson|James Cameron|Christopher Nolan|Guillermo del Toro|Peter Jackson dirigió las tres entregas.
`);
add('deportes', `
¿Qué deporte usa un volante con plumas?|Bádminton|Squash|Tenis de mesa|Pádel|El volante es golpeado con una raqueta.
¿Cuántos hoyos componen una vuelta reglamentaria típica de golf?|18|12|20|10|Una ronda completa suele tener 18 hoyos.
¿Qué implemento identifica al deporte de esgrima?|Espada|Pelota ovalada|Arco de hockey|Raqueta de madera|Florete, espada y sable son sus tres modalidades.
¿Cómo se llama la prueba combinada de diez disciplinas de atletismo?|Decatlón|Triatlón|Maratón|Pentatlón|El decatlón reúne diez pruebas de pista y campo.
¿Qué pieza cubre la cabeza de un ciclista para protegerlo?|Casco|Rodillera|Muñequera|Coderas|El casco protege la cabeza frente a impactos.
¿Qué deporte cuenta con saltos como el triple y el de longitud?|Atletismo|Curling|Béisbol|Voleibol|Ambos son pruebas de campo del atletismo.
¿Qué objeto se sostiene en curling para limpiar el hielo?|Escoba|Raqueta|Bate|Pala de arena|El barrido modifica el deslizamiento de la piedra.
¿Cuántos puntos vale un tiro libre acertado en baloncesto?|1|2|3|4|El tiro libre concede un punto si entra.
¿Qué deporte utiliza aparatos como barras asimétricas y suelo?|Gimnasia artística|Natación sincronizada|Rugby|Esquí alpino|El suelo y las barras son aparatos gimnásticos.
¿En qué deporte se llama «ace» a un saque que el rival no toca?|Tenis|Boxeo|Remo|Ciclismo|Un ace gana directamente el punto en tenis.
`);
add('tecnologia', `
¿Qué componente guarda temporalmente los datos de los programas en ejecución?|RAM|Pantalla|Micrófono|Router|La memoria RAM contiene datos de acceso rápido.
¿Qué formato de archivo suele usarse para fotografías comprimidas?|JPEG|WAV|TXT|EXE|JPEG está diseñado para imágenes fotográficas.
¿Qué medio permite conectar dispositivos cercanos sin cable para audio?|Bluetooth|HDMI|VGA|Ethernet por cable|Bluetooth emplea ondas de radio de corto alcance.
¿Qué dispositivo convierte la luz en señales para crear una imagen digital?|Sensor de cámara|Altavoz|Batería|Ventilador|El sensor detecta niveles de luz.
¿Qué tecnología facilita localizar un teléfono mediante satélites?|GPS|NFC|USB|PDF|El GPS recibe señales de varios satélites.
¿Qué pieza de hardware permite dibujar gráficos complejos con gran paralelismo?|GPU|Micrófono|Teclado|Tarjeta SIM|La GPU procesa muchos cálculos gráficos a la vez.
¿Qué significa HTTPS al comienzo de una dirección web frente a HTTP?|Comunicación cifrada|Sin conexión a internet|Contenido descargado|Velocidad garantizada|HTTPS utiliza TLS para proteger el tráfico.
¿Qué conector reversible se usa en muchos teléfonos y computadores modernos?|USB-C|VGA|PS/2|RCA|USB-C tiene un diseño reversible.
¿Qué tecnología crea piezas añadiendo material capa por capa?|Impresión 3D|Escaneo plano|Radio AM|Fotocopia|La fabricación aditiva deposita material sucesivamente.
¿Qué componente de una pantalla muestra pequeños puntos de color?|Píxeles|Engranajes|Teclas|Antenas|Los píxeles componen la imagen visible.
`);
add('banderas', `
¿Qué bandera tiene un sol rojo en un fondo blanco?|Japón|México|Suecia|Argentina|El círculo rojo representa el sol.
¿Qué bandera europea presenta tres franjas verticales de colores verde, blanco y naranja?|Irlanda|Francia|Italia|Bélgica|Irlanda utiliza una bandera tricolor verde, blanca y naranja.
¿Qué capital se encuentra junto al río Sena?|París|Roma|Dublín|Oslo|El Sena atraviesa París.
¿Qué país tiene una bandera con un círculo azul sobre un rombo amarillo y fondo verde?|Brasil|Australia|Uruguay|Bolivia|La bandera brasileña combina estos elementos.
¿Qué capital está repartida en las orillas del río Danubio, en Hungría?|Budapest|Viena|Bucarest|Praga|Budapest reúne Buda y Pest junto al Danubio.
¿Qué país tiene una bandera nacional formada por dos triángulos superpuestos?|Nepal|Chile|Suiza|Grecia|La bandera de Nepal no tiene forma rectangular.
¿De qué país es capital Reikiavik?|Islandia|Finlandia|Noruega|Dinamarca|Reikiavik se encuentra en Islandia.
¿Qué bandera incorpora una cruz nórdica amarilla sobre fondo azul?|Suecia|Finlandia|Dinamarca|Islandia|La bandera sueca es azul con una cruz amarilla.
¿De qué país es capital Rabat?|Marruecos|Túnez|Argelia|Egipto|Rabat está en la costa atlántica marroquí.
¿Qué capital sudamericana se encuentra a gran altitud y es sede del Gobierno de Bolivia?|La Paz|Santa Cruz|Lima|Quito|La Paz es sede del gobierno; Sucre es la capital constitucional.
`);
add('pixar', `
¿Qué desperfecto sufre Woody al principio de Toy Story 2?|Se rompe una costura de su brazo|Pierde una bota|Pierde un ojo|Se le rompe el sombrero|La lesión del brazo de tela desencadena parte de la historia.
¿Qué película de Pixar sigue a un joven músico llamado Miguel?|Coco|Soul|Intensamente|Luca|Miguel explora el mundo de los muertos.
¿Qué nombres tienen el monstruo verde de un ojo y su amigo azul peludo en Monsters, Inc.?|Mike y Sulley|Remy y Linguini|Woody y Buzz|Wall•E y Eve|Son los protagonistas de Monsters, Inc.
¿Qué automóvil rojo con número 95 protagoniza Cars?|Rayo McQueen|Mate|Doc Hudson|Chick Hicks|McQueen es un coche de carreras rojo.
¿Qué juguete elástico tiene cuerpo de resorte y forma de perro en Toy Story?|Slinky|Rex|Hamm|Bullseye|Slinky Dog se estira mediante su resorte.
¿Qué personajes se transforman al mojarse en Luca?|Luca y Alberto|Miguel y Héctor|Remy y Émile|Buzz y Woody|Luca y Alberto son monstruos marinos.
¿Qué objeto reúne Carl para elevar la casa en Up?|Globos|Helicópteros|Cohetes|Paracaídas|Carl ata miles de globos a su vivienda.
¿Qué habilidad deportiva tiene la joven Mérida?|Tiro con arco|Ballet|Natación|Hockey|Mérida destaca como arquera.
¿Qué personaje es una rata que sabe cocinar?|Remy|Dug|Hopper|Flik|Remy tiene un agudo sentido del gusto y el olfato.
¿Qué emoción de Intensamente se representa con el color azul?|Tristeza|Alegría|Furia|Desagrado|Tristeza es el personaje azul.
`);
add('anime', `
¿Qué anime gira en torno a ninjas del pueblo de Konoha?|Naruto|Sailor Moon|Haikyuu!!|Detective Conan|Konoha es la Aldea Oculta de la Hoja.
¿Qué anime tiene un protagonista con orejas de perro llamado Inuyasha?|Inuyasha|Bleach|Death Note|Cowboy Bebop|Inuyasha viaja por un Japón feudal fantástico.
¿Qué personaje es un estudiante llamado Tanjiro Kamado?|Cazador de demonios|Jugador de vóleibol|Detective escolar|Piloto espacial|Tanjiro protagoniza Demon Slayer.
¿Qué deporte protagoniza el anime Haikyuu!!?|Vóleibol|Baloncesto|Fútbol|Béisbol|El equipo lucha por mejorar en la cancha.
¿Qué objeto mágico permite a Light Yagami escribir nombres?|Un cuaderno|Un reloj|Un espejo|Una baraja|Death Note gira en torno a su cuaderno sobrenatural.
¿Qué personaje tiene un brazo automail y practica alquimia?|Edward Elric|Gon Freecss|Ichigo Kurosaki|Monkey D. Luffy|Edward protagoniza Fullmetal Alchemist junto a Alphonse.
¿Qué anime sigue a un detective adolescente que se transforma en niño?|Detective Conan|Dragon Ball|Slam Dunk|Yu-Gi-Oh!|Shinichi Kudo adopta el nombre Conan Edogawa.
¿Qué anime narra las aventuras de un joven llamado Ash con criaturas que puede entrenar?|Pokémon|Digimon Adventure|One Punch Man|Trigun|Ash viaja con su compañero Pikachu.
¿Qué protagonista calvo vence a enemigos con un golpe en su serie de superhéroes?|Saitama|Goku|Naruto|Lelouch|Saitama protagoniza One Punch Man.
¿Qué anime sigue la vida de la estudiante llamada Usagi Tsukino?|Sailor Moon|Nana|Ranma ½|Cardcaptor Sakura|Usagi se transforma en Sailor Moon.
`);
add('futbol', `
¿Qué parte del cuerpo puede utilizar el arquero dentro de su propia área, salvo restricciones específicas?|Manos|Solo los pies|Solo la cabeza|Solo las rodillas|El arquero tiene permisos especiales con las manos en su área.
¿Qué selección ganó el Mundial de fútbol masculino de 2010?|España|Alemania|Italia|Países Bajos|España venció a los Países Bajos en la final.
¿Qué selección ganó el Mundial de 2014?|Alemania|Argentina|Brasil|Francia|Alemania venció a Argentina en la final.
¿Qué sucede si un jugador recibe dos tarjetas amarillas en el mismo partido?|Es expulsado|Suma dos puntos|Cambia de equipo|Repite un tiro|Dos amarillas conllevan una tarjeta roja.
¿Qué distancia reglamentaria hay del punto penal a la línea de meta?|11 metros|5 metros|20 metros|25 metros|El punto penal se encuentra a 11 metros.
¿En qué país se encuentra el estadio Maracaná?|Brasil|Chile|Perú|Colombia|Maracaná está en Río de Janeiro.
¿Qué torneo continental de selecciones ganó Chile en 2015?|Copa América|Copa Africana|Eurocopa|Copa Asiática|Chile conquistó su primera Copa América en 2015.
¿Qué elemento identifica al capitán de un equipo?|Brazalete|Calcetines distintos|Guantes amarillos obligatorios|Chaleco reflectante|El capitán lleva habitualmente un brazalete.
¿Qué club tiene su histórico estadio Camp Nou en Barcelona?|FC Barcelona|Real Madrid|Atlético de Madrid|Valencia CF|El recinto pertenece al FC Barcelona.
¿Qué nombre recibe normalmente anotar tres goles en un mismo partido?|Hat-trick|Ace|Strike|Bogie|Hat-trick expresa el logro de tres goles de un jugador.
`);
add('historia', `
¿Qué civilización construyó Machu Picchu?|Inca|Romana|Vikinga|Azteca|Machu Picchu fue construido en el Imperio inca.
¿Qué antiguo pueblo desarrolló una escritura llamada cuneiforme?|Sumerios|Vikingos|Incas|Polinesios|La escritura cuneiforme nació en Mesopotamia.
¿Cómo se llamaba el primer ser humano en caminar en la Luna?|Neil Armstrong|Yuri Gagarin|Buzz Aldrin|John Glenn|Armstrong descendió primero del módulo lunar en 1969.
¿Qué ciudad antigua quedó sepultada por la erupción del Vesubio en el año 79?|Pompeya|Atenas|Alejandría|Esparta|La ceniza conservó numerosos edificios de Pompeya.
¿Qué invento europeo se asocia a Johannes Gutenberg?|Imprenta de tipos móviles|Teléfono|Radio|Motor eléctrico|Gutenberg desarrolló el sistema europeo de impresión con tipos metálicos móviles.
¿Qué pueblo navegante del norte de Europa llegó a Terranova hacia el año 1000?|Nórdicos|Cartagineses|Egipcios|Incas|El asentamiento de L’Anse aux Meadows aporta evidencia arqueológica.
¿Qué ciudad de Italia contiene el Coliseo?|Roma|Venecia|Florencia|Milán|El anfiteatro fue construido en la antigua Roma.
¿Qué edificio francés fue asaltado el 14 de julio de 1789?|Bastilla|Palacio de Versalles|Catedral de Notre Dame|Torre Eiffel|La toma de la Bastilla simboliza la Revolución francesa.
¿Qué civilización construyó la gran pirámide de Guiza?|Egipcia|Maya|Persa|Fenicia|La gran pirámide fue construida en el antiguo Egipto.
¿Qué ruta histórica conectaba regiones de Asia con Europa para comerciar, entre otros bienes, tejidos?|Ruta de la Seda|Ruta 66|Camino de Santiago|Vía Apia|La Ruta de la Seda fue una red de itinerarios comerciales.
`);
add('geek', `
¿Qué herramienta usa el protagonista de The Legend of Zelda para defenderse junto a su espada?|Escudo|Casco de realidad virtual|Micrófono|Flauta metálica obligatoria|Link suele portar espada y escudo.
¿Qué bloque del juego Minecraft permite crear una nueva herramienta combinando materiales?|Mesa de trabajo|Bloque de hielo|Arena|Ladrillo de piedra|La mesa amplía la cuadrícula de fabricación.
¿Qué símbolo representa un guardado clásico en muchos programas?|Disquete|Candado|Avión de papel|Reloj de arena|El disquete se convirtió en icono del guardado.
¿Qué videojugador amarillo recorre laberintos comiendo puntos?|Pac-Man|Sonic|Kirby|Donkey Kong|Pac-Man evita fantasmas mientras recoge puntos.
¿Qué franquicia tiene cartas coleccionables con personajes como Pikachu y Charizard?|Pokémon|Tetris|Portal|Pong|Pokémon tiene un conocido juego de cartas coleccionables.
¿Qué criatura azul de videojuegos corre a enorme velocidad y colecciona anillos?|Sonic|Yoshi|Crash|Rayman|Sonic es el erizo azul.
¿Qué accesorio de videojuegos tiene botones A y B y una cruceta habitualmente?|Mando|Monitor|Mousepad|Micrófono|El mando permite dirigir y activar acciones.
¿Qué videojuego clásico gira en torno a piezas que caen y se encajan?|Tetris|Metroid|Street Fighter|Doom|El jugador organiza tetrominós para completar líneas.
¿Qué término describe el diseño de un personaje ficticio para vestirlo en una convención?|Cosplay|Speedrun|Streaming|Doblaje|Cosplay combina interpretación y vestuario.
¿Qué empresa lanzó la consola Wii?|Nintendo|Sega|Atari|Commodore|La Wii se popularizó por sus mandos con detección de movimiento.
`);
add('curiosos', `
¿Qué material natural puede conducir electricidad aunque también se usa en lápices?|Grafito|Algodón|Papel|Vidrio|El grafito es una forma conductora del carbono.
¿Qué líquido se expande al congelarse, lo que permite que su hielo flote?|Agua|Mercurio|Etanol|Gasolina|El hielo es menos denso que el agua líquida.
¿Qué animal tiene tres corazones y ocho brazos?|Pulpo|Delfín|Caimán|Morsa|Dos corazones mueven sangre hacia las branquias del pulpo.
¿Qué longitudes de onda de luz visible refleja una superficie blanca ideal?|Muchas de distintas zonas del espectro|Solo las rojas|Solo las azules|Ninguna|Una superficie blanca refleja longitudes de onda de distintas zonas del espectro visible.
¿Qué compuesto de la atmósfera protege al planeta de parte de la radiación ultravioleta?|Ozono|Helio|Argón|Hidrógeno|El ozono estratosférico absorbe radiación UV.
¿Qué elemento del sonido medimos en decibelios?|Nivel sonoro|Longitud de onda|Distancia recorrida|Temperatura|Los decibelios expresan un nivel logarítmico.
¿Qué parte de una cebolla hace que se suelten sustancias irritantes al cortarla?|Sus células dañadas|Su piel intacta solamente|Sus raíces secas|Su color|Las células liberan compuestos que pueden irritar los ojos.
¿Qué fuerza mantiene a los planetas en órbita alrededor del Sol?|Gravedad|Magnetismo exclusivamente|Rozamiento|Viento|La gravitación atrae las masas.
¿Qué objeto cotidiano utiliza una sustancia gelatinosa que absorbe agua y aumenta de tamaño?|Pañal desechable|Cuchara|Vaso de metal|Brújula|Los polímeros superabsorbentes almacenan líquido.
¿Qué sentido permite a los murciélagos que ecolocalizan detectar obstáculos mediante ecos?|Oído|Gusto|Olfato|Tacto únicamente|Detectan los sonidos que regresan desde los objetos.
`);
add('pop', `
¿Qué cantante publicó el álbum 1989?|Taylor Swift|Adele|Rihanna|Dua Lipa|El álbum lleva por título su año de nacimiento.
¿Qué artista publicó Future Nostalgia?|Dua Lipa|Sia|Billie Eilish|Lady Gaga|Future Nostalgia fue lanzado en 2020.
¿Qué grupo británico grabó Yellow y Clocks?|Coldplay|Oasis|Blur|Muse|Ambas canciones pertenecen al repertorio de Coldplay.
¿Qué banda de pop femenino publicó Wannabe?|Spice Girls|Destiny’s Child|TLC|Little Mix|Wannabe fue el primer sencillo de Spice Girls.
¿Qué artista lanzó el álbum 25?|Adele|Beyoncé|Madonna|Shakira|25 es un álbum de Adele publicado en 2015.
¿Qué grupo de K-pop publicó la canción Dynamite?|BTS|Blackpink|EXO|Twice|Dynamite fue un sencillo en inglés de BTS.
¿Qué cantante interpretó a Hannah Montana en una serie televisiva?|Miley Cyrus|Selena Gomez|Ariana Grande|Demi Lovato|Miley Cyrus dio vida a la protagonista.
¿Qué cantante publicó el álbum Motomami?|Rosalía|Karol G|Mon Laferte|Anitta|Motomami salió en 2022.
¿Qué artista grabó Uptown Funk con Mark Ronson?|Bruno Mars|Justin Timberlake|Ed Sheeran|The Weeknd|Bruno Mars canta en este sencillo.
¿Qué grupo grabó Viva la Vida?|Coldplay|Maroon 5|Imagine Dragons|OneRepublic|La canción integra el álbum homónimo.
`);
add('marvel', `
¿Qué personaje acompaña a Rocket y parece un árbol?|Groot|Drax|Falcon|Vision|Groot es un ser vegetal de los Guardianes.
¿Qué gema custodia Doctor Strange al inicio de las películas de Avengers?|Gema del Tiempo|Gema del Poder|Gema de la Mente|Gema del Alma|La gema verde se guarda en el Ojo de Agamotto.
¿Qué hermano adoptivo de Thor es famoso por sus engaños?|Loki|Heimdall|Odin|Hogun|Loki suele ser llamado dios de las travesuras.
¿Qué personaje se convierte en Capitán América tras Steve Rogers en la historia del MCU?|Sam Wilson|Clint Barton|Bruce Banner|Stephen Strange|Sam asume el escudo de Capitán América.
¿Cómo se llama la hermana menor de T’Challa?|Shuri|Nakia|Okoye|Ramonda|Shuri es una científica e inventora de Wakanda.
¿Qué nombre tiene el androide de los Avengers cuya frente lleva la Gema de la Mente en el MCU?|Vision|Ultron|JARVIS como programa|Drax|Vision obtiene vida mediante varios elementos, incluida la gema.
¿Qué héroe posee un factor de curación y garras retráctiles de metal?|Wolverine|Cyclops|Falcon|Gambit|Las garras de Wolverine están recubiertas de adamantium.
¿Qué mutante de X-Men controla el magnetismo?|Magneto|Storm|Beast|Rogue|Magneto manipula campos magnéticos.
¿Qué héroe de Marvel recorre las calles de Nueva York con sentidos aumentados y sin visión?|Daredevil|Hawkeye|Star-Lord|Nick Fury|Matt Murdock emplea sentidos extraordinarios.
¿Qué nombre adopta Carol Danvers?|Captain Marvel|Black Widow|Scarlet Witch|She-Hulk|Carol Danvers se transforma en una poderosa heroína.
¿Qué personaje suele dirigir una agencia llamada S.H.I.E.L.D.?|Nick Fury|Groot|Peter Quill|Ned Leeds|Nick Fury organiza varios equipos y operaciones del MCU.
¿Qué personaje de los Guardianes de la Galaxia ha vivido gran parte de su vida entre los Saqueadores?|Peter Quill|Stephen Strange|Steve Rogers|Scott Lang|Peter Quill es conocido como Star-Lord.
¿Qué aparato convierte a Scott Lang en héroe capaz de variar su tamaño?|Traje con tecnología de partículas Pym|Varita mágica|Anillo de energía|Armadura de vibranium|El traje utiliza partículas Pym.
¿Qué personaje recibe la identidad de Scarlet Witch?|Wanda Maximoff|Hope van Dyne|Gamora|Pepper Potts|Wanda es conocida como Bruja Escarlata.
¿Qué personaje ayuda a Tony Stark y después usa la armadura Rescue?|Pepper Potts|May Parker|Jane Foster|Maria Hill|Pepper es capaz de pilotar su propia armadura.
¿Qué personaje de Marvel es abogado durante el día y primo de Bruce Banner?|Jennifer Walters|Carol Danvers|Natasha Romanoff|Shuri|Jennifer Walters se convierte en She-Hulk.
`);
add('dc', `
¿Qué poder caracteriza a la heroína Black Canary?|Grito sónico|Control de arena|Visión infrarroja|Teletransporte|Black Canary puede emitir un potente grito sónico.
¿Qué personaje de Gotham usa acertijos y enigmas?|Riddler|Penguin|Bane|Catwoman|El Acertijo desafía a Batman mediante enigmas.
¿Qué nombre toma Dick Grayson tras dejar el papel de Robin?|Nightwing|Green Arrow|Blue Beetle|Red Hood|Dick adopta una identidad heroica independiente.
¿Qué personaje de DC usa arco y flechas y se llama Oliver Queen?|Green Arrow|Aquaman|Superman|Flash|Oliver es conocido como Flecha Verde.
¿Qué personaje de DC se distingue por lanzar magia diciendo palabras al revés?|Zatanna|Lois Lane|Vixen|Catwoman|Zatanna suele pronunciar sus conjuros hacia atrás.
¿Qué magnate científico es rival habitual de Superman?|Lex Luthor|Bruce Wayne|Barry Allen|Arthur Curry|Lex Luthor es un antagonista de Superman.
¿Qué animal da nombre al vigilante de Gotham apodado Pingüino?|Pingüino|Murciélago|Halcón|Cocodrilo|Oswald Cobblepot es el Pingüino.
¿Qué héroe de DC recibe poderes al pronunciar una palabra mágica y transformarse?|Shazam|Cyborg|Nightwing|Plastic Man|Billy Batson se transforma al pronunciar Shazam.
¿Qué personaje es una periodista asociada al Daily Planet?|Lois Lane|Harley Quinn|Iris West|Selina Kyle|Lois Lane investiga junto a Clark Kent.
¿Qué héroe tiene un cuerpo integrado con tecnología y se llama Victor Stone?|Cyborg|Atom|Hawkman|Constantine|Victor se convierte en Cyborg tras recibir implantes.
¿Qué objeto característico utiliza Wonder Woman para obtener la verdad?|Lazo de la Verdad|Martillo de hielo|Varita de sombras|Espada de fuego|El lazo es uno de sus artefactos míticos.
¿Qué país ficticio es hogar de Black Adam?|Kahndaq|Wakanda|Latveria|Genovia|Kahndaq está ligado al origen de Teth-Adam.
¿Qué villano posee poderes de hielo y se llama Victor Fries?|Mr. Freeze|Firefly|Two-Face|Hush|Victor Fries busca curar a su esposa Nora.
¿Qué héroe se encoge usando tecnología y tiene alter ego Ray Palmer?|The Atom|Green Lantern|Blue Beetle|Booster Gold|Ray Palmer puede reducir su tamaño.
¿Qué personaje de DC controla plantas y se llama Pamela Isley?|Poison Ivy|Black Canary|Supergirl|Vixen|Poison Ivy está ligada a la botánica.
¿Qué villano es conocido por su máscara con forma de calavera y su nombre Roman Sionis?|Black Mask|Brainiac|Bizarro|Sinestro|Roman Sionis es un criminal de Gotham.
`);
add('dragonball', `
¿Qué transformación aumenta el poder de Goku y Vegeta mediante cabello azul en Dragon Ball Super?|Super Saiyan Blue|Kaioken|Oozaru|Ultra Instinto básico|La forma Blue combina poder divino y transformación Super Saiyan.
¿Qué personaje tiene tres ojos y usa técnicas de artes marciales?|Tenshinhan|Yamcha|Krilin|Goten|Tenshinhan lleva un tercer ojo en la frente.
¿Qué criatura acompaña habitualmente a Yamcha?|Puar|Oolong|Dende|Popo|Puar es capaz de transformarse.
¿Qué personaje vive en una torre y entrena a Goku desde las alturas?|Karin|Babidi|Pilaf|Nappa|Karin es el gato sabio de la Torre Karin.
¿Qué personaje es capaz de intercambiar cuerpos con otro mediante una técnica especial?|Capitán Ginyu|Recoome|Guldo|Jeice|Ginyu utiliza la técnica de cambio de cuerpo.
¿Qué nombre tiene la técnica con la que dos personajes pueden convertirse en uno mediante una danza?|Fusión|Kamehameha|Taiyoken|Mafuba|La danza de la fusión debe ejecutarse de manera sincronizada.
¿Qué objeto usan los luchadores para medir el poder de combate al comienzo de Dragon Ball Z?|Rastreador o scouter|Brújula|Semilla del ermitaño|Dragón radar|Los rastreadores miden lecturas energéticas.
¿Qué alimento recupera rápidamente la energía de los combatientes?|Semilla del ermitaño|Esfera del dragón|Arroz|Pez de Namek|Las semillas senzu recuperan fuerzas.
¿Quién es la hermana gemela del Androide 17?|Androide 18|Androide 16|Videl|Bulma|Ambos fueron modificados por el Dr. Gero.
¿Qué personaje es la hija de Mr. Satán y acaba formando una familia con Gohan?|Videl|Chichi|Pan|Bra|Videl también practica artes marciales.
¿Qué villano combina datos de varios guerreros y adopta distintas formas?|Cell|Raditz|Nappa|Tao Pai Pai|Cell fue creado a partir de células de luchadores.
¿Qué ser divino de Dragon Ball Super tiene aspecto de gato y es Dios de la Destrucción?|Beerus|Whis|Kaio Shin|Zeno|Beerus es el destructor del Universo 7.
¿Qué ángel acompaña y entrena a Beerus?|Whis|Hit|Jiren|Champa|Whis es su asistente y maestro.
¿Qué técnica reúne energía de otros seres para lanzar una esfera?|Genkidama|Kienzan|Kamehameha|Masenko|Goku puede reunir energía vital de diferentes seres.
¿Qué nombre tiene la forma gigante de mono de ciertos saiyajin?|Oozaru|Majin|Super Saiyan Dios|Kaioken|La cola y la luz lunar pueden desencadenar la transformación.
¿Qué relación tiene con Bulma y Vegeta el Trunks que viaja desde el futuro?|El hijo de Bulma y Vegeta|El hermano de Goku|El hijo de Piccolo|El padre de Krilin|Trunks aparece para advertir acerca de futuras amenazas.
`);
add('starwars', `
¿Qué colores tiene el cuerpo de C-3PO en su apariencia clásica?|Dorado principalmente|Verde|Azul|Negro|C-3PO es un droide de protocolo mayoritariamente dorado.
¿Qué criatura se refugia en Dagobah y entrena a Luke Skywalker?|Yoda|Chewbacca|Jabba|Wicket|Yoda se refugió en Dagobah.
¿Qué criatura de orejas largas vive en Naboo y acompaña a Qui-Gon?|Jar Jar Binks|Admiral Ackbar|Greedo|Watto|Jar Jar es un gungan.
¿Qué personaje vive en una ciudad flotante llamada Ciudad Nube?|Lando Calrissian|Darth Maul|Wedge Antilles|Jabba|Lando dirige Ciudad Nube en El Imperio contraataca.
¿Qué aspecto tiene la espada láser de Darth Maul en La amenaza fantasma?|Doble hoja roja|Hoja azul única|Hoja verde y escudo|Hoja amarilla plegable|El sable de Maul tiene dos hojas rojas opuestas.
¿Qué droide pequeño rueda sobre una esfera y acompaña a Rey?|BB-8|C-3PO|R5-D4|K-2SO|BB-8 es un droide astromecánico esférico.
¿Qué planeta helado sirve de escenario a una base rebelde en El Imperio contraataca?|Hoth|Naboo|Endor|Coruscant|La base Eco se encuentra en Hoth.
¿Qué criatura es conocida por vivir en el bosque de la luna de Endor?|Ewok|Tusken|Bantha|Wookiee|Los ewoks ayudan a la Alianza Rebelde.
¿Qué personaje aparece como cazarrecompensas con armadura mandaloriana y es conocido por su casco?|Din Djarin|Bail Organa|Mon Mothma|Poe Dameron|Din Djarin protagoniza The Mandalorian.
¿Qué planeta fue la sede política de la República?|Coruscant|Tatooine|Hoth|Mustafar|Coruscant es una gran ciudad planetaria.
¿Qué nombre trae Darth Vader antes de convertirse al lado oscuro?|Anakin Skywalker|Ben Solo|Qui-Gon Jinn|Mace Windu|Anakin fue un Jedi.
¿Qué personaje comanda la Resistencia y pilota un X-wing en la trilogía secuela?|Poe Dameron|Hondo Ohnaka|Jabba|Watto|Poe es un hábil piloto.
¿Qué especie es Jabba?|Hutt|Wookiee|Ewok|Gungan|Jabba es un Hutt, una especie de gran tamaño.
¿Qué nombre tiene la joven protagonista que encuentra a BB-8 en Jakku?|Rey|Leia|Padmé|Ahsoka|Rey encuentra al droide en el desierto.
¿Qué Jedi usa dos sables habitualmente y fue aprendiz de Anakin?|Ahsoka Tano|Dooku|Qui-Gon Jinn|Yaddle|Ahsoka fue padawan de Anakin.
¿Qué nombre toma el planeta del enfrentamiento final de Anakin y Obi-Wan en Episodio III?|Mustafar|Kashyyyk|Bespin|Kamino|Mustafar es un mundo volcánico.
`);
add('lotr', `
¿Qué personaje ayuda a Frodo a partir de la Comarca y es su tío adoptivo?|Bilbo Bolsón|Thorin|Boromir|Elrond|Bilbo deja el Anillo a Frodo.
¿Qué objeto recibe Frodo de Galadriel para iluminar lugares oscuros?|Frasco de luz|Corona de piedra|Martillo|Capa roja|El frasco contiene luz asociada a la estrella de Eärendil.
¿Qué personaje es hermano de Boromir?|Faramir|Éomer|Théoden|Haldir|Ambos son hijos de Denethor.
¿Qué reino de jinetes se asocia con el rey Théoden?|Rohan|Mordor|Lothlórien|Bree|Rohan es la tierra de los Rohirrim.
¿Qué árbol parlante ayuda a Merry y Pippin?|Bárbol|Smaug|Beorn|Azog|Bárbol es un ent del bosque de Fangorn.
¿Qué animal representa habitualmente la montura de los Nazgûl en las primeras etapas de la historia?|Caballo negro|Oso blanco|Águila dorada|León alado|Los Jinetes Negros cabalgan en caballos.
¿Qué criatura gigantesca se encuentra con Frodo y Sam cerca de Mordor?|Ella-Laraña|Smaug|Bárbol|Beorn|Ella-Laraña es una araña colosal.
¿Qué personaje es la dama élfica de Lothlórien?|Galadriel|Éowyn|Arwen|Rosie|Galadriel acoge a la Comunidad.
¿Qué personaje busca ayudar a Frodo y es hijo del Senescal de Gondor?|Faramir|Gríma|Thorin|Bard|Faramir es hermano de Boromir.
¿Cómo se llama la posada de Bree donde los hobbits conocen a Aragorn?|El Póney Pisador|El Dragón Verde|El Ciervo Blanco|La Corona Dorada|Allí conocen al montaraz Trancos.
¿Qué nombre tiene la espada de Aragorn forjada a partir de los fragmentos de Narsil?|Andúril|Orcrist|Glamdring|Dardo|La espada simboliza su linaje.
¿Qué nombre recibe el valle élfico gobernado por Elrond?|Rivendel|Mordor|Isengard|Gondor|Rivendel es un refugio de sabiduría.
¿Qué personaje de Rohan lucha disfrazado en los campos del Pelennor?|Éowyn|Arwen|Galadriel|Rosie Cotton|Éowyn interviene en la batalla.
¿Qué hobbit se hace amigo especialmente de Bárbol junto con Merry?|Pippin|Bilbo|Frodo|Sam|Merry y Pippin escapan al bosque de Fangorn.
¿Qué objeto permite comunicarse a distancia y es una esfera de visión?|Palantír|Anillo de Barahir|Cuerno de Gondor|Piedra del Arca|Los palantíri son piedras videntes.
¿Qué raza de seres antiguos está vinculada al cuidado de los bosques?|Ents|Orcos|Trolls|Espectros|Los ents se caracterizan por su forma arbórea.
`);
add('batman', `
¿Qué objeto utiliza Batman para iluminar el cielo cuando lo convocan?|Batseñal|Batmóvil|Baticueva|Batarang|La señal proyecta su símbolo sobre las nubes.
¿Qué lugar subterráneo sirve como base de operaciones de Batman?|Baticueva|Torre Titán|Fortaleza de la Soledad|Daily Planet|La Baticueva guarda tecnología y vehículos.
¿Qué accesorio permite a Batman lanzar proyectiles con su símbolo?|Batarang|Sable láser|Lazo|Anillo|El batarang recuerda la silueta de un murciélago.
¿Qué aliado policial suele activar la Batseñal?|James Gordon|Harvey Dent como Dos Caras|Oswald Cobblepot|Jonathan Crane|Gordon colabora con Batman en Gotham.
¿Qué personaje suele llevar dos caras, una de ellas desfigurada?|Two-Face|Firefly|Penguin|Hush|Harvey Dent se convirtió en Dos Caras.
¿Qué villano viste de manera asociada a los espantapájaros y genera miedo?|Scarecrow|Riddler|Clayface|Black Mask|Jonathan Crane emplea toxinas ficticias del miedo.
¿Qué joven heroína utiliza la identidad de Barbara Gordon?|Batgirl|Supergirl|Raven|Starfire|Barbara Gordon usa la identidad Batgirl.
¿Qué personaje suele tener un traje inspirado en gatos?|Catwoman|Poison Ivy|Wonder Woman|Zatanna|Selina Kyle es una ladrona y aliada ocasional.
¿Qué adversario de Batman usa fuerza aumentada y suele llevar máscara?|Bane|Penguin|Mad Hatter|Hugo Strange|Bane se caracteriza por su fuerza y capacidad estratégica.
¿Qué nombre suele recibir el vehículo terrestre de Batman?|Batmóvil|Quinjet|Blackbird|Milano|El Batmóvil es uno de sus vehículos emblemáticos.
`);
add('spiderman', `
¿Qué familiar inspira buena parte de la responsabilidad de Peter Parker?|Tío Ben|Tío Tony|Primo Scott|Abuelo Bruce|Ben Parker fue una influencia en su vida.
¿Qué habilidad alerta a Spider-Man del peligro cercano?|Sentido arácnido|Visión de calor|Telepatía|Supervelocidad|Su sentido arácnido le advierte de amenazas.
¿Qué villano usa cuatro brazos mecánicos añadidos al cuerpo?|Doctor Octopus|Rhino|Electro|Sandman|Otto Octavius controla cuatro brazos mecánicos.
¿Qué villano tiene un nombre asociado a la electricidad?|Electro|Vulture|Mysterio|Scorpion|Max Dillon desarrolla poderes eléctricos.
¿Qué personaje del universo arácnido puede transformar su cuerpo en arena?|Sandman|Venom|Kingpin|Kraven|Flint Marko obtiene poderes relacionados con la arena.
¿Qué personaje usa una armadura con cuernos inspirada en un rinoceronte?|Rhino|Shocker|Chameleon|Mysterio|El Rhino es un adversario de gran fuerza.
¿Qué fotógrafo trabaja para el Daily Bugle en muchas historias de Spider-Man?|Peter Parker|Bruce Wayne|Tony Stark|Barry Allen|Peter vende fotografías al periódico.
¿Qué personaje del Daily Bugle suele criticar públicamente a Spider-Man?|J. Jonah Jameson|Eddie Murphy|Clark Kent|Jimmy Olsen|Jameson dirige el periódico y desconfía del héroe.
¿Qué joven protagonista afro-latino lleva también el nombre Spider-Man?|Miles Morales|Gwen Stacy|Ned Leeds|Harry Osborn|Miles Morales protagoniza versiones modernas del universo arácnido.
¿Qué objeto recuerda al casco de Mysterio?|Una pecera|Un casco de bombero|Un sombrero de copa|Un antifaz de tela|Su casco esférico es uno de sus rasgos visuales.
`);
add('shrek', `
¿Qué espacio natural es el hogar de Shrek?|Pantano|Desierto|Glaciar|Montaña nevada|Shrek valora la tranquilidad de su pantano.
¿Qué criatura parlante se convierte en el mejor amigo de Shrek?|Burro|Gato|Lobo|Tortuga|Burro acompaña a Shrek desde la primera película.
¿Qué personaje tiene una relación amorosa con Burro?|Dragona|Hada Madrina|Rapunzel|Bota mágica|Burro conoce a la Dragona cuando rescatan a Fiona.
¿Qué personaje sufre un encantamiento que transforma su aspecto al anochecer?|Fiona|Pinocchio|Jengibre|Farquaad|Fiona se convierte en ogra cuando cae la noche.
¿Qué personaje sueña con el poder en Duloc?|Lord Farquaad|Artie|Merlín|El Gato con Botas|Farquaad gobierna Duloc y desea convertirse en rey.
¿Qué ciudad ficticia es el reino de los padres de Fiona?|Muy Muy Lejano|Duloc|Arendelle|Agrabah|En Shrek 2 viajan al reino de sus padres.
¿Qué animal es el Gato con Botas?|Gato|Zorro|Perro|Conejo|El aventurero es un gato espadachín.
¿Qué personaje es una galleta que habla?|Jengi|Pinocho|Burro|Rumpelstiltskin|Jengi es el hombre de jengibre.
¿Qué objeto presenta posibles candidatas para el matrimonio de Lord Farquaad?|Espejo mágico|Merlín|Burro|Hada Madrina|El espejo presenta candidatas como si fuera un espectáculo.
¿Qué cuento tradicional inspira al personaje Jengi?|El hombre de jengibre|Caperucita Roja|La sirenita|El patito feo|Jengi recuerda al personaje de la galleta que cobra vida.
`);
add('netflix', `
¿Qué personaje usa el apodo Profesor en La casa de papel?|Sergio Marquina|Andrés de Fonollosa|Aníbal Cortés|Daniel Ramos|Sergio planifica los atracos.
¿Qué serie se centra en un joven jugador de ajedrez llamada Beth Harmon?|Gambito de dama|The Crown|Dark|Lupin|Beth desarrolla talento extraordinario para el juego.
¿Qué serie sigue al personaje Assane Diop inspirado por un ladrón literario?|Lupin|Narcos|Black Mirror|Alice in Borderland|Assane se inspira en Arsène Lupin.
¿Qué personaje principal de Merlina acude a la Academia Nunca Más?|Merlina Addams|Enid Sinclair|Morticia Addams|Bianca Barclay|Merlina investiga misterios de la academia.
¿Qué serie alemana mezcla misterio y viajes temporales en Winden?|Dark|Elite|1899|The OA|Dark tiene una trama ligada al tiempo y las familias.
¿Qué serie tiene como personaje central al entrenador de ajedrez Sr. Shaibel?|Gambito de dama|Anne with an E|Ozark|Bridgerton|El conserje enseña a Beth en el orfanato.
¿Qué serie de antología imagina consecuencias de distintas tecnologías?|Black Mirror|Breaking Bad|The Witcher|Heartstopper|Cada episodio examina escenarios sociales y tecnológicos.
¿Qué serie se ambienta en Hawkins y explora una dimensión alternativa?|Stranger Things|The Crown|Lupin|You|Hawkins es la localidad ficticia donde transcurren sus misterios.
¿Qué nombre tiene el personaje principal de la serie The Witcher?|Geralt de Rivia|Jon Snow|Aragorn|Duncan Idaho|Geralt es un brujo cazador de monstruos.
¿Qué serie de animación sigue a hermanas llamadas Vi y Jinx?|Arcane|Castlevania|Disenchantment|Cyberpunk: Edgerunners|Arcane explora Piltover y Zaun.
`);
add('hbo', `
¿Qué serie dramática de HBO gira en torno a la familia Roy y una empresa mediática?|Succession|The Wire|Rome|Barry|Los Roy luchan por la sucesión de Waystar Royco.
¿Qué pareja protagoniza el viaje de la serie The Last of Us?|Joel y Ellie|Walter y Jesse|Arya y Sansa|Omar y Bunk|Joel debe acompañar a Ellie en un mundo postapocalíptico.
¿Qué serie de HBO sigue a un asesino a sueldo que se interesa por la actuación?|Barry|Oz|The Sopranos|Deadwood|Barry descubre clases de actuación mientras trabaja en Los Ángeles.
¿Qué serie de HBO está inspirada en el desastre nuclear de 1986?|Chernobyl|Boardwalk Empire|Watchmen|The Pacific|La miniserie dramatiza el accidente de Chernóbil.
¿Qué serie sigue a Tony Soprano?|The Sopranos|Six Feet Under|The Wire|Rome|Tony enfrenta tensiones familiares y su actividad criminal.
¿Qué serie de HBO se ambienta en Baltimore y examina distintas instituciones de la ciudad?|The Wire|True Blood|Entourage|Westworld|Cada temporada explora ámbitos de Baltimore.
¿Qué serie de HBO presenta un parque futurista de temática del lejano oeste?|Westworld|Deadwood|The Leftovers|Veep|El parque de Westworld usa anfitriones artificiales.
¿Qué serie es una sátira política que sigue a Selina Meyer?|Veep|Girls|Insecure|Barry|Selina ocupa cargos políticos y tiene un equipo de asesores.
¿Qué serie sigue a una familia que administra una funeraria?|Six Feet Under|The White Lotus|Succession|Euphoria|La familia Fisher se ocupa de una funeraria.
¿Qué serie de HBO tiene una narración satírica centrada en huéspedes de hoteles de lujo?|The White Lotus|The Wire|Rome|Curb Your Enthusiasm|Cada temporada presenta huéspedes y empleados de un resort.
`);
add('famosos', `
¿Qué actor interpretó a Jack Sparrow?|Johnny Depp|Hugh Jackman|Brad Pitt|George Clooney|Depp interpretó al capitán en Piratas del Caribe.
¿Qué actriz interpretó a Hermione Granger en cine?|Emma Watson|Emma Stone|Anne Hathaway|Keira Knightley|Watson dio vida a Hermione en la saga de Harry Potter.
¿Qué actor interpretó al protagonista de Forrest Gump?|Tom Hanks|Tom Cruise|Matt Damon|Steve Carell|Hanks obtuvo un Óscar por su interpretación.
¿Qué artista mexicana pintó muchos autorretratos y nació en Coyoacán?|Frida Kahlo|Remedios Varo|Leonora Carrington|María Izquierdo|Los autorretratos de Kahlo son mundialmente conocidos.
¿Qué científica recibió dos premios Nobel en dos disciplinas científicas distintas?|Marie Curie|Rosalind Franklin|Ada Lovelace|Jane Goodall|Curie fue distinguida en Física y Química.
¿Qué tenista suizo ganó numerosos Grand Slams y se retiró en 2022?|Roger Federer|Novak Djokovic|Rafael Nadal|Andy Murray|Federer se despidió en la Laver Cup.
¿Qué músico argentino fue líder de Soda Stereo?|Gustavo Cerati|Charly García|Fito Páez|Luis Alberto Spinetta|Cerati fue voz y guitarra del grupo.
¿Qué actriz interpretó a la princesa Leia?|Carrie Fisher|Daisy Ridley|Natalie Portman|Sigourney Weaver|Fisher interpretó a Leia desde 1977.
¿Qué actor canadiense interpretó a Neo en Matrix?|Keanu Reeves|Ryan Reynolds|Jim Carrey|Michael J. Fox|Reeves dio vida al protagonista de Matrix.
¿Qué artista española fue conocida como una figura emblemática del cine de Pedro Almodóvar y ganó un Óscar por Vicky Cristina Barcelona?|Penélope Cruz|Carmen Maura|Marisa Paredes|Victoria Abril|Cruz ganó el Óscar a actriz de reparto.
`);
add('greys', `
¿Qué apodo se usa para la Dra. Meredith Grey y la Dra. Cristina Yang como amigas íntimas?|La persona de la otra|Las gemelas|Las vecinas|Las hermanas|Cada una considera a la otra su persona de confianza.
¿Qué especialidad elige Cristina Yang?|Cirugía cardiotorácica|Radiología|Traumatología|Pediatría|Cristina es especialmente apasionada por operar el corazón.
¿Qué actriz interpreta a Cristina Yang?|Sandra Oh|Katherine Heigl|Chandra Wilson|Sara Ramirez|Sandra Oh dio vida a Cristina durante varias temporadas.
¿Qué actriz interpreta a Miranda Bailey?|Chandra Wilson|Caterina Scorsone|Jessica Capshaw|Camilla Luddington|Wilson interpreta a Bailey desde el comienzo.
¿Qué personaje fue un cirujano pediátrico y uno de los internos iniciales?|Alex Karev|Mark Sloan|Derek Shepherd|Owen Hunt|Alex desarrolla una carrera en pediatría.
¿Qué actriz interpreta a Izzie Stevens?|Katherine Heigl|Sandra Oh|Ellen Pompeo|Sarah Drew|Heigl interpreta a la doctora Izzie Stevens.
¿Qué especialidad se asocia a Callie Torres?|Ortopedia|Oncología médica|Neurología|Anestesia|Callie es cirujana ortopédica.
¿Qué actor interpreta al cirujano Owen Hunt?|Kevin McKidd|Patrick Dempsey|Eric Dane|Justin Chambers|McKidd se incorporó como Owen Hunt.
¿Qué especialidad posee Mark Sloan?|Cirugía plástica|Dermatología|Neurocirugía|Medicina preventiva|Mark es especialista en cirugía plástica.
¿Qué personaje es un cirujano cardiotorácico y mentor de Cristina en las primeras temporadas?|Preston Burke|George O’Malley|Richard Webber|Jackson Avery|Burke interviene en la formación de Cristina.
¿Qué personaje es hijo de la reconocida médica Catherine Fox?|Jackson Avery|Derek Shepherd|Alex Karev|George O'Malley|Catherine Fox es la madre de Jackson Avery.
¿Qué actor interpretó a George O’Malley?|T. R. Knight|Justin Chambers|Eric Dane|James Pickens Jr.|Knight interpreta al interno George.
¿Qué personaje protagoniza el derivado Private Practice?|Addison Montgomery|Lexie Grey|April Kepner|Jo Wilson|Addison se traslada a una clínica privada.
¿Qué médica es madre de Meredith y una figura importante en cirugía?|Ellis Grey|Susan Grey|Adele Webber|Catherine Fox|Ellis Grey fue una destacada cirujana.
¿Qué personaje de Grey’s Anatomy participa en el derivado de bomberos Station 19?|Ben Warren|Denny Duquette|George O’Malley|Preston Burke|Ben cambia su carrera y se incorpora al cuerpo de bomberos.
¿Qué actor interpreta a Derek Shepherd?|Patrick Dempsey|Kevin McKidd|Eric Dane|Jesse Williams|Dempsey encarna a Derek.
`);
add('terror', `
¿Qué director dirigió la película Tiburón de 1975?|Steven Spielberg|Alfred Hitchcock|John Carpenter|Sam Raimi|Spielberg logró convertirla en un fenómeno cinematográfico.
¿Qué criatura amenaza a la tripulación de la nave Nostromo en Alien?|Xenomorfo|Gremlin|Hombre lobo|Vampiro|La primera película presenta al xenomorfo.
¿Qué personaje cinematográfico de Psicosis trabaja en un motel?|Norman Bates|Michael Myers|Hannibal Lecter|Jack Torrance|Norman administra el motel Bates.
¿Qué director es conocido por películas como Psicosis y Los pájaros?|Alfred Hitchcock|Tim Burton|Wes Anderson|Charlie Chaplin|Hitchcock es reconocido por el suspense.
¿Qué película de 1999 gira en torno a estudiantes que investigan una leyenda en el bosque?|El proyecto de la bruja de Blair|El sexto sentido|La niebla|Los otros|Utiliza el formato de metraje encontrado.
¿Qué criatura aparece principalmente en la novela Frankenstein?|Un ser creado artificialmente|Un dragón|Una sirena|Un extraterrestre|Victor Frankenstein da vida a una criatura.
¿Qué autora escribió la novela Frankenstein?|Mary Shelley|Agatha Christie|Jane Austen|Virginia Woolf|Mary Shelley publicó la novela en 1818.
¿Qué escenario se asocia a la película La cabaña del terror?|Una cabaña en un bosque|Una estación espacial|Un barco vikingo|Un estadio|La película comienza con amigos que se dirigen a una cabaña.
¿Qué película de 2001 presenta a una madre con sus hijos en una mansión y estrellas como Nicole Kidman?|Los otros|El aro|Gremlins|Carrie|Los otros desarrolla misterio en una mansión aislada.
¿Qué película japonesa inspiró la versión estadounidense de El aro?|Ringu|Akira|Godzilla|Paprika|Ringu estrenó en 1998.
¿Qué criatura se multiplica al mojarse en la película Gremlins?|Mogwai|Fantasma|Momia|Vampiro|Gizmo es un mogwai.
¿Qué película de M. Night Shyamalan sigue a un niño que puede ver muertos?|El sexto sentido|Señales|La aldea|El protegido|La relación del niño con el psicólogo sostiene el misterio.
¿Qué película de 1979 se ambienta en el espacio y fue dirigida por Ridley Scott?|Alien|The Thing|Predator|Poltergeist|Alien combina ciencia ficción y terror.
¿Qué novela de Stephen King trata de una joven con poderes telequinéticos llamada Carrie?|Carrie|Misery|It|Christine|Carrie fue su primera novela publicada.
¿Qué clásico del cine de zombis fue dirigido por George A. Romero en 1968?|La noche de los muertos vivientes|Train to Busan|REC|28 días después|Su película fue fundamental para el género moderno.
¿Qué película de terror psicológico está basada en una novela de Shirley Jackson, y cuenta la visita a una mansión encantada?|The Haunting|Alien|Tiburón|Psicosis|La adaptación de 1963 parte de La maldición de Hill House.
`);
add('farandula', `
¿Qué actriz y cantante mexicana formó parte del grupo RBD como Mia Colucci?|Anahí|Dulce María|Maite Perroni|Belinda|Anahí interpretó a Mia en Rebelde.
¿Qué cantante publicó el álbum Un verano sin ti?|Bad Bunny|Luis Fonsi|Daddy Yankee|Maluma|Bad Bunny lanzó el álbum en 2022.
¿Qué cantante chileno se hizo conocido como vocalista de Los Prisioneros?|Jorge González|Álvaro Henríquez|Andrés de León|Beto Cuevas|Jorge González es el vocalista histórico de la banda.
¿Qué grupo mexicano surgió a partir de una telenovela juvenil titulada Rebelde?|RBD|Maná|Café Tacvba|OV7|El grupo RBD nació de la producción televisiva.
¿Qué cantante puertorriqueño grabó Livin’ la Vida Loca?|Ricky Martin|Chayanne|Luis Fonsi|Daddy Yankee|La canción fue uno de los éxitos de Ricky Martin.
¿Qué actriz y cantante estadounidense interpretó a Alex Russo en Los hechiceros de Waverly Place?|Selena Gomez|Miley Cyrus|Ariana Grande|Demi Lovato|Selena protagonizó la serie de Disney.
¿Qué artista chilena publicó la canción 1977?|Anita Tijoux|Myriam Hernández|Mon Laferte|Palmenia Pizarro|1977 es también el título de un álbum de Anita Tijoux.
¿Qué actor interpretó a Ken en Barbie de 2023?|Ryan Gosling|Ryan Reynolds|Chris Evans|Brad Pitt|Gosling interpretó al personaje Ken.
¿Qué actriz interpretó a Barbie en la película de 2023?|Margot Robbie|Emma Watson|Anne Hathaway|Gal Gadot|Robbie también participó como productora.
¿Qué cantante colombiana publicó la canción Waka Waka para el Mundial 2010?|Shakira|Karol G|Greeicy|Farina|Shakira interpretó la canción asociada al Mundial.
¿Qué actor y comediante mexicano creó El Chavo del 8?|Roberto Gómez Bolaños|Cantinflas|Eugenio Derbez|Adal Ramones|Chespirito creó e interpretó varios personajes.
¿Qué cantante actuó en la película A Star Is Born de 2018 junto a Bradley Cooper?|Lady Gaga|Adele|Beyoncé|Taylor Swift|Lady Gaga interpretó a Ally.
¿Qué artista chilena grabó El hombre que yo amo?|Myriam Hernández|Violeta Parra|Cecilia|Denise Rosenthal|La balada fue uno de los grandes éxitos de Myriam.
¿Qué cantante española publicó el álbum El mal querer?|Rosalía|Aitana|Amaia|Lola Índigo|El álbum fue lanzado en 2018.
¿Qué actor chileno interpretó a Gonzalo Infante en la película Machuca?|Matías Quer|Pablo Schwarz|Néstor Cantillana|Benjamín Vicuña|Matías Quer interpreta a Gonzalo; Ariel Mateluna interpreta a Pedro Machuca.
¿Qué artista argentina publicó el álbum Parte de mí en 2021?|Nicki Nicole|Lali|Tini|Cazzu|Parte de mí fue el segundo álbum de estudio de Nicki Nicole.
`);
