"""Extend the original Chile word-cross journey, preserving all prior level IDs and answers.
All original clues are handwritten and definitions are intentionally stable rather than current statistics.
"""
import json
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'data'/'cruci-chile.json'
data=json.loads(p.read_text())
new=[
("ANDES","Entre montañas","Cordillera","easy",[
 ("CASCADA","Caída natural de agua desde una altura."),
 ("CANTERA","Lugar donde se extraen piedras para construir."),
 ("SENDERO","Camino angosto que se recorre a pie."),
 ("CUMBRE","Parte más alta de una montaña."),
 ("DESFILADERO","Paso estrecho entre montañas o paredes rocosas.")]),
("DESIERTO","Sol y arena","Norte","normal",[
 ("OASIS","Lugar con agua y vegetación en medio de un desierto."),
 ("DROMEDARIO","Animal similar al camello que tiene una sola joroba."),
 ("SALAR","Extensión de terreno cubierta por sales minerales."),
 ("BRUJULA","Instrumento cuya aguja indica la dirección norte magnético."),
 ("CELESTE","Color azul claro que solemos asociar con el cielo."),
 ("ROCIO","Gotitas de agua que se condensan sobre las plantas al amanecer."),
 ("RELOJDESOL","Instrumento que indica la hora mediante la sombra que proyecta la luz solar, escrito sin espacios."),
 ("HORIZONTE","Línea aparente donde parecen juntarse cielo y tierra.")]),
("PINGUINO","Vecinos del Pacífico","Costa","normal",[
 ("ACANTILADO","Costa alta que termina en una pared casi vertical frente al mar."),
 ("PERISCOPIO","Instrumento que permite observar por encima de un obstáculo mediante óptica."),
 ("BOQUERON","Pez pequeño conocido también como anchoa."),
 ("GAVIOTA","Ave marina de patas palmeadas que vemos cerca de puertos y playas."),
 ("BUCEO","Acción de sumergirse en el agua."),
 ("TIMON","Pieza con la que se dirige una embarcación."),
 ("LINTERNA","Objeto portátil que ilumina con pilas o una batería."),
 ("CARACOL","Molusco de concha enrollada; también existen especies marinas.")]),
("LAGUNA","A orillas del agua","Lagos","easy",[
 ("LIBELULA","Insecto volador de cuerpo alargado y dos pares de alas."),
 ("CANOA","Embarcación pequeña que suele impulsarse con remos o palas."),
 ("GARZA","Ave zancuda de cuello y patas largas que suele pescar en aguas poco profundas."),
 ("JUNCAL","Lugar poblado de juncos."),
 ("NATACION","Actividad o deporte que consiste en desplazarse nadando."),
 ("BALSA","Embarcación de fondo plano, que puede construirse con troncos unidos.")]),
("ARAUCARIA","Bosques del sur","Bosque","normal",[
 ("AVELLANA","Fruto seco de cáscara dura que produce el avellano."),
 ("RAIZ","Parte de la planta que normalmente crece bajo tierra y absorbe agua."),
 ("RAMAJE","Conjunto de ramas de un árbol."),
 ("MUSGO","Planta diminuta que forma tapices verdes en sitios húmedos."),
 ("CORTEZA","Capa exterior que recubre el tronco de un árbol."),
 ("PINO","Árbol de hojas aciculares y conos llamados piñas."),
 ("TREBOL","Planta cuyas hojas suelen agruparse de tres en tres."),
 ("RIEGO","Acción de proporcionar agua a un cultivo."),
 ("SEMILLA","Parte de la planta capaz de originar otra planta.")]),
("LENGA","Exploradores patagónicos","Patagonia","normal",[
 ("LADERA","Costado inclinado de una montaña."),
 ("VENTISCA","Tormenta de nieve acompañada de viento fuerte."),
 ("ABRIGO","Prenda exterior que protege del frío."),
 ("REFUGIO","Lugar que da protección frente al clima o al peligro."),
 ("HUELLA","Marca que deja un pie o una pata sobre el suelo.")]),
("FIORDO","Canales australes","Patagonia","hard",[
 ("FARO","Torre con una luz que orienta a las embarcaciones."),
 ("ISLOTE","Isla muy pequeña."),
 ("DIQUE","Muro que contiene el agua o protege una zona de la inundación."),
 ("ESTRECHO","Paso angosto de agua entre dos tierras."),
 ("MAREA","Ascenso y descenso periódico del nivel del mar."),
 ("REMOLINO","Movimiento giratorio de agua o aire.")]),
("NIEVE","Invierno blanco","Cordillera","easy",[
 ("TRINEO","Vehículo que se desliza sobre la nieve mediante patines."),
 ("ESQUI","Cada una de las tablas largas que se usan para deslizarse sobre nieve."),
 ("CHOCOLATE","Alimento preparado a partir del cacao, también se bebe caliente."),
 ("GUANTE","Prenda que cubre la mano y suele proteger del frío."),
 ("VIENTO","Movimiento del aire que puede sentirse en la cara.")]),
("PUERTO","Muelles y caletas","Costa","normal",[
 ("PUENTE","Construcción para cruzar de un lado a otro sobre un río o camino."),
 ("BUQUE","Embarcación de gran tamaño."),
 ("BODEGA","Espacio destinado a guardar mercancías, también dentro de un barco."),
 ("REMO","Pala larga que sirve para impulsar una embarcación con los brazos."),
 ("BITACORA","Cuaderno donde se anotan sucesos de un viaje."),
 ("MUELLE","Estructura a orillas del agua donde atracan embarcaciones.")]),
("METRO","Un viaje por la ciudad","Ciudad","easy",[
 ("MAQUINISTA","Persona que conduce un tren o locomotora."),
 ("ANDEN","Plataforma donde se espera un tren."),
 ("BOLETO","Ticket o billete que permite realizar un viaje."),
 ("TORNIQUETE","Barrera que gira y permite pasar a las personas de una en una."),
 ("TRANSBORDO","Cambio de un medio de transporte o línea a otro durante un trayecto.")]),
("TALLER","Manos a la obra","Oficios","normal",[
 ("MARTILLO","Herramienta con mango y cabeza para golpear clavos."),
 ("ALICATE","Herramienta de dos brazos que sirve para sujetar o cortar."),
 ("LLAVE","Herramienta que gira tuercas; también abre cerraduras."),
 ("LIMA","Herramienta abrasiva con la que se desgastan bordes de metal o madera."),
 ("ESCUADRA","Instrumento triangular empleado para trazar ángulos rectos."),
 ("TORNILLO","Pieza metálica con rosca que sirve para fijar objetos.")]),
("BARRIO","La vida de alrededor","Ciudad","easy",[
 ("BASURERO","Recipiente en el que se depositan los residuos sólidos."),
 ("PANADERIA","Local donde se elabora o vende pan."),
 ("VEREDA","Parte de la calle destinada a circular a pie."),
 ("CRUCE","Lugar donde se intersectan dos caminos o calles."),
 ("SEMAFORO","Dispositivo con luces de colores que regula el tránsito."),
 ("VECINO","Persona que vive cerca de otra.")]),
("CANCHA","Equipo en juego","Deporte","easy",[
 ("ARCO","En fútbol, estructura con postes y travesaño donde se anotan goles."),
 ("BALON","Pelota inflada que se usa en distintos deportes."),
 ("ENTRENADOR","Persona que dirige los entrenamientos de un equipo deportivo."),
 ("CAPITAN","Jugador que representa a su equipo ante el árbitro."),
 ("HINCHA","Persona que apoya con entusiasmo a un equipo deportivo."),
 ("ARBITRO","Persona encargada de hacer cumplir las reglas de un partido.")]),
("BIBLIOTECA","Historias de papel","Lectura","normal",[
 ("LIBRO","Conjunto de hojas encuadernadas que contienen texto o ilustraciones."),
 ("TINTA","Líquido que se emplea para escribir o imprimir."),
 ("FABULA","Relato breve que suele terminar en una enseñanza moral."),
 ("LECTOR","Persona que lee."),
 ("INDICE","Lista ordenada de los temas o capítulos de una obra."),
 ("NOVELA","Obra narrativa extensa de ficción."),
 ("TITULO","Nombre que identifica una obra escrita."),
 ("DICCIONARIO","Obra que recoge palabras y explica sus significados."),
 ("ENCICLOPEDIA","Obra de consulta que reúne conocimientos sobre distintos temas."),
 ("PAGINA","Cada una de las caras de una hoja de un libro.")]),
("COCINA","Una receta de casa","Sabores","easy",[
 ("CUCHARA","Utensilio cóncavo para llevar líquidos o alimentos a la boca."),
 ("OLLA","Recipiente profundo donde se cuecen alimentos."),
 ("CUCHILLO","Utensilio de hoja afilada que sirve para cortar."),
 ("SARTEN","Recipiente con mango, normalmente poco profundo, usado para freír."),
 ("HORNO","Aparato cerrado donde se cocina con calor."),
 ("BATIDOR","Utensilio con varillas que mezcla ingredientes.")]),
("TEATRO","Se abre el telón","Artes","normal",[
 ("TELON","Cortina que oculta o descubre el escenario."),
 ("ESCENA","Parte de una obra dramática que ocurre en un mismo lugar o momento."),
 ("ACTOR","Persona que interpreta un personaje."),
 ("ESTRENO","Primera presentación pública de una obra o película."),
 ("DIRECTOR","Persona que coordina el trabajo artístico de una puesta en escena."),
 ("VESTUARIO","Conjunto de prendas utilizadas por los intérpretes.")]),
("MAPA","Trazando caminos","Viajes","easy",[
 ("MOJON","Señal fija que marca una frontera o distancia."),
 ("RUTA","Camino o recorrido para ir de un lugar a otro."),
 ("PLANICIE","Extensión de terreno llano."),
 ("ESCALA","Relación entre la distancia representada en un mapa y la distancia real.")]),
("PARQUE","Aire libre","Naturaleza","easy",[
 ("PLAZA","Espacio público abierto rodeado generalmente de calles o edificios."),
 ("ARBUSTO","Planta leñosa de menor altura que muchos árboles."),
 ("REGADERA","Recipiente con asa y boquilla perforada para regar."),
 ("QUINCHO","Espacio acondicionado para preparar asados y compartir."),
 ("COLUMPIO","Asiento suspendido que se balancea hacia adelante y atrás."),
 ("BICICLETA","Vehículo de dos ruedas que se impulsa pedaleando.")]),
("FIESTA","Celebrar juntos","Tradiciones","normal",[
 ("FAROL","Lámpara portátil o decorativa que protege su fuente de luz."),
 ("INVITACION","Mensaje con el que se pide a alguien asistir a un evento."),
 ("SERPENTINA","Tira larga y enrollada de papel que se lanza en fiestas."),
 ("CONFETI","Pequeños trozos de papel de colores que se arrojan en celebraciones."),
 ("TORTA","Pastel que en Chile suele llevar velas en un cumpleaños."),
 ("ABRAZO","Gesto de rodear a otra persona con los brazos.")]),
("ESTRELLA","El cielo de Chile","Cielo nocturno","normal",[
 ("TELESCOPIO","Instrumento óptico para observar objetos muy lejanos."),
 ("ASTEROIDE","Cuerpo rocoso menor que un planeta que orbita el Sol."),
 ("METEORO","Fenómeno luminoso que vemos cuando material entra en la atmósfera."),
 ("ORBITA","Trayectoria que sigue un cuerpo alrededor de otro por la gravedad."),
 ("ECLIPSE","Ocultación total o parcial de un astro por otro."),
 ("LUNA","Satélite natural de la Tierra."),
 ("CONSTELACION","Región del cielo o agrupación aparente de estrellas con nombre."),
 ("GALAXIA","Sistema enorme de estrellas, gas, polvo y otras formas de materia.")]),
]
# Normalize only intentional whitespace in authored answer labels.
old=data['levels'][:20]
seen={w['answer'] for lv in old for w in lv['words']}
levels=list(old)
for secret,name,region,difficulty,words in new:
    assert len(secret)==len(words),(secret,len(words))
    def match(i,remaining):
        if i==len(secret): return []
        for j,(a,c) in enumerate(remaining):
            if secret[i] not in a.replace(' ',''): continue
            rest=match(i+1,remaining[:j]+remaining[j+1:])
            if rest is not None:return [(a,c)]+rest
        return None
    ordered=match(0,words)
    assert ordered is not None,(secret,[a for a,c in words])
    out=[]
    for char,(answer,clue) in zip(secret,ordered):
        answer=answer.replace(' ','')
        assert answer not in seen,('duplicate',answer)
        assert char in answer,(secret,char,answer)
        seen.add(answer)
        positions=[i for i,x in enumerate(answer) if x==char]
        cross=min(positions,key=lambda i:abs(i-(len(answer)-1)/2))
        out.append(dict(answer=answer,clue=clue,cross=cross))
    levels.append(dict(id=len(levels)+1,name=name,secret=secret,region=region,difficulty=difficulty,words=out))
data['version']=2
data['levels']=levels
p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(len(levels),'levels,',sum(len(l['words']) for l in levels),'clues')
