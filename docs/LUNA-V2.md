# Luna de azúcar · Pastelería lunar (14.1.5)

## Diseño
- Pulso abre el modo exprés (seis retos, 45 segundos activos en Aprendiz) sin crear sala.
- Seis habilidades: cantidades exactas, batido de dirección (arrastrar o tocar cuatro zonas), temporización del horno, patrones de adornos, fracciones equivalentes y selección de pedidos.
- El mismo cliente y sabor se mantienen en las seis fases de cada pedido. Se preparan en orden: mezclar, batir, hornear, decorar, repartir, servir.
- Modos individuales, tres niveles y tres duraciones. Sin reloj optativo para practicar sin presión; el contador no descuenta el tiempo de lectura entre retos, pausa, pestaña oculta ni cuenta de inicio.
- Arte 3D original renderizado en Blender y optimizado a WebP. Las cuatro tortas tienen versiones decoradas y sin decorar; el bol tiene cuatro estados y el chef tiene una animación de celebración (estática con movimiento reducido o ahorro de datos).
- El modo original Comer cuatro tortas conserva la clave local luna-v1 y sus migas, mordiscos, mejoras e historial. No se reescriben los datos clásicos. Las marcas de Pastelería se guardan localmente por perfil, modalidad, nivel, duración y uso de reloj.
- Puntuación normalizada: 120 puntos por acciones de cada reto completo (repartidos según la cantidad), 80 por completarlo, 50 si no hubo errores más bonificación progresiva de retos perfectos; en contrarreloj, el tiempo restante suma 2 puntos por segundo al terminar todos los retos. No se otorga bonificación de tiempo al expirar.
- La interfaz usa nombres y números además de color. PC: teclas 1–8 y Escape para pausar. Los efectos usan el audio/háptica ya configurados en GameQuiz.
- Activación de caché PWA no recarga el juego cuando está activo, en pausa, mostrando resultado o en el modo clásico.

## QA
- Ejecutar `node --test tests/luna-v2.test.mjs` y `npm test` (incluye compilación).
- Comprobar modo exprés completo, escuela, contrarreloj, error recuperable, mezcla, giros por arrastre y botones, horno, patrones, porciones, sabor, pausa y conservación de datos clásicos.
- Verificar controles en 320×568, 375×667, 390×844 y 667×375; es prueba de navegador, no dispositivo iPhone físico.
- Los contenidos representan una simulación infantil ficticia. No son recetas reales ni instrucciones para operar un horno.
- La instalación offline en el servidor Node local también sirve exclusivamente los tres archivos de atribución que exige el manifiesto (sin abrir acceso genérico a archivos TXT).
- Se corrigió la entrada por enlaces Pulso dentro de una pestaña abierta: ahora navega desde las vistas de inicio sin recargar, y no descarta salas, editores ni herramientas activas.
- El batidor registra el toque al iniciar el puntero, captura el arrastre y evita duplicar el mismo giro con el evento de clic posterior. Conserva el clic por teclado/tecnología de asistencia.
