// Original Spanish learning exercises; clues and sentence examples are authored for GameQuiz.
export const WORD_TYPES={syn:['Sinónimos','🔗'],ant:['Antónimos','↔'],meaning:['Significados','📚'],spelling:['Ortografía','✍'],build:['Arma la palabra','🔤'],chile:['Chile en palabras','🇨🇱']};
const rows={
syn:`En «la niña está alegre», alegre se parece a…|Contenta|Triste|Dormida|Asustada|Alegre y contenta expresan buen ánimo.
El atleta fue veloz. ¿Qué palabra conserva el sentido?|Rápido|Lento|Pesado|Débil|Veloz describe algo que se mueve rápido.
La tarea resultó sencilla. ¿Qué palabra equivale a sencilla?|Fácil|Difícil|Larga|Secreta|Sencilla y fácil indican poca dificultad.
El río está tranquilo. ¿Otra palabra para tranquilo?|Calmado|Ruidoso|Agitado|Profundo|Calmado indica ausencia de agitación.
Vamos a iniciar la clase. ¿Cómo más podemos decirlo?|Comenzar|Terminar|Repetir|Olvidar|Iniciar y comenzar se refieren al principio.
Debes observar la imagen. ¿Qué palabra es parecida?|Mirar|Escuchar|Oler|Tocar|En esta oración observar es mirar con atención.
La médica fue amable. ¿Qué palabra expresa una actitud similar?|Cordial|Hostil|Indiferente|Impaciente|Cordial y amable describen un trato agradable.
El recorrido fue breve. ¿Qué palabra conserva el sentido?|Corto|Eterno|Pesado|Ancho|Breve indica poca duración.
La mochila es ligera. ¿Qué palabra es equivalente aquí?|Liviana|Pesada|Enorme|Lejana|Ligera y liviana describen poco peso.
El explorador fue audaz. ¿Qué palabra se aproxima más?|Valiente|Cobarde|Distraído|Callado|Audaz se refiere a actuar con valor.
El cuento es gracioso. ¿Qué palabra mantiene el sentido?|Divertido|Aburrido|Trágico|Serio|Gracioso y divertido pueden provocar risa.
Fue una respuesta precisa. ¿Qué palabra la describe mejor?|Exacta|Confusa|Falsa|Extensa|Precisa y exacta indican poco margen de error.
El mensaje fue comprensible. ¿Qué palabra expresa una idea parecida?|Entendible|Confuso|Secreto|Incompleto|Comprensible y entendible indican que puede entenderse.
Vimos una casa enorme. ¿Qué palabra se aproxima?|Gigante|Pequeña|Nueva|Liviana|Enorme y gigante indican gran tamaño.
La ruta era segura. ¿Qué palabra mantiene la idea?|Confiable|Peligrosa|Oculta|Resbalosa|En este contexto una ruta confiable ofrece seguridad.
El niño se puso furioso. ¿Qué palabra mantiene el sentido?|Enfadado|Contento|Relajado|Distraído|Furioso y enfadado expresan enojo.
El regalo fue inesperado. ¿Qué palabra se aproxima?|Imprevisto|Acordado|Habitual|Planeado|Imprevisto indica que no se esperaba.
La tortuga avanzó despacio. ¿Qué palabra equivale?|Lentamente|Pronto|Firme|Junto|Despacio y lentamente indican baja velocidad.
La noticia fue cierta. ¿Qué palabra es equivalente?|Verdadera|Falsa|Antigua|Dudosa|Cierta significa que corresponde a la verdad.
El equipo colaboró. ¿Qué palabra mantiene el sentido?|Cooperó|Compitió|Rompió|Huyó|Colaborar y cooperar significan trabajar conjuntamente.
La atleta perseveró. ¿Qué palabra se acerca?|Persistió|Abandonó|Retrocedió|Descansó|Perseverar significa continuar pese a dificultades.
El mapa era nítido. ¿Qué palabra mantiene la idea?|Claro|Borroso|Lejano|Doblado|Nítido y claro describen una imagen bien definida.
La mesa estaba ordenada. ¿Cómo más podríamos describirla?|Organizada|Revuelta|Inclinada|Manchada|Ordenada y organizada describen elementos en su lugar.
El tren llegó puntual. ¿Qué expresión conserva el sentido?|A tiempo|Con retraso|Sin aviso|Por azar|Puntual significa llegar a la hora prevista.`,
ant:`¿Contrario de encender una lámpara?|Apagar|Prender|Iluminar|Brillar|Apagar es dejarla sin luz.
¿Contrario de una taza llena?|Vacía|Completa|Pesada|Redonda|Vacía indica que no tiene contenido.
¿Contrario de una puerta abierta?|Cerrada|Amplia|Alta|Nueva|Cerrada impide el paso por la abertura.
¿Contrario de comprar?|Vender|Pagar|Gastar|Elegir|Comprar y vender son acciones opuestas en una transacción.
¿Contrario de subir una escalera?|Bajar|Saltar|Caminar|Correr|Bajar significa ir hacia un nivel inferior.
¿Contrario de una respuesta verdadera?|Falsa|Cierta|Exacta|Correcta|Falsa significa que no es verdadera.
¿Contrario de una habitación ordenada?|Desordenada|Limpia|Cómoda|Amplia|Desordenada se refiere a falta de orden.
¿Contrario de una persona generosa?|Egoísta|Amable|Alegre|Paciente|Egoísta antepone su interés al de otros.
¿Contrario de avanzar?|Retroceder|Acelerar|Mover|Seguir|Retroceder significa ir hacia atrás.
¿Contrario de aumentar el volumen?|Disminuir|Subir|Encender|Cambiar|Disminuir equivale a reducir una cantidad.
¿Contrario de un alimento frío?|Caliente|Dulce|Salado|Blando|Caliente indica temperatura alta.
¿Contrario de una superficie áspera?|Suave|Dura|Gruesa|Ancha|Suave es una textura sin asperezas.
¿Contrario de recordar?|Olvidar|Pensar|Imaginar|Leer|Olvidar significa dejar de recordar.
¿Contrario de una respuesta correcta?|Incorrecta|Precisa|Breve|Posible|Incorrecta es una respuesta que no acierta.
¿Contrario de juntar dos piezas?|Separar|Unir|Ajustar|Pegar|Separar significa dejar algo apartado.
¿Contrario de un día soleado?|Nublado|Luminoso|Caluroso|Veraniego|Nublado describe un cielo cubierto de nubes.
¿Contrario de una población abundante?|Escasa|Grande|Rápida|Numerosa|Escasa indica poca cantidad.
¿Contrario de un sonido agudo?|Grave|Ruidoso|Alto|Fuerte|En frecuencia, grave y agudo son opuestos.
¿Contrario de un argumento coherente?|Incoherente|Claro|Sólido|Breve|Incoherente indica falta de relación lógica.
¿Contrario de un relato ficticio?|Real|Largo|Gracioso|Anónimo|En este contexto real se opone a inventado.
¿Contrario de una respuesta explícita?|Implícita|Directa|Completa|Correcta|Implícita se entiende sin expresarse directamente.
¿Contrario de una meta alcanzable?|Inalcanzable|Posible|Cercana|Sencilla|Inalcanzable significa que no puede alcanzarse.
¿Contrario de ser optimista?|Pesimista|Alegre|Curioso|Valiente|Pesimista tiende a esperar resultados desfavorables.
¿Contrario de una frase ambigua?|Inequívoca|Larga|Dudosa|Compleja|Inequívoca solo admite una interpretación relevante.`,
meaning:`Un refugio es…|Un lugar que protege|Una comida caliente|Un color oscuro|Un instrumento musical|Un refugio ofrece protección o abrigo.
¿Qué es una brújula?|Instrumento para orientarse|Instrumento para pesar|Objeto para medir lluvia|Juego de cartas|La brújula ayuda a conocer las direcciones.
¿Qué significa ser paciente?|Esperar con calma|Hablar muy rápido|Tener mucha fuerza|Despertar temprano|Paciencia implica tolerar la espera.
¿Qué significa compartir?|Dar parte a otras personas|Guardar todo|Romper objetos|Cambiar de ropa|Compartir es permitir participar o disfrutar algo.
¿Qué es un archipiélago?|Conjunto de islas|Cadena de montañas|Una ciudad grande|Un río muy largo|Un archipiélago está formado por varias islas.
¿Qué es una metáfora?|Comparación implícita|Una resta|Un sonido agudo|Un nombre propio|Una metáfora aplica un término a otro por semejanza.
¿Qué es una huella?|Marca dejada al pasar|Una planta acuática|Una comida|Una música|Una huella puede indicar el paso de una persona o animal.
¿Qué es un telescopio?|Instrumento para observar lejos|Instrumento para cocinar|Instrumento para dibujar|Instrumento para medir tiempo|Un telescopio ayuda a observar objetos distantes.
¿Qué significa prudente?|Actúa con cuidado|Actúa sin pensar|Siempre corre|Siempre canta|Ser prudente es proceder considerando riesgos.
¿Qué es un paisaje?|Vista de un lugar|Un número impar|Un idioma|Un utensilio|Un paisaje es la extensión de terreno que puede verse.
¿Qué significa proteger?|Defender del daño|Ocultar siempre|Empujar fuerte|Abrir una puerta|Proteger ayuda a evitar un daño.
¿Qué es un diccionario?|Libro de palabras y significados|Libro de mapas|Cuaderno de cuentas|Recetario|Un diccionario explica palabras.
¿Qué significa renovar?|Dar nueva forma o vigor|Eliminar sin más|Repetir idéntico|Ocultar una idea|Renovar es dar nueva vida o forma a algo existente.
¿Qué es un hábito?|Costumbre repetida|Un accidente|Un acertijo|Un animal|Un hábito es una conducta que se realiza con frecuencia.
¿Qué significa colaborar?|Trabajar con otros|Trabajar escondido|Salir corriendo|Guardar silencio|Colaborar implica aportar a un objetivo común.
¿Qué es un itinerario?|Plan de un recorrido|Una comida típica|Una prenda deportiva|Una piedra brillante|Un itinerario indica lugares y etapas de un viaje.
¿Qué significa escaso?|Que hay poco|Que hay mucho|Que brilla|Que pesa demasiado|Escaso significa insuficiente o de poca cantidad.
¿Qué es una hipótesis?|Explicación provisional que puede comprobarse|Una verdad imposible de revisar|Un dibujo decorativo|Una palabra sin sentido|Una hipótesis puede contrastarse con evidencia.
¿Qué significa deducir?|Inferir a partir de datos|Memorizar sin pensar|Escribir al revés|Elegir al azar|Deducir es llegar a una conclusión usando razones.
¿Qué es resiliencia?|Capacidad de recuperarse ante dificultades|Capacidad de volar|Capacidad de copiar textos|Capacidad de memorizar números|Resiliencia se relaciona con adaptarse y recuperarse.
¿Qué significa efímero?|Que dura poco|Que dura siempre|Que crece mucho|Que está lejos|Efímero indica duración breve.
¿Qué significa altruista?|Que procura el bienestar de otros|Que no comparte nada|Que nunca cambia|Que habla mucho|El altruismo considera a otras personas.
¿Qué es un prefijo?|Parte que se antepone a una palabra|Una letra final obligatoria|Un signo de suma|Un acento musical|Un prefijo modifica el sentido al inicio.
¿Qué significa interpretar?|Comprender o explicar un sentido|Repetir sin comprender|Medir peso|Dividir un número|Interpretar implica entender o dar significado.`,
spelling:`Completa: «Mi ___ tiene muchas hojas».|Árbol|Arbol|Árvol|Arvól|Árbol lleva tilde y b.
Completa: «El ___ me llevó a casa».|Camión|Camion|Camíon|Kamión|Camión es aguda terminada en n y lleva tilde.
Completa: «Compré un ___ para escribir».|Lápiz|Lapiz|Lápis|Lapís|Lápiz lleva tilde y termina en z.
Completa: «Abrí una ___ del libro».|Página|Pagina|Pájina|Paginá|Página es esdrújula y siempre lleva tilde.
Completa: «El ___ de la torta era dulce».|Relleno|Reyeno|Releno|Rrelleno|Relleno se escribe con ll y una r inicial.
Completa: «El ___ vuela alto».|Cóndor|Condor|Cóndór|Condór|Cóndor lleva tilde en la primera o.
Completa: «Había ___ en el bosque».|Hongos|Ongos|Hóngos|Honjos|Hongos comienza con h y no lleva tilde.
Completa: «Me puse una ___ para el frío».|Chaqueta|Chaketa|Chaquíta|Chaceta|Chaqueta se escribe con qu.
Completa: «La ___ cayó del cielo».|Lluvia|Yuvia|Luvia|Lluvía|Lluvia se escribe con ll y sin tilde.
Completa: «Me gusta la ___».|Música|Musica|Músika|Musíca|Música es esdrújula.
Completa: «Tomé un vaso de ___».|Agua|Agúa|Aguá|Ahgua|Agua no lleva tilde.
Completa: «El ___ resuelve dudas».|Diccionario|Dicionario|Dicsionario|Dizcionario|Diccionario contiene cc.
Completa: «Preparé una ___ para invitarte».|Invitación|Invitacion|Imbitación|Invitasión|Invitación se escribe con v, c y tilde.
Completa: «El niño ___ una bicicleta».|Tuvo|Tubo|Túvo|Tubó|Tuvo es una forma del verbo tener. Tubo es otro sustantivo.
Completa: «Espero que ___ comida».|Haya|Halla|Aya|Haiga|Haya corresponde al verbo haber.
Completa: «Ella ___ el tesoro».|Halló|Hayó|Aýó|Hállo|Halló es pasado de hallar, encontrar.
Completa: «___ llegado temprano».|Has|Haz|As|Hás|Has es una forma de haber; haz puede ser de hacer.
Completa: «___ la puerta, por favor».|Abre|Havre|Abvre|Ábre|Abre se escribe con b y no lleva tilde.
Completa: «El ___ tocó el piano».|Músico|Musico|Músiko|Musíco|Músico lleva tilde por ser esdrújula.
Completa: «Me encanta la ___ de viajar».|Sensación|Sensacion|Senzación|Sensasion|Sensación termina en ción y lleva tilde.
Completa: «El ómnibus ___ por la avenida».|Circuló|Sircúló|Circúlo|Sirculó|Circuló es aguda con vocal final.
Completa: «La niña dibujó un ___».|Girasol|Jirasol|Girásol|Girasól|Girasol va con g y sin tilde.
Completa: «Tocaron el ___ de la casa».|Timbre|Tinbre|Tímbre|Timvre|Antes de b se escribe m.
Completa: «En la estación hubo mucho ___».|Tránsito|Transito|Tranzito|Transíto|Tránsito es esdrújula y lleva tilde.`,
chile:`En Chile: «Mañana vuelvo a la pega». ¿A qué vuelve?|Al trabajo|Al estadio|A la playa|Al cerro|Pega alude al empleo o trabajo en lenguaje cotidiano.
En Chile: «La película estuvo fome». ¿Cómo estuvo?|Aburrida|Deliciosa|Rápida|Costosa|Fome se usa informalmente para algo que no entretiene.
En Chile: «Te llamo al tiro». ¿Cuándo llamará?|Enseguida|La próxima semana|Al mediodía|El próximo año|Al tiro indica una acción que se hará sin esperar.
En Chile: «Prende la ampolleta». ¿Qué debes encender?|La bombilla|La radio|El horno|El computador|En ese uso, ampolleta es el foco que da luz.
En Chile: «Leche condensada y manjar». ¿Qué es manjar aquí?|Dulce de leche|Jugo de manzana|Harina de maíz|Salsa de tomate|Manjar suele nombrar el dulce de leche.
En Chile: «La guagua duerme». ¿Quién duerme?|Un bebé|Un perro|Una tortuga|Un loro|Guagua se usa cotidianamente para un bebé.
En Chile: «Voy a comprar choclo». ¿Qué comprará?|Maíz|Arroz|Limones|Zanahorias|Choclo nombra la mazorca o el maíz tierno.
En Chile: «Pan con palta». ¿Qué fruta llevará el pan?|Aguacate|Naranja|Cereza|Manzana|Palta es un nombre del aguacate en varios países.
En Chile: «Haremos porotos con riendas». ¿Qué son los porotos?|Frijoles|Arvejas|Tallarines|Tomates|Poroto es el nombre común de una legumbre, el frijol.
En Chile: «Adoptamos un quiltro». ¿Qué adoptaron?|Un perro mestizo|Un gato montés|Una paloma|Un conejo|Quiltro se usa para el perro sin raza definida.
En Chile: «Pon un pichintún de sal». ¿Cuánta sal?|Una pizca|Un saco|Un kilo|Un plato lleno|Pichintún indica una cantidad muy pequeña.
En Chile: «Un copihue floreció». ¿Qué es?|Una flor típica chilena|Un pescado|Un árbol frutal|Un instrumento|El copihue es una trepadora con flores acampanadas.
En Chile: «No cuentes esa copucha». ¿Qué no debe contar?|Un chisme|Una receta|Una canción|Un chiste matemático|Copucha nombra un rumor o chisme.
En Chile: «Le hicieron un chape en el pelo». ¿Qué le hicieron?|Una trenza|Un sombrero|Un mechón teñido|Un corte de uñas|En este contexto chape significa trenza de cabello.
En Chile: «Mide con la huincha». ¿Con qué debe medir?|Con una cinta métrica|Con una cuchara|Con una escoba|Con un reloj|Huincha puede nombrar una cinta; aquí sirve para medir.
En Chile: «Me duele la guata». ¿Qué parte le duele?|El vientre|La rodilla|La frente|El hombro|Guata es una forma coloquial de nombrar la barriga.
En Chile: «El trutro de pollo». ¿Qué parte es?|Una pieza de la pata|El pico|Una pluma|El cuello|Trutro se usa para el muslo o piezas de la pata del pollo.
En Chile: «Llegó con su polola». ¿Con quién llegó?|Con su pareja|Con su profesora|Con su prima|Con su vecina|Polola se usa para una pareja sentimental.
En Chile: «¡Qué bacán tu dibujo!». ¿Qué expresa?|Aprobación|Prohibición|Enojo|Desinterés|Bacán es una expresión informal de entusiasmo o aprobación.
En Chile: «Helado de frutilla». ¿Qué fruta es?|Fresa|Durazno|Kiwi|Melón|Frutilla es el nombre habitual de la fresa en Chile.
En Chile: «Me dieron una yapa». ¿Qué recibió?|Algo extra de regalo|Un mensaje urgente|Un castigo|Un examen|Yapa se refiere a una añadidura, a menudo gratuita.
En Chile: «Una humita con tomate». ¿Qué contiene al centro?|Una preparación de choclo|Una tortilla de huevo|Una masa de arroz|Un relleno de fideos|La humita se prepara con maíz molido y hojas.
En Chile: «Organizaron un mingaco». ¿Qué organizaron?|Trabajo comunitario|Una carrera de autos|Un partido de tenis|Una función de cine|Mingaco alude al trabajo colectivo que ayuda a alguien.
En Chile: «La marcha blanca de una aplicación». ¿Qué quiere decir?|Un período de prueba|Un evento de invierno|Una pintura nueva|Una carrera de bicicletas|Marcha blanca nombra una etapa para probar un servicio o sistema.`
};
const build=`Animal que maúlla|GATO|El gato es un felino doméstico.
Persona pequeña en la infancia|NIÑO|Niño se escribe con ñ, una letra propia del alfabeto español.
Lugar con muchos árboles|BOSQUE|Bosque nombra un espacio dominado por árboles.
Fruta amarilla y alargada|PLÁTANO|Plátano lleva tilde por ser esdrújula.
Instrumento que indica la hora|RELOJ|Reloj es aguda terminada en j y no lleva tilde.
Mamífero marino que salta|DELFÍN|Delfín lleva tilde en la i.
Estrella que ilumina la Tierra|SOL|Sol es monosílaba y no lleva tilde.
Prenda con mangas para el frío|ABRIGO|Abrigo comienza con a y se escribe con b.
Lugar para cruzar sobre un río|PUENTE|Puente se escribe con ue.
Recipiente para beber agua|VASO|Vaso se escribe con v.
Animal de largo cuello|JIRAFA|Jirafa se escribe con j.
Pieza de escritura con mina|LÁPIZ|Lápiz lleva tilde y termina en z.
Elevación natural del terreno que puede ser muy alta|MONTAÑA|Montaña contiene ñ y no lleva tilde.
Instrumento musical que normalmente tiene seis cuerdas|GUITARRA|Guitarra lleva gu para el sonido de g y rr.
Ser pequeño de un cuento que usa magia|HADA|Hada comienza con h.
Parte de una planta que suele ser verde|HOJA|Hoja comienza con h y termina en ja.
Animal marino con ocho brazos|PULPO|Pulpo contiene dos sílabas.
Aparato que da luz portátil|LINTERNA|Linterna tiene ocho letras.
Flor cuyo nombre contiene «gira» y «sol»|GIRASOL|Girasol se escribe sin tilde.
Ave grande de los Andes, presente en Chile|CÓNDOR|Cóndor lleva tilde en la primera o.
Cubierta que te protege de la lluvia|PARAGUAS|Paraguas tiene ocho letras.
Figura llena de sorpresas en una fiesta|PIÑATA|Piñata contiene ñ y tres sílabas.
Agua que cae de una nube|LLUVIA|Lluvia comienza con ll.
Parte de la semana que viene después del viernes|SÁBADO|Sábado es esdrújula y siempre lleva tilde.`;
const levels=i=>i<8?1:i<16?2:3;
export const WORD_CARDS=[...Object.entries(rows).flatMap(([type,text])=>text.split('\n').map((line,i)=>{const [prompt,answer,...rest]=line.split('|'),why=rest.pop();return {id:type+(i+1),type,prompt,answer,options:[answer,...rest],why,level:levels(i)}})),...build.split('\n').map((line,i)=>{const [prompt,answer,why]=line.split('|');return {id:'build'+(i+1),type:'build',prompt,answer,why,level:levels(i)}})];
