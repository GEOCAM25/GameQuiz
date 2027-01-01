// Original educational expansion for Pulso; stable facts and school exercises.
const rows=[];
function add(topic,level,text){for(const line of text.trim().split('\n')){if(!line.trim())continue;const [q,answer,a,b,c,explanation]=line.split('|').map(x=>x.trim());if(!q||!answer||!a||!b||!c||!explanation||new Set([answer,a,b,c]).size!==4)throw Error('Ficha inválida '+q);rows.push({q,o:[answer,a,b,c],c:0,explanation,topic,level,origin:'arena'})}}
add('naturaleza','easy',`
¿Qué pequeña criatura ayuda a polinizar muchas flores?|Abeja|Mosquito|Garrapata|Piojo|La abeja transporta polen cuando visita flores.
¿Qué tipo de alimento es una zanahoria?|Raíz comestible|Fruta de árbol|Semilla de cereal|Hoja de lechuga|La parte anaranjada que comemos es la raíz engrosada de la zanahoria.
¿Qué animal se desplaza usando aletas?|Pez|Gato|Caballo|Avestruz|Las aletas ayudan a los peces a desplazarse y mantener el equilibrio.
¿Qué animal está adaptado al frío extremo del Ártico?|Oso polar|Camello|Hipopótamo|Jirafa|El pelaje y la grasa del oso polar le ayudan a conservar calor.
¿Cuál de estos seres vivos puede producir su propio alimento con luz solar?|Pasto|Perro|Hongos de seta|Gato|Las plantas producen compuestos orgánicos mediante fotosíntesis.
¿Qué animal tiene el cuello especialmente largo?|Jirafa|Zorro|Oveja|Erizo|El cuello de la jirafa alcanza hojas altas de los árboles.
`);
add('naturaleza','normal',`
¿Cómo se llama a un animal que suele estar activo de noche?|Nocturno|Solar|Acuático siempre|Doméstico siempre|Los animales nocturnos realizan gran parte de sus actividades durante la noche.
¿Qué parte del huevo de ave nutre al embrión?|Yema|Cáscara|Pico|Pluma|La yema conserva nutrientes que utiliza el embrión durante su desarrollo.
¿Por qué algunos árboles pierden sus hojas en otoño?|Ahorran agua y energía|Dejan de ser plantas|Se convierten en raíces|No necesitan luz nunca|La caída de hojas ayuda a muchos árboles caducifolios a enfrentar estaciones desfavorables.
¿Qué estructura protege el cuerpo de muchos insectos por fuera?|Exoesqueleto|Pelaje|Armadura de metal|Concha de molusco|El exoesqueleto de los insectos aporta protección y soporte.
¿Qué representa una cadena alimentaria?|Cómo pasa la energía entre organismos|Cómo gira la Tierra|Cómo se forman las rocas|Cómo se escribe un poema|Una cadena alimentaria muestra quién se alimenta de quién y cómo se transfiere energía.
¿Qué polen llega a otra flor y puede permitir formar semillas?|Polen compatible|Arena|Agua salada|Tierra seca|La polinización permite que el polen alcance la estructura receptora de una flor compatible.
`);
add('ciencia','easy',`
¿Qué hace un interruptor abierto en un circuito simple?|Interrumpe la corriente|Aumenta siempre la corriente|Enfría toda la instalación|Crea energía de la nada|Un circuito abierto impide el paso continuo de la corriente.
¿En cuál material puede moverse la luz visible con más facilidad?|Vidrio transparente|Madera gruesa|Metal opaco|Piedra sólida|El vidrio transparente deja pasar gran parte de la luz visible.
¿Qué instrumento indica cuánto tiempo pasa?|Cronómetro|Microscopio|Brújula|Telescopio|El cronómetro mide intervalos de tiempo.
¿Qué objeto ayuda a escuchar los latidos del corazón?|Estetoscopio|Binocular|Regla|Microscopio|Un estetoscopio transmite sonidos internos del cuerpo para escucharlos.
¿Qué objeto puede separar la luz blanca en sus colores?|Prisma|Imán|Balanza|Cronómetro|Un prisma de vidrio puede dispersar la luz blanca según sus colores.
¿Qué órgano permite ver los colores?|Ojo|Nariz|Riñón|Estómago|La retina contiene células sensibles a la luz y a distintos colores.
`);
add('ciencia','normal',`
¿Qué necesita el sonido para propagarse?|Un medio material|Vacío perfecto|Luz solar directa|Una pila siempre|El sonido consiste en vibraciones que viajan por un medio como aire, agua o sólidos.
¿Por qué observamos un arcoíris después de la lluvia?|La luz se refracta y refleja en gotas|Las nubes fabrican pintura|La Luna tiñe el aire|Las gotas dejan de ser agua|La dispersión de la luz en gotas separa sus distintos colores.
¿Qué tipo de energía almacena un resorte comprimido?|Potencial elástica|Solo sonora|Nuclear|Térmica exclusivamente|Un resorte deformado almacena energía potencial elástica.
¿Qué movimiento de la Tierra produce el día y la noche?|Rotación|Traslación exclusivamente|Evaporación|Fusión|La Tierra gira sobre su eje y alterna las zonas iluminadas y oscuras.
¿Qué cuerpo celeste refleja la luz solar y gira alrededor de la Tierra?|La Luna|El Sol|Marte|Júpiter|La Luna no produce luz visible propia en condiciones normales: refleja la del Sol.
¿Qué estructura une los músculos con los huesos?|Tendones|Venas solamente|Pestañas|Cartílago de la nariz|Los tendones transmiten fuerza del músculo al hueso.
`);
add('geografia','easy',`
¿Qué océano se encuentra entre América y Europa?|Atlántico|Pacífico|Índico|Ártico|El océano Atlántico separa América de Europa y África.
¿Cuál de estos es un continente?|África|Pacífico|Chile|Santiago|África es un continente, mientras que el Pacífico es un océano.
¿Qué instrumento se utiliza para representar lugares y caminos?|Mapa|Termómetro|Vaso medidor|Guitarra|Un mapa representa un territorio y sus elementos.
¿Cuál es el punto cardinal opuesto al sur?|Norte|Este|Oeste|Noreste|Norte y sur son puntos cardinales opuestos.
¿En qué océano se ubica la isla Rapa Nui?|Pacífico|Atlántico|Índico|Ártico|Rapa Nui es una isla del Pacífico Sur.
¿Qué país tiene forma muy alargada a lo largo de la costa del Pacífico sudamericano?|Chile|Canadá|Ecuador|Paraguay|Chile se extiende de norte a sur junto al océano Pacífico y los Andes.
`);
add('geografia','normal',`
¿Qué coordenada indica la posición este u oeste respecto de Greenwich?|Longitud|Latitud|Temperatura|Masa|La longitud se mide en grados hacia el este u oeste del meridiano de Greenwich.
¿Qué representa la escala de un mapa?|Relación entre distancia del mapa y real|Temperatura del aire|Edad de los edificios|Cantidad de nubes|La escala permite convertir distancias dibujadas en distancias reales.
¿Qué país contiene la ciudad de Río de Janeiro?|Brasil|Perú|Uruguay|Colombia|Río de Janeiro es una ciudad brasileña situada junto al Atlántico.
¿Qué país tiene como capital Lisboa?|Portugal|Italia|Grecia|Irlanda|Lisboa se ubica junto al río Tajo en Portugal.
¿Qué característica define una isla?|Tierra rodeada de agua|Montaña sin base|Río sin cauce|Desierto siempre frío|Una isla está rodeada completamente de agua.
¿Qué océano rodea el Polo Norte geográfico?|Ártico|Atlántico Sur|Índico|Pacífico Sur|El Polo Norte está en el océano Ártico, cubierto por hielo marino gran parte del año.
`);
add('lenguaje','easy',`
¿Cuál palabra indica una acción?|Correr|Rojo|Mesa|Suave|Correr es un verbo que expresa una acción.
¿Cuál palabra nombra un objeto?|Lápiz|Saltando|Rápidamente|Feliz|Lápiz es un sustantivo concreto.
¿Cuál es el plural de canción?|Canciones|Canciónes|Cancionas|Cancionando|El plural de canción es canciones y pierde la tilde al convertirse en palabra llana terminada en s.
¿Cuál es el sinónimo de veloz?|Rápido|Lento|Silencioso|Frío|Veloz y rápido expresan velocidad.
¿Cuál es el antónimo de cerca?|Lejos|Próximo|Junto|Al lado|Cerca y lejos indican distancias opuestas.
¿Cuál palabra aguda terminada en n lleva tilde?|Camión|Papel|Reloj|Color|Camión es una palabra aguda terminada en n y por eso lleva tilde.
`);
add('lenguaje','normal',`
¿Qué palabra completa «Los niños ___ al parque» en presente?|Van|Fuimos|Irás|Voy|El sujeto «los niños» requiere tercera persona del plural.
¿Cuál palabra funciona como adjetivo en «cielo azul»?|Azul|Cielo|El|En|Azul describe una cualidad del sustantivo cielo.
¿Qué signo debe abrir una pregunta en español?|¿|¡|?|!|Las preguntas directas se escriben entre signos ¿ y ?.
¿Cuál es una palabra esdrújula?|Música|Papel|Camión|Sol|Música tiene el acento en la antepenúltima sílaba.
¿Cuál palabra se escribe con h inicial?|Hielo|Ielo|Yelo|Gielo|La forma ortográfica correcta es hielo.
¿Qué tipo de texto suele dar pasos para preparar un plato?|Receta|Fábula|Adivinanza|Poema lírico|Una receta proporciona ingredientes y pasos de elaboración.
`);
add('matematicas','easy',`
¿Cuánto es 6 + 7?|13|12|14|11|Al contar siete unidades desde seis llegas a trece.
¿Cuánto es 18 − 9?|9|8|7|10|Si quitas nueve de dieciocho, quedan nueve.
¿Cuántos vértices tiene un triángulo?|3|4|5|2|Los tres lados del triángulo se unen en tres vértices.
¿Cuánto es el doble de 8?|16|14|18|12|Duplicar ocho es sumar ocho más ocho.
¿Cuánto es la mitad de 14?|7|6|8|9|Dos grupos de siete forman catorce.
¿Cuánto es 10 × 4?|40|14|44|30|Cuatro grupos de diez equivalen a cuarenta.
`);
add('matematicas','normal',`
¿Cuánto es 7 × 8?|56|48|64|54|Ocho grupos de siete suman cincuenta y seis.
¿Cuánto es 45 ÷ 5?|9|8|7|10|Cinco veces nueve equivale a cuarenta y cinco.
¿Cuánto es un cuarto de 20?|5|4|10|8|Divide veinte en cuatro grupos iguales de cinco.
¿Cuántos centímetros hay en dos metros?|200|20|100|2000|Cada metro contiene cien centímetros.
¿Cuál es el perímetro de un cuadrado de lado 6 cm?|24 cm|12 cm|36 cm|18 cm|Suma cuatro lados de seis centímetros.
¿Cuál es el 10% de 150?|15|10|30|50|El diez por ciento corresponde a dividir por diez.
`);
add('chile','easy',`
¿En qué región está la ciudad de Santiago?|Metropolitana|Los Lagos|Coquimbo|Antofagasta|Santiago está en la Región Metropolitana de Santiago.
¿Qué baile tradicional chileno se baila con pañuelos?|Cueca|Tango|Samba|Flamenco|La cueca es el baile nacional de Chile.
¿Qué desierto se encuentra en el norte de Chile?|Atacama|Gobi|Sahara|Kalahari|El desierto de Atacama ocupa gran parte del Norte Grande chileno.
¿Qué ave forma parte del escudo nacional de Chile?|Cóndor|Avestruz|Pavo real|Tucán|En el escudo nacional aparecen el cóndor y el huemul.
¿Qué fruta se utiliza para preparar el mote con huesillos?|Durazno deshidratado|Limón|Palta|Frutilla|Los huesillos son duraznos deshidratados que se preparan con mote.
¿Con qué celebración se asocia el 18 de septiembre en Chile?|Fiestas Patrias|Navidad|Año Nuevo|Día del Trabajador|El 18 de septiembre recuerda la Primera Junta Nacional de Gobierno de 1810.
¿Qué región geográfica chilena está al sur del continente junto a Tierra del Fuego?|Magallanes|Arica|Coquimbo|Atacama|La región de Magallanes abarca territorios australes, incluida parte de Tierra del Fuego.
¿Qué nombre recibe una vivienda tradicional mapuche?|Ruka|Iglú|Palafito siempre|Yurta|La ruka es una construcción tradicional mapuche que puede albergar actividades familiares y comunitarias.
`);
add('chile','normal',`
¿Qué poeta chilena ganó el Nobel de Literatura en 1945?|Gabriela Mistral|Violeta Parra|Isabel Allende|María Luisa Bombal|Gabriela Mistral recibió el Nobel de Literatura en 1945.
¿Qué poeta chileno ganó el Nobel de Literatura en 1971?|Pablo Neruda|Vicente Huidobro|Nicanor Parra|Gonzalo Rojas|Pablo Neruda obtuvo el Nobel de Literatura en 1971.
¿Qué ciudad chilena es conocida por sus ascensores históricos y cerros?|Valparaíso|Calama|Rancagua|Coyhaique|Valparaíso se desarrolló en torno a una bahía y sus cerros conectados por ascensores.
¿Qué nombre reciben las figuras talladas monumentales de Rapa Nui?|Moáis|Pirámides|Totems andinos|Menhires de Europa|Los moáis son esculturas monumentales creadas por el pueblo rapanui.
¿Qué metal ha sido históricamente clave para la minería chilena?|Cobre|Estaño exclusivamente|Oro exclusivamente|Mercurio|Chile es reconocido por su producción minera de cobre.
¿Qué animal aparece junto al cóndor en el escudo chileno?|Huemul|Puma|Zorro culpeo|Guanaco|El huemul es un ciervo nativo de los bosques australes.
¿Qué famosa narradora chilena escribió La amortajada?|María Luisa Bombal|Gabriela Mistral|Violeta Parra|Paz Errázuriz|La amortajada es una novela de María Luisa Bombal, publicada en 1938.
¿En qué año se formó la Primera Junta Nacional de Gobierno de Chile?|1810|1492|1900|1970|La Primera Junta se formó el 18 de septiembre de 1810.
`);
add('chile','hard',`
¿Qué nombre tiene la zona central de Chile asociada a valles entre cordilleras?|Depresión intermedia|Océano Austral|Meseta tibetana|Cordillera del Himalaya|La depresión intermedia se ubica entre los Andes y la cordillera de la Costa en gran parte del centro del país.
¿Qué pueblo originario creó las esculturas moái?|Rapanui|Inca de Cusco|Maya|Vikingo|El pueblo rapanui talló y trasladó los moáis en su isla.
¿Qué músico y folclorista chilena compuso Gracias a la vida?|Violeta Parra|Gabriela Mistral|Isabel Allende|María Luisa Bombal|Violeta Parra fue una compositora y folclorista chilena, autora de esa canción.
¿Qué cordillera se sitúa al oeste de la depresión intermedia en Chile central?|Cordillera de la Costa|Cordillera de los Andes|Alpes|Apeninos|La cordillera de la Costa se extiende cercana al litoral del país.
`);
export const TRIVIA_ARENA_EXTRA=Object.freeze(rows);
// Twelve original Blender counting boards: 6×2 cells, alternating target objects.
// Counts and accessible descriptions are derived from the same layout definition.
export const ARENA_VISUAL_LAYOUTS=Array.from({length:12},(_,i)=>{
 const target=['estrella','cubo','esfera'][i%3],count=3+Math.floor(i/3)+i%3,others=['estrella','cubo','esfera'].filter(x=>x!==target);
 const cells=Array.from({length:12},(_,j)=>({j,key:(j*7+i*5)%12})).sort((a,b)=>a.key-b.key).map(x=>x.j);
 const layout=Array.from({length:12},(_,j)=>others[(j+i)%2]);for(const j of cells.slice(0,count))layout[j]=target;
 return {i,layout,target,count};
});
const plural={estrella:'estrellas',cubo:'cubos',esfera:'esferas'};
export const ARENA_VISUAL_BANK=ARENA_VISUAL_LAYOUTS.map(({i,layout,target,count})=>({id:'arena-board-'+i,q:'¿Cuánt'+(target==='cubo'?'os':'as')+' '+plural[target]+' hay en el tablero?',o:[count,count-1,count+1,count+2].map(String),c:0,explanation:'Hay '+count+' '+plural[target]+'. Revisa los dos grupos de seis objetos.',topic:'visual',level:i<4?'easy':i<8?'normal':'hard',origin:'visual',family:'arena3d',img:'arcade/media/trivia-arena-board-'+i+'.webp',imgAlt:'Dos filas de seis objetos. Primera: '+layout.slice(0,6).join(', ')+'. Segunda: '+layout.slice(6).join(', ')+'.'}));
