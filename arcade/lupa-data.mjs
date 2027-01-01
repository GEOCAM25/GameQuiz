// First-party fictional mystery cards: each clue describes the word, not a real person.
export const LUPA_CATEGORIES={animales:['Fauna','🐾'],comida:['Cocina','🥘'],espacio:['Espacio','🪐'],viajes:['Transporte','🚆'],casa:['Objetos','🏠'],naturaleza:['Naturaleza','🌿']};
const source=`animales|Elefante|Tiene una trompa larga;Sus orejas pueden ser enormes;Es un mamífero terrestre;Puede tener colmillos de marfil
animales|Pingüino|Camina erguido sobre dos patas;Sus alas sirven para nadar;Tiene plumas blancas y negras;No puede volar
animales|Jirafa|Alcanza hojas muy altas;Tiene el cuello muy largo;Su pelaje presenta manchas;Tiene pequeñas protuberancias en la cabeza
animales|Pulpo|Tiene ocho brazos;Expulsa tinta al defenderse;Sus ventosas se adhieren;Vive bajo el mar
animales|Mariposa|Sale de una crisálida;Tiene alas de colores;Fue una oruga antes de crecer;Tiene seis patas
animales|Canguro|Se desplaza dando saltos;Tiene una bolsa para su cría;Posee patas traseras fuertes;Vive de forma silvestre en Australia
animales|Búho|Puede girar la cabeza hasta unos 270 grados;Muchas especies cazan de noche;Tiene grandes ojos frontales;Sus plumas amortiguan el vuelo
animales|Delfín|Respira por un orificio superior;Se comunica con silbidos;Es un mamífero marino;Puede saltar fuera del agua
comida|Empanada|Tiene una masa cerrada que rodea el relleno;Puede llevar pino;Se dobla y sella en los bordes;En Chile es típica en Fiestas Patrias
comida|Cazuela|Se sirve como caldo caliente;Puede incluir zapallo y papa;Suele prepararse en una olla;Lleva trozos de verduras en el plato
comida|Humita|Se envuelve en hojas de choclo;Su ingrediente principal es maíz molido;Se cocina como un paquete;Puede acompañarse con tomate
comida|Sushi|Se prepara con arroz sazonado;Puede presentarse en rollos;A menudo se come con palillos;Algunas piezas llevan alga nori
comida|Sopaipilla|Es una masa redonda que se fríe;En Chile puede llevar zapallo;Se come con pebre o chancaca;Es popular en días de lluvia
comida|Helado|Se mantiene a temperatura bajo cero;Puede servirse en un cono;Se derrite al calentarse;Puede hacerse con crema o agua
comida|Flan|Cuaja con huevos y leche;Se prepara en un molde;Suele cubrirse con caramelo líquido;Tiene textura suave y temblorosa
comida|Ensalada|Combina ingredientes frescos sin necesidad de cocción;Puede llevar hojas verdes;Se condimenta con un aliño;A menudo acompaña un plato principal
espacio|Saturno|Posee un sistema de anillos muy visible;Es el sexto planeta del sistema solar;Es un gigante gaseoso;Tiene numerosas lunas
espacio|Marte|Es conocido como el planeta rojo;Tiene el volcán Olympus Mons;Su atmósfera es muy delgada;Es el cuarto planeta desde el Sol
espacio|Luna|Es el satélite natural de la Tierra;Presenta fases vistas desde nuestro planeta;Su superficie tiene numerosos cráteres;Influye en las mareas de la Tierra
espacio|Sol|Es la estrella central del sistema solar;Su luz llega a la Tierra en unos ocho minutos;Genera energía por fusión nuclear;Es la principal fuente de luz diurna
espacio|Cometa|Puede desarrollar una cola cerca del Sol;Contiene hielo y polvo;Su órbita puede ser muy alargada;La cola suele apuntar alejándose del Sol
espacio|Telescopio|Permite observar objetos astronómicos distantes;Puede usar lentes o espejos;Recoge luz para formar imágenes;Los observatorios usan este instrumento
espacio|Cohete|Se impulsa expulsando gases;Puede despegar desde una plataforma;Puede llevar satélites al espacio;Algunos se separan en etapas
espacio|Estación espacial|Es una estructura habitable en órbita;Los astronautas realizan experimentos dentro;Puede tener grandes paneles solares;No necesita aterrizar tras cada órbita
viajes|Bicicleta|Se impulsa normalmente con pedales;Tiene dos ruedas alineadas;Puede usar una cadena y cambios;Se dirige con un manubrio
viajes|Tren|Circula sobre rieles;Puede arrastrar varios vagones;Se detiene en estaciones ferroviarias;Puede transportar pasajeros o carga
viajes|Avión|Tiene alas fijas para generar sustentación;Despega de una pista;Puede volar a gran altura;Su cabina de pasajeros está dentro del fuselaje
viajes|Helicóptero|Tiene un rotor que gira sobre la cabina;Puede elevarse verticalmente;Puede permanecer casi inmóvil en el aire;Puede aterrizar sin una pista larga
viajes|Submarino|Es una embarcación capaz de operar sumergida por largos periodos;Tiene compartimientos cerrados;Algunas versiones usan un periscopio;Puede controlar su flotabilidad
viajes|Velero|Usa velas para aprovechar el viento;Tiene un mástil;Navega sobre el agua;Puede cambiar de rumbo con un timón
viajes|Metro|Es un sistema ferroviario urbano;Puede circular por túneles;Tiene varias estaciones dentro de una ciudad;En Santiago usa líneas numeradas
viajes|Patineta|Tiene una tabla con ruedas pequeñas;Se impulsa colocando un pie en el suelo;Se puede usar para trucos en rampas;No tiene un sillín para sentarse
casa|Reloj|Sirve para medir la hora;Puede tener manecillas;Algunos van en la muñeca;Puede mostrar minutos y segundos
casa|Paraguas|Se abre formando una cubierta;Se sostiene por un mango;Protege de la lluvia;Puede plegarse cuando no se usa
casa|Tijeras|Tienen dos hojas que se cruzan;Se abren y cierran con los dedos;Sirven para cortar papel o tela;Suelen tener dos anillos para sujetarlas
casa|Linterna|Emite un haz de luz portátil;Puede funcionar con pilas;Ayuda a ver en lugares oscuros;Tiene un interruptor de encendido
casa|Cepillo dental|Tiene cerdas pequeñas;Se usa para limpiar los dientes;Se puede usar con pasta dental;Suele tener mango largo y estrecho
casa|Mochila|Tiene correas para llevarla en la espalda;Permite transportar cuadernos;Puede tener cierres y bolsillos;Deja libres ambas manos al caminar
casa|Espejo|Refleja la luz formando una imagen;Permite ver el propio rostro;Puede tener una superficie de vidrio pulido;Se usa para arreglarse frente a él
casa|Imán|Atrae ciertos metales como el hierro;Tiene polos magnéticos;Puede sujetar notas en un refrigerador;Actúa sin necesidad de pegamento
naturaleza|Volcán|Puede expulsar lava;Tiene una abertura o cráter;Puede formar una montaña con sus erupciones;Se relaciona con magma del interior terrestre
naturaleza|Glaciar|Es una masa de hielo en movimiento lento;Se forma por acumulación y compactación de nieve;Puede tallar valles;Puede perder masa con el calor
naturaleza|Arcoíris|Aparece cuando la luz interactúa con gotas de agua;Muestra una banda de colores;Puede verse con el Sol a la espalda;No es un objeto que se pueda tocar
naturaleza|Cascada|El agua cae desde una altura;Puede formarse en un río;Genera espuma al golpear la parte baja;Su caída depende del desnivel
naturaleza|Desierto|Recibe muy pocas precipitaciones;Puede tener dunas o suelo rocoso;Algunos son fríos;Tiene organismos adaptados a la sequedad
naturaleza|Bosque|Está dominado por árboles;Alberga distintas plantas y animales;Puede tener varios niveles de vegetación;Sus árboles almacenan carbono
naturaleza|Isla|Está rodeada de agua por todos lados;Puede formarse por actividad volcánica;Puede estar en un lago o el mar;Se diferencia de una península por no tener conexión terrestre
naturaleza|Lago|Es una masa de agua rodeada de tierra;Puede ser dulce o salado;Puede recibir agua de ríos;Puede llenarse por lluvia o por ríos y arroyos
animales|Erizo|Tiene púas en el lomo;Puede enrollarse para protegerse;Es un mamífero pequeño;Algunas especies comen insectos
comida|Pan amasado|Es pan de masa trabajada a mano, horneado y sin relleno;Suele prepararse con harina de trigo;Puede hornearse en piezas redondas;Se puede abrir para untar mantequilla
espacio|Mercurio|Es el planeta más cercano al Sol;Es el planeta más pequeño del sistema solar;No tiene lunas naturales;Tiene grandes diferencias de temperatura entre día y noche
viajes|Teleférico|Sus cabinas cuelgan de un cable;Permite subir pendientes pronunciadas;Puede transportar personas sin circular por calles;Se sostiene mediante torres
casa|Colador|Tiene pequeños agujeros o una malla;Permite separar sólidos de líquidos;Se usa para escurrir pasta;Puede tener un mango y una forma de cuenco
naturaleza|Géiser|Expulsa chorros de agua caliente y vapor;Está relacionado con calor subterráneo;Puede activarse a intervalos;Se encuentra en algunas zonas geotérmicas`;
export const LUPA_WORDS=source.split('\n').map((line,i)=>{const [category,word,clues]=line.split('|');return {id:'l'+(i+1),category,word,clues:clues.split(';')}});
export const LUPA_AGENTS=[{id:'luna',name:'Luna',species:'Zorrita',icon:'🦊',ink:'#5c2b5d',color:'#e8a35c'},{id:'max',name:'Max',species:'Panda',icon:'🐼',ink:'#163752',color:'#86d2f1'},{id:'nico',name:'Nico',species:'Ranita',icon:'🐸',ink:'#174945',color:'#b9e78a'},{id:'mila',name:'Mila',species:'Gatita',icon:'🐱',ink:'#77395a',color:'#f4b3d5'}];

// Further reading for selected clue subjects; all clue phrases are authored for the game.
export const LUPA_SOURCES=[
 ['NASA · Sistema solar','https://science.nasa.gov/solar-system/solar-system-facts/'],
 ['NASA · Cometas','https://science.nasa.gov/solar-system/comets/facts/'],
 ['NASA · Estación espacial','https://www.nasa.gov/learning-resources/for-kids-and-students/what-is-the-international-space-station/'],
 ['Cornell Lab · Búhos','https://academy.allaboutbirds.org/free-preview-the-wonderful-world-of-owls/'],
 ['Smithsonian · Elefantes','https://nationalzoo.si.edu/animals/asian-elephant'],
 ['Chile Travel · Recetas chilenas','https://chile.travel/blog/turismo-gastronomico-seis-recetas-tipicas-de-chile-para-viajar-desde-tu-cocina-2/'],
 ['NPS · Glaciares','https://www.nps.gov/subjects/glaciers/about.htm'],
 ['USGS · Géiseres','https://pubs.usgs.gov/gip/volc/geysers.html']
];
