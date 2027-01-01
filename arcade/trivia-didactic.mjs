// Original educational cards. Stable, broadly taught facts and unambiguous
// arithmetic/grammar. No song lyrics, no current affairs or unlicensed art.
const rows=[];
function add(topic,level,text){for(const line of text.trim().split('\n')){if(!line.trim())continue;const [q,correct,a,b,c,why]=line.split('|').map(s=>s.trim());const o=[correct,a,b,c];if(!q||!why||o.some(x=>!x)||new Set(o).size!==4)throw Error('Ficha incompleta: '+q);rows.push({q,o,c:0,explanation:why,topic,level,origin:'didactic'})}}
add('naturaleza','easy',`
¿Qué animal es un mamífero marino?|Delfín|Tiburón|Pulpo|Atún|Los delfines respiran aire por pulmones y amamantan a sus crías.
¿Qué parte de una planta absorbe principalmente agua del suelo?|Raíz|Pétalo|Fruto|Flor|Las raíces sujetan la planta y absorben agua y minerales.
¿Qué animal pasa por una etapa de oruga?|Una mariposa|Un pez|Una rana|Un caracol|La metamorfosis lleva a la oruga a convertirse en mariposa.
¿Qué insecto produce miel?|Abeja|Mosca|Hormiga|Mariposa|Las abejas recolectan néctar y elaboran miel.
¿Qué animal respira bajo el agua mediante branquias?|Salmón|Delfín|Ballena|Foca|Los peces usan branquias para extraer oxígeno disuelto.
¿Cuál de estos animales pone huevos?|Gallina|Perro|Vaca|Caballo|Las aves ponen huevos.
¿Qué parte de una planta suele recibir luz para realizar fotosíntesis?|Hoja|Raíz|Semilla enterrada|Tronco bajo tierra|Las hojas contienen clorofila, que aprovecha la luz solar.
¿En qué se convierten muchos renacuajos al crecer?|Ranas|Arañas|Lagartos|Tortugas|El renacuajo desarrolla patas y cambia su respiración.
¿Qué animal es conocido por tener ocho patas?|Araña|Abeja|Mariposa|Hormiga|Las arañas son arácnidos, no insectos.
¿Qué material cubre el cuerpo de la mayoría de las aves?|Plumas|Escamas de pez|Pelo|Caparazón|Las plumas sirven para aislar, exhibirse y, en muchas aves, volar.
¿Qué tipo de animal es una ballena?|Mamífero|Pez|Reptil|Anfibio|Aunque vive en el mar, respira aire y alimenta a sus crías con leche.
¿En qué hábitat natural vive un cactus adaptado a la sequía?|Desierto|Fondo oceánico|Glaciar|Arrecife|Muchos cactus almacenan agua y toleran climas áridos.
¿Qué animal construye presas con ramas en ríos?|Castor|Pingüino|Cangrejo|Flamenco|Los castores modifican el cauce al construir sus presas.
¿Qué necesita una semilla para comenzar a germinar, entre otras condiciones?|Agua|Sal pura|Arena siempre seca|Hielo|La germinación exige humedad y condiciones adecuadas de temperatura.
¿Qué animal tiene caparazón óseo que protege gran parte de su cuerpo?|Tortuga|Conejo|Delfín|Zorro|El caparazón forma parte del esqueleto de la tortuga.
`);
add('ciencia','easy',`
¿Qué estado del agua corresponde al hielo?|Sólido|Líquido|Gaseoso|Plasma|El agua congelada tiene un estado sólido.
¿Qué gas usan las personas al respirar para obtener energía?|Oxígeno|Helio|Neón|Argón|El oxígeno interviene en la respiración celular.
¿Qué fuerza hace caer una manzana hacia el suelo?|Gravedad|Magnetismo|Fricción|Electricidad estática|La gravedad atrae los cuerpos hacia la Tierra.
¿Cuál es la estrella más cercana a la Tierra?|El Sol|Sirio|Vega|Polaris|El Sol es la estrella de nuestro sistema planetario.
¿Qué instrumento mide la temperatura?|Termómetro|Regla|Cronómetro|Brújula|El termómetro mide la temperatura.
¿Qué aparato sirve para observar objetos muy pequeños?|Microscopio|Telescopio|Barómetro|Prismáticos|El microscopio amplía imágenes diminutas.
¿Qué planeta habitamos?|Tierra|Venus|Júpiter|Marte|La Tierra es nuestro planeta.
¿Qué nombre recibe el paso del agua líquida a vapor?|Evaporación|Congelación|Fusión inversa|Solidificación|En la evaporación, moléculas del líquido pasan al estado gaseoso.
¿Qué órgano impulsa la sangre por el cuerpo?|Corazón|Estómago|Pulmón|Hígado|El corazón bombea sangre al sistema circulatorio.
¿Qué sentido permite percibir los sonidos?|Oído|Vista|Gusto|Olfato|El oído transforma vibraciones sonoras en señales nerviosas.
¿Qué fuente natural aporta luz y calor a la Tierra?|Sol|Luna|Nubes|Montañas|La energía solar calienta e ilumina nuestro planeta.
¿Qué sucede con el hielo al calentarse lo suficiente?|Se derrite|Se convierte en arena|Emite luz propia|Se vuelve hierro|La fusión transforma el sólido en líquido.
¿Qué material suele atraer un imán común?|Hierro|Vidrio|Madera|Papel|Los imanes atraen materiales ferromagnéticos como el hierro.
¿Qué objeto se usa para orientarse señalando el norte magnético?|Brújula|Termómetro|Reloj de arena|Balanza|La aguja de la brújula se alinea con el campo magnético terrestre.
¿Qué unidad se usa normalmente para medir longitudes pequeñas como un lápiz?|Centímetro|Litro|Kilogramo|Segundo|El centímetro equivale a una centésima de metro.
`);
add('geografia','easy',`
¿En qué continente está Chile?|América|Europa|África|Oceanía|Chile se encuentra en Sudamérica.
¿Qué país tiene como capital Buenos Aires?|Argentina|Chile|Perú|Uruguay|Buenos Aires es la capital de Argentina.
¿Qué país tiene como capital Santiago?|Chile|Colombia|Ecuador|México|Santiago es la capital de Chile.
¿Qué océano se encuentra al oeste de Chile continental?|Pacífico|Atlántico|Índico|Ártico|El Pacífico baña la costa occidental de Sudamérica.
¿En qué continente se encuentra Egipto principalmente?|África|Asia exclusivamente|América|Oceanía|La mayor parte de Egipto está en el noreste de África.
¿Qué país tiene como capital París?|Francia|Italia|España|Portugal|París es la capital francesa.
¿Qué capital se encuentra en Japón?|Tokio|Pekín|Seúl|Bangkok|Tokio es la capital japonesa.
¿Qué país tiene como capital Roma?|Italia|Grecia|Francia|Alemania|Roma es la capital de Italia.
¿Qué gran cordillera recorre el oeste de Sudamérica?|Andes|Alpes|Himalaya|Pirineos|Los Andes se extienden por varios países sudamericanos.
¿Qué línea imaginaria divide la Tierra en hemisferios norte y sur?|Ecuador|Meridiano de Greenwich|Trópico de Capricornio|Círculo polar ártico|El ecuador está a latitud cero.
¿Qué continente rodea el Polo Sur?|Antártida|Europa|África|Asia|La Antártida ocupa las latitudes más australes.
¿Qué mar separa gran parte del sur de Europa del norte de África?|Mediterráneo|Caribe|Báltico|Mar de Japón|El Mediterráneo comunica con el Atlántico por el estrecho de Gibraltar.
¿Qué país tiene como capital Lima?|Perú|Bolivia|Chile|Paraguay|Lima es la capital peruana.
¿Qué país tiene como capital Bogotá?|Colombia|Venezuela|Uruguay|Ecuador|Bogotá es la capital de Colombia.
¿Qué medida se usa para indicar qué tan al norte o sur está un lugar?|Latitud|Longitud|Peso|Altitud exclusivamente|La latitud mide el ángulo respecto del ecuador.
`);
add('lenguaje','easy',`
¿Qué palabra es un sustantivo?|Mesa|Correr|Rápidamente|Azul|Los sustantivos nombran seres, objetos o ideas.
¿Qué signo se usa al finalizar una pregunta directa en español?|?|!|,|;|Las interrogaciones directas se cierran con el signo de interrogación.
¿Cuál de estas palabras es un verbo?|Leer|Libro|Mesa|Rojo|Leer expresa una acción.
¿Qué palabra significa lo contrario de «alto»?|Bajo|Grande|Fuerte|Ancho|Alto y bajo son antónimos.
¿Qué palabra es sinónimo de «contento»?|Feliz|Triste|Pesado|Lento|Los sinónimos expresan significados próximos.
¿Qué frase está en pasado?|Ayer jugué|Mañana jugaré|Ahora juego|Pronto jugaré|El pretérito expresa una acción anterior.
¿Qué número de letras tiene el abecedario español actual?|27|25|26|28|El alfabeto español incluye la ñ.
¿Qué palabra está escrita con una tilde?|Árbol|Casa|Mesa|Jardines|Árbol es una palabra llana que termina en consonante distinta de n o s.
¿Qué es un adjetivo en «perro pequeño»?|Pequeño|Perro|En|Y|Pequeño expresa una característica del perro.
¿Cuál es el plural de «flor»?|Flores|Flors|Florís|Floras|Las palabras terminadas en consonante suelen formar plural con -es.
¿Qué signo se utiliza para separar elementos de una enumeración?|Coma|Interrogación|Paréntesis exclusivamente|Guion largo exclusivamente|La coma separa muchos elementos de una enumeración.
¿Qué pronombre se refiere a la persona que habla?|Yo|Tú|Él|Ellos|Yo identifica a la primera persona del singular.
¿Qué palabra es un diminutivo de «casa»?|Casita|Casota|Casas|Caserío|El diminutivo puede expresar tamaño pequeño o cariño.
¿Qué palabra es un adverbio de tiempo?|Hoy|Mesa|Bonito|Correr|Hoy indica cuándo ocurre algo.
¿Cuál es la forma correcta del plural de «luz»?|Luces|Luzes|Luzs|Luceses|Las palabras que terminan en z cambian z por c antes de -es.
`);
add('ciencia','normal',`
¿Qué parte de una célula eucariota contiene la mayor parte del ADN?|Núcleo|Membrana plasmática|Ribosoma|Pared celular|El núcleo alberga los cromosomas en las células eucariotas.
¿Qué nombre recibe la transformación del vapor de agua en gotas líquidas?|Condensación|Evaporación|Sublimación|Fusión|La condensación sucede cuando el vapor pierde energía y pasa al estado líquido.
¿Qué órgano produce insulina?|Páncreas|Corazón|Pulmón|Bazo|Las células beta del páncreas producen insulina.
¿Qué partículas forman el núcleo atómico, normalmente?|Protones y neutrones|Electrones y fotones|Electrones únicamente|Moléculas|Los núcleos atómicos contienen protones y, salvo el hidrógeno más común, neutrones.
¿Qué unidad mide la fuerza en el Sistema Internacional?|Newton|Joule|Watt|Voltio|El newton es la unidad de fuerza.
¿Qué fenómeno explica el cambio de dirección de la luz al pasar del aire al agua?|Refracción|Evaporación|Oxidación|Conducción eléctrica|La luz cambia de velocidad y dirección al pasar entre medios.
¿Qué planeta tarda más tiempo en dar una vuelta al Sol entre estos?|Neptuno|Mercurio|Venus|Tierra|Neptuno, más lejano, tarda unos 165 años terrestres.
¿Qué sistema del cuerpo transporta sangre y nutrientes?|Circulatorio|Digestivo exclusivamente|Esquelético|Tegumentario|El corazón y los vasos sanguíneos forman el sistema circulatorio.
¿Qué tipo de energía tiene un objeto por estar en movimiento?|Cinética|Química exclusivamente|Nuclear exclusivamente|Elástica exclusivamente|La energía cinética depende de masa y velocidad.
¿Qué instrumento registra el movimiento del suelo durante un sismo?|Sismógrafo|Microscopio|Anemómetro|Higrómetro|El sismógrafo registra ondas sísmicas.
`);
add('naturaleza','normal',`
¿Cómo se llama el conjunto formado por seres vivos y el ambiente donde interactúan?|Ecosistema|Molécula|Órgano|Planeta exclusivamente|Un ecosistema incluye organismos y factores físicos.
¿Qué función tienen principalmente los hongos descomponedores?|Reciclar materia orgánica|Producir luz solar|Formar rocas volcánicas|Evitar toda fermentación|Descomponen restos y devuelven nutrientes al ambiente.
¿Qué término se usa para un animal que come plantas y animales?|Omnívoro|Herbívoro|Carnívoro estricto|Autótrofo|El omnívoro consume alimentos de origen vegetal y animal.
¿Qué tipo de organismo produce su alimento usando energía solar en muchos ecosistemas?|Productor|Descomponedor|Consumidor terciario|Parásito exclusivamente|Los productores captan energía, generalmente mediante fotosíntesis.
¿Qué proceso permite a peces y mamíferos obtener energía de nutrientes en sus células?|Respiración celular|Fusión nuclear|Condensación|Cristalización|La respiración celular transforma nutrientes en energía utilizable por las células.
¿Qué grupo de vertebrados suele tener piel húmeda y metamorfosis?|Anfibios|Aves|Mamíferos|Peces óseos exclusivamente|Muchos anfibios se desarrollan en agua y viven parte de su vida en tierra.
¿Qué relación ecológica beneficia a ambas especies participantes?|Mutualismo|Depredación|Parasitismo|Competencia exclusiva|En el mutualismo ambas especies obtienen algún beneficio.
¿Qué proceso mueve agua desde plantas hacia la atmósfera?|Transpiración|Sedimentación|Solidificación|Magnetización|Las plantas liberan vapor de agua, principalmente por estomas.
`);
add('geografia','normal',`
¿Qué país limita al sur con Chile y al norte con Ecuador?|Perú|Argentina|Brasil|Paraguay|Perú comparte fronteras terrestres con Chile y Ecuador.
¿De qué país es capital Wellington?|Nueva Zelanda|Australia|Canadá|Islandia|Wellington es la capital de Nueva Zelanda.
¿Qué capital de Brasil fue fundada para reemplazar a Río de Janeiro como sede del gobierno?|Brasilia|São Paulo|Salvador|Recife|Brasilia fue inaugurada como capital en 1960.
¿Qué cordillera separa tradicionalmente parte de Europa y Asia?|Urales|Andes|Apeninos|Pirineos|Los Urales se consideran parte del límite convencional entre Europa y Asia.
¿Qué estrecho separa la península ibérica del norte de África?|Gibraltar|Bering|Magallanes|Dover|El estrecho de Gibraltar conecta el Mediterráneo y el Atlántico.
¿Qué país tiene como capital Ottawa?|Canadá|Estados Unidos|Australia|Nueva Zelanda|Ottawa es la capital canadiense.
¿Qué río atraviesa la ciudad de Londres?|Támesis|Sena|Danubio|Rin|El Támesis recorre Londres.
¿Qué continente contiene el desierto del Sahara?|África|América|Europa|Oceanía|El Sahara se extiende por el norte de África.
`);
add('lenguaje','normal',`
¿Qué palabra contiene un hiato?|País|Tierra|Cielo|Puerta|Pa-ís separa sus vocales en sílabas distintas.
¿Qué recurso compara dos elementos usando «como»?|Símil|Hipérbole|Onomatopeya|Anáfora|El símil establece una comparación explícita.
¿Qué nombre recibe la repetición de un sonido de manera imitativa, como «tic-tac»?|Onomatopeya|Metáfora|Epíteto|Hipérbaton|La onomatopeya imita sonidos de la realidad.
¿Qué función cumple «pero» en «quise salir, pero llovía»?|Conjunción adversativa|Pronombre personal|Adjetivo|Sustantivo|Pero introduce una oposición o contraste.
¿Qué palabra lleva prefijo de negación?|Imposible|Posible|Montaña|Escribir|El prefijo im- expresa negación en imposible.
¿Qué tipo de palabra es «rápidamente»?|Adverbio|Sustantivo|Artículo|Preposición|Rápidamente modifica la manera en que ocurre una acción.
¿Qué texto suele contar hechos organizados en una historia?|Narrativo|Instructivo exclusivamente|Lista de compras|Diccionario exclusivamente|Los textos narrativos presentan acontecimientos y personajes.
¿Qué es el sujeto en «Los niños leen un cuento»?|Los niños|Leen|Un cuento|Cuento|Los niños realizan la acción del verbo leer.
`);
add('ciencia','hard',`
¿Qué unidad del SI mide la cantidad de sustancia?|Mol|Kelvin|Candela|Pascal|El mol cuantifica entidades elementales según la constante de Avogadro.
¿Qué ley establece que, a temperatura constante, la presión de un gas ideal aumenta al reducir su volumen?|Ley de Boyle|Ley de Ohm|Ley de Hooke|Ley de Coulomb|Para una cantidad fija de gas a temperatura constante, presión y volumen son inversamente proporcionales.
¿Qué estructuras celulares suelen traducir ARN mensajero en proteínas?|Ribosomas|Lisosomas|Membranas nucleares|Vacuolas exclusivamente|Los ribosomas ensamblan cadenas de aminoácidos siguiendo el ARN mensajero.
¿Qué cantidad física define el trabajo por unidad de tiempo?|Potencia|Fuerza|Presión|Densidad|La potencia mide la rapidez con que se realiza trabajo o se transfiere energía.
¿Qué principio establece que la masa total se conserva en una reacción química cerrada ordinaria?|Conservación de masa|Expansión térmica|Refracción|Capilaridad|En una reacción química cerrada se conserva la masa total de reactivos y productos.
¿Qué unidad del SI mide resistencia eléctrica?|Ohmio|Amperio|Culombio|Tesla|El ohmio relaciona diferencia de potencial y corriente según la ley de Ohm.
`);
// Explicit mathematical families are algorithmically verified, all fresh facts.
const addMath=(q,a,opts,why,level='easy')=>rows.push({q,o:[String(a),...opts.map(String)],c:0,explanation:why,topic:'matematicas',level,origin:'didactic'});
for(let i=1;i<=24;i++){const a=12+i,b=2+i%8,x=a+b;addMath(`¿Cuánto es ${a} + ${b}?`,x,[x-2,x+1,x+3],`${a} más ${b} es ${x}.`)}
for(let i=2;i<=18;i++){const a=3+i%8,b=2+i%9,x=a*b;addMath(`¿Cuánto es ${a} × ${b}?`,x,[x+a,x-1,x+b],`${a} grupos de ${b} suman ${x}.`,'normal')}
for(let i=1;i<=12;i++){const a=10+i,b=5*i;addMath(`¿Cuánto es el 50% de ${2*(a+b)}?`,a+b,[a+b-1,a+b+5,2*(a+b)],`El 50% equivale a la mitad.`,'normal')}
for(let i=1;i<=12;i++){const a=2+i,x=a*a;addMath(`¿Cuál es el cuadrado de ${a}?`,x,[x-1,x+a,x+2*a],`Multiplica ${a} por sí mismo: ${a} × ${a} = ${x}.`,'hard')}
export const TRIVIA_DIDACTIC=rows;
