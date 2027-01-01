# Zumba con Franco · Carnaval diario (14.2.2)

## Qué cambia
- Conserva Fiesta, Ensayo, Clase, Turbo, música y retrato aportado y vestuario.
- Carnaval dura 64 segundos, con una de 60 rutinas semilla según la fecha de Santiago, sin sala y disponible offline. Cuatro pruebas nuevas: atrapar luces, respetar rojo/verde, reproducir la secuencia inversa, terminar una coreografía rápida. Cada reto concede un solo premio.
- Taller interactivo sin reloj: 12 pasos de práctica, feedback de errores y explicación visible, no aporta puntos ni altera registros. Se accede desde **Carnaval → Cómo jugar → Practicar los 4 retos**.
- Cuatro escenarios originales Blender 4.3.2: jardín tropical, plaza chilena, piscina de colores y estadio estelar. Geometría generada por scripts, atlas WebP de 107.178 bytes y luces animadas en canvas. No se incorporó música nueva; se conservan las pistas de esta aplicación.
- Cuenta 3–2–1, luces del círculo de precisión, feedback de cada flecha por texto, forma y color, haptics cuando el dispositivo los admite, alumnos más tolerantes con errores aislados durante Carnaval. Control de gesto, teclado, puntero y táctil.
- Agua y plátano conservan sus efectos y cooldown. Premios de los retos conservan el rescate único de la clase. Resultado por escenario, aciertos, racha y diario personal de hasta 60 fechas.
- Resultados reales de Zumba pasan al historial y Top 20 existentes, con cuenta opcional, ID único por partida, deduplicación, campos numéricos validados, exclusión de ensayo/abandono/inactividad y respeto de privacidad. No se inventan jugadores ni resultados. Los puntos no alteran los aciertos de las trivias.

## QA y reproducción
- 60 semillas completas verificadas (39/39 pasos, cuatro retos); 6.000 simulaciones deterministas variadas en los cuatro modos con reloj irregular, errores/reintentos y agotamiento de recursos. El script es `node scripts/franco-carnaval-balance.mjs`.
- Navegador Chromium: partida completa a 320×420 y 667×375 de área jugable, cada una con 1.012 comprobaciones, 19.800 puntos, 39 perfectos, cuatro retos, agua x3, plátano x3, guardado de diario y un solo resultado; controles principales de al menos 44 px. Taller: 24 entradas, 12 correctas, corrección de errores, no afecta el historial. La pantalla del resultado cabe en móvil pequeño.
- Navegador real, app local bajo **/GameQuiz/**, actualización 14.2.1 → 14.2.2: 1.169 → 1.172 recursos, 23 archivos comprobados por SHA-256, marcas anteriores de Fiesta/Clase y vestuario, historial previo intactos.
- Servidor de preview detenido: inicio y acción de Carnaval desde el caché, escenario nuevo visible; intento real de 100 puntos en Mi progreso y Top 20 local. Sin cuenta de producción modificada; los registros de prueba se crearon únicamente en el entorno de QA.
- D1 simulado con SQLite y DB en memoria: sincronización e historial sin duplicados, perfil privado excluido del ranking, datos personales no enviados.
- No se realizó prueba en iPhone físico/Safari, Android físico, ni se comprobó la vibración de un teléfono real. Se probaron disposiciones de pantalla y eventos de interfaz en Chromium, más lógica automatizada.

## Arte
```sh
blender -b -t 4 -P scripts/assets/render-franco-carnaval.py -- /tmp/carnaval
python scripts/assets/pack-franco-carnaval.py /tmp/carnaval
```
