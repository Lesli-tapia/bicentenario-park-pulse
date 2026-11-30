# Parque Bicentenario · Mini aplicación móvil

Aplicación de exposición con siete destinos y nueve pantallas reutilizables. La guía vigente está en [Siete destinos, iconos y opiniones compartidas](#actualización-siete-destinos-iconos-y-opiniones-compartidas); las notas de actualizaciones anteriores documentan la evolución del diseño. Se conservan el puente de afluencia Python, el simulador compartido y las referencias originales. No captura cámara, GPS, fotografías ni video del visitante.

## Abrir en Windows

Haga doble clic en **Iniciar aplicacion.cmd**. Comprueba el servidor y abre http://127.0.0.1:8080/. También puede ejecutar:

```powershell
& .tools/node.exe tools/dev-server.mjs
```

Para probar los controles del expositor: http://127.0.0.1:8080/?demo=1. Use Reiniciar para preparar un visitante nuevo. El modo normal no muestra estos controles.

En un celular conectado a la misma Wi-Fi privada, abra `http://IPV4-DEL-PC:8080/`. Obtenga la IPv4 con `ipconfig`; puede cambiar entre redes. Permita TCP 8080 únicamente en red privada y subred local si Windows lo requiere. El servidor escucha en 0.0.0.0. No abra index.html como archivo ni publique el puerto del computador en Internet.

`/acceso.html` permite generar un QR de acceso con la dirección real de la red; rechaza localhost. La biblioteca QR se incluye localmente, con su licencia MIT en `public/vendor/qrcode.js`.

## Flujo y tiempos actuales

- Evento → transporte: QR inmediato, solicitud anónima única, espera de 8 segundos → verificación durante 6 segundos → llegada → valoración tras 8 segundos de visita/salida.
- Evento → caminar: mapa y marcador inmediatos → duración de los cinco MP3 y pausas → 3 segundos de espera → llegada → valoración tras 8 segundos.
- Valoración: estrellas explícitas de 1 a 5. Sí → etiquetas múltiples → gracias. No u omitir → gracias. Desde gracias: recomendaciones o despedida.
- Volver al evento y retroceder fuera del recorrido cancelan la simulación. No quedan transiciones de solicitudes abandonadas.
- Los audios de verificación y llegada pueden terminar antes de avanzar. El audio del QR se corta al cumplirse los ocho segundos.

Los tiempos se editan en **public/config.js**, en milisegundos: `wait`, `verified`, `arrival`, `afterRoute`, `audioGap`, `routeGap`, `routeFallback`. `wait` no debe superar 8000 para mantener el requisito de exposición. Los campos antiguos `walk`, `ride`, `visit`, `exit` se conservan por compatibilidad; el flujo nuevo utiliza la duración real de los MP3 y los nuevos parámetros.

## Archivos y estructura

- `public/app.js`: pantallas, navegación, estado de visita, reseñas, API de afluencia y controles manuales.
- `public/config.js`: tiempos, API y exportaciones de compatibilidad derivadas de `public/events.js`.
- `public/events.js`: configuración de los siete destinos, opciones de recomendación, mapas, rutas y audios.
- `public/route.js`: imagen, coordenadas, ruta SVG, marcadores y puntos de sincronización.
- `public/timeline.js`: duración total, segmento de audio y fases del recorrido.
- `public/audio.js`: controlador único de audio, metadatos, cola y reproducción sincronizada.
- `public/style.css`: fuentes, escala, colores, tarjetas y asistencia fija.
- `public/assets/events`: fotografías nuevas, copiadas sin cambiar los originales.
- `public/assets/maps`: mapa vertical utilizado en ambas vistas y panorama disponible para futuras variantes.
- `public/assets/icons`: los once SVG proporcionados, con copias ajustadas al espacio visible.
- `public/assets/audio`: 15 MP3 locales.
- `tools/iniciar.ps1`, `Iniciar aplicacion.cmd`: inicio con doble clic.
- `tools/dev-server.mjs`: servidor de desarrollo con simulación central o conexión al puente real.
- `backend/server.py`, `config.json`: puente existente, conservado.

## Tipografía y accesibilidad

El Illustrator contiene artboards de 1290 puntos de ancho y aproximadamente 2890 de alto. Los tamaños originales de 79, 50 y 45 pt equivalen a aproximadamente 23.9, 15.1 y 13.6 px a 390 px de ancho. Las variables `--title`, `--body`, `--action` aplican esas proporciones con clamp y un mínimo de 16 px para texto y acciones. Los títulos usan Creato Display Black 900; el cuerpo Coco Gothic Regular, subtítulos Italic y botones/etiquetas Bold.

Las fuentes originales están copiadas desde los ZIP. Coco Gothic trial sustituye los números por glifos de demostración. Por eso se declara una cobertura numérica de Creato mediante unicode-range; las letras conservan Coco. Para eliminar esa excepción se necesita una edición completa de Coco Gothic con numerales utilizables y licencia apropiada. Las licencias originales permanecen en assets.

Se mantiene la paleta #75CBD1, #43A5AD, #3E5BA3, #F2AC57, #24345C y blanco. Los textos de las etiquetas son blancos. Se restauran los tonos exactos de la paleta: etiquetas #F2AC57 y botones/encabezado #43A5AD, sin variantes marrones. El botón circular de audio tiene icono blanco, aria-label dinámico y área de 56 px. Una franja inferior reservada evita cubrir contenido; en escritorio queda dentro de los 480 px de la aplicación. El documento utiliza un único desplazamiento vertical natural.

## Mapa y coordenadas

Se utiliza `Mapa_indicaciones.jpeg`, de 1082 × 1453, como imagen base sin modificar. `Mapa_ruta de evento.jpeg` se conserva como panorama alternativo; no se mezclan sus coordenadas, pues tiene una composición distinta.

Edite `routeGeometry` y `routeNodes` en **public/events.js** para las rutas vigentes y **public/route.js** para el dibujo y `stops` de la animación. La ruta inicia en (431,1290), sube por el sendero central hasta (470,715), gira hacia la derecha y continúa hasta (902,330). No se atraviesan jardines ni se dibuja sobre el archivo original. Ambas pantallas comparten viewBox, imagen y geometría. Los cinco puntos de progreso normalizados se asocian a las cinco instrucciones. La previsualización permanece estática; el recorrido usa requestAnimationFrame, getTotalLength y getPointAtLength. El marcador está por encima de todas las capas e incorpora un círculo pulsante suave, desactivado con movimiento reducido.

## Audios identificados

Todos los archivos esperados están presentes:

- descripcion-festival.mp3
- opciones-movilidad.mp3
- transporte-solicitado.mp3
- transporte-verificado.mp3
- ruta-01.mp3 a ruta-05.mp3
- llegada-destino.mp3
- valoracion-evento.mp3
- etiquetas-recomendacion.mp3
- agradecimiento.mp3
- despedida.mp3
- recomendaciones.mp3

En las referencias, ruta-01, ruta-02, ruta-03, transporte-solicitado y transporte-verificado tienen doble punto antes de mp3. Se normalizaron únicamente sus copias públicas. No se utiliza API de ElevenLabs ni claves externas.

Duraciones medidas en Edge de ruta-01 a ruta-05: 3.082438, 4.205688, 3.160813, 3.866063 y 3.474250 segundos. Con cuatro pausas de 2.2 s (routeGap), el recorrido dura **26.589252 s**, seguido de **3 s** antes de llegada. La misma línea de tiempo se utiliza sin voz. Activar voz tarde busca el segmento y la posición temporal actuales, sin reiniciar el recorrido. Detenerla mantiene el avance silencioso. Si falla la lectura de metadatos, cada instrucción utiliza `routeFallback`.

La pantalla del recorrido tiene únicamente su botón grande de voz. Las otras ocho usan el botón flotante. No se reproduce audio sin un gesto del visitante; cambiar de pantalla detiene la reproducción anterior. Los textos se muestran también como alternativa. Si un audio general no carga, se intenta síntesis de voz. Los audios de navegación fallidos mantienen la alternativa escrita.

La ruta coincide con las instrucciones escritas previstas: subir por el sendero y girar a la derecha en el cruce. Falta una revisión auditiva humana de las grabaciones para certificar el contenido hablado exacto, las pausas y su correspondencia narrativa con el mapa; no se ha realizado transcripción automática.

## Fotografías y recomendaciones

El evento principal utiliza `Imagen festival de las flores.png`. La pantalla de recomendaciones contiene seis tarjetas interactivas: todos los destinos excepto el actual. Se conservan las fotografías de los cuatro eventos; los tres proyectos usan un placeholder celeste. Las tarjetas conservan dimensiones uniformes, fotografía cover y encuadres configurables en `public/events.js`. Los datos provisionales se indican como tales.

## Persistencia

LocalStorage guarda la visita actual, tiempos, identificador QR, valoración y etiquetas. Las opiniones se indexan por visita para evitar duplicados y el promedio local se calcula con las opiniones confirmadas. Reiniciar una visita conserva las reseñas anteriores. Una valoración omitida no se registra. Las sesiones antiguas de la versión previa se migran a una visita nueva, conservando el historial de opiniones. Al recargar un recorrido vigente se recupera su progreso; la reproducción de audio requiere nuevamente un gesto.

## Afluencia e integración del detector

Todos los consumidores consultan GET `/api/crowd`. El servidor Node actual genera un conteo simulado compartido que cambia cada ocho segundos y se etiqueta como simulación. El móvil conserva el último dato marcado como desactualizado en caso de fallo. No calcula niveles ni inventa simulaciones locales.

Para usar el puente Python real desde Node:

```powershell
$env:CROWD_API_URL = 'http://127.0.0.1:8081/api/crowd'
& .tools/node.exe tools/dev-server.mjs
```

Configure el puerto Python como 8081 en config.json y ejecute `python backend/server.py`. El puente permite leer una API configurable (`upstream_url`, `upstream_count_field`) o recibir POST autenticado `/api/crowd` con `Authorization: Bearer SECRETO` y JSON con `count`, `event_id`, `observed_at` Unix UTC. El secreto se configura en `CROWD_WRITE_TOKEN` y nunca va al móvil. Elija un solo productor. La simulación de respaldo del puente se configura en config.json. Sin Python disponible puede usar el frontend Node sin bloqueo.

Pendiente del detector externo: confirmar formato de salida, conectar su API o adaptador, calibrar umbrales y verificar la red física. No se ha sustituido su algoritmo. Una futura publicación necesita backend HTTPS compartido; no exponga directamente el computador a Internet.

## Pruebas

```powershell
& .tools/node.exe --test tests/frontend.test.mjs
& .tools/node.exe tools/flow-qa.mjs
& .tools/node.exe tools/v2-qa.mjs
& .tools/node.exe tools/walk-qa.mjs
```

Las herramientas de navegador requieren una instancia aislada de Edge con depuración en 9339. `v2-qa` valida nueve pantallas, fuentes, fotos, QR persistente, transporte automático, cancelación, marcador, audio y tarjetas uniformes en 320, 360, 390, 430 y 480 px. `walk-qa` prueba el recorrido completo silencioso y con audio activado tarde. Las capturas `artifacts/v2-*.png` y el informe `artifacts/v2-qa.json` documentan la revisión. El flujo de reseñas verifica estrellas, multiselección y recarga. Las pruebas unitarias cubren el QR y las fronteras temporales de los recorridos.

No se ha probado todavía en celulares físicos ni con el detector conectado. No se certifica auditivamente la calidad de ElevenLabs ni la lectura óptica del QR desde una cámara real. No faltan fotografías, mapas ni MP3 para el prototipo; una exportación vectorial limpia del logotipo y Coco Gothic con numerales completos mejorarían la entrega final.

### Resultado de la revisión actual

Pasaron las cuatro pruebas unitarias, el flujo de valoración con recarga, las nueve vistas y los cinco anchos de pantalla. Pasaron también el transporte automático completo (8 + 6 + 8 segundos), la cancelación tras volver al evento y dos recorridos a pie completos: silencioso y con audio activado tarde. El marcador tiene un único identificador SVG y conserva su capa superior. El recorrido no modifica el desplazamiento del lector. La asistencia fija ocupa una franja sin contenido.

Las superficies conservan la paleta original solicitada: naranja #F2AC57 y turquesa #43A5AD.

## Ajuste de composición iPhone

La referencia 1290 × 2889 corresponde al diseño físico; se conserva la escala responsiva del viewport móvil, sin forzar 1290 píxeles CSS. El encabezado utiliza #43A5AD. Los SVG originales de Evento cultural y Estoy aquí se insertan en la capa del mapa con un viewBox que elimina solo sus márgenes vacíos de exportación. Los archivos originales permanecen intactos. Las fotografías de recomendaciones son cuadradas, menores y sin estiramiento vertical. El texto ocupa una columna independiente. Se eliminó el seguimiento automático del marcador para poder leer las indicaciones mientras el recorrido y los MP3 continúan.

## Actualización: cuatro eventos y navegación continua

La información editable está centralizada en `public/events.js`: textos, fotos originales, valoración inicial, etiquetas, accesibilidad, ubicación, horario, espera, caminata, fuente de afluencia, mapas y nombres de audio. `public/config.js` conserva los tiempos y la API; sus exportaciones antiguas se derivan de events.js para compatibilidad.

### Archivos y mapas

Se modificaron `app.js`, `audio.js`, `route.js`, `config.js` y `style.css`. Se creó `events.js`, ocho composiciones `public/assets/maps/{festival-flores,cultura-quitena,musica-en-vivo,memorias-quito}-{horizontal,vertical}.svg` y `tools/multi-event-qa.mjs`. Los scripts de preparación en tools generan los recursos y ajustan la integración; la aplicación no depende de ejecutarlos.

Los mapas son **provisionales**, reutilizan parque.jpeg (Mapa_indicaciones) y panorama.jpeg (Mapa_ruta de evento), sin alterar las referencias. Las bases JPEG están incrustadas en SVG para evitar restricciones de imágenes anidadas. Cada evento permite sustituir sus dos archivos desde `maps.horizontal` y `maps.vertical`. Mantener los viewBox horizontal `-549 0 2180 1453` y vertical `0 0 1082 1453`, o ajustar la geometría en route.js. La horizontal muestra el mismo sector con contexto lateral; la vertical amplía ese sector sin estirar la ilustración. No se han creado ilustraciones definitivas de plazas o anfiteatros.

### Rutas, coordenadas y origen

`events.js`: `routeGeometry` define coordenadas de origen, cruce, destino y controles de los senderos; `routeNodes` asigna cada ubicación a un punto de la red (0 a 80). `route.js` interpola esos senderos y toma el tramo entre origen y destino, invirtiéndolo si corresponde. Música ocupa el tramo inferior, Cultura el cruce, Memorias el tramo curvo superior y Festival el extremo superior derecho. Los marcadores y la ruta son capas SVG independientes. Se conserva la curva original del Festival mediante muestreo.

El origen inicial es information. Al llegar se guarda el último destino en `state.lastLocation`; seleccionar otro evento lo convierte en origen. Todas las combinaciones comparten esta red conceptual provisional. Las instrucciones escritas de cada combinación se generan con `routeInstructions(origin,event)` y nombran el lugar de salida y llegada. Indican seguir el sendero y la línea en el cruce, evitando giros hablados incorrectos al invertir el trayecto. Para producir narraciones definitivas con giros específicos se requiere validar cada combinación origen/destino y asociar su secuencia de audio en lugar de reutilizar la del Festival.

### Audio y tiempos

Se conservan todos los MP3 originales de Festival y los audios generales (movilidad, transporte, verificación, valoración, etiquetas, agradecimiento, despedida y recomendaciones). La ruta grabada del Festival se utiliza solamente desde information. Otros orígenes utilizan texto y voz temporal del navegador, sin reproducir las indicaciones del Festival. La duración provisional es cinco segmentos de 5 segundos con las pausas existentes, más tres segundos finales. Si una locución termina tarde, el recorrido conserva la pausa posterior. La reproducción real depende de las voces disponibles del dispositivo.

Pendiente generar en ElevenLabs, para cada prefijo cultura-quitena, musica-en-vivo y memorias-quito: `descripcion-{prefijo}.mp3`, `llegada-{prefijo}.mp3`, `{prefijo}-ruta-01.mp3` hasta `-05.mp3`. Copiarlos a public/assets/audio además de conservar los originales en Referencias de diseño/Audios y activar `audio.available` en events.js. Las cinco instrucciones base son: inicio en el origen nombrado y seguir la línea; continuar por el sendero blanco; seguir la trayectoria en el cruce; continuar al destino nombrado; anunciar llegada al evento. Se recomienda crear variantes por origen antes de sustituir instrucciones genéricas por giros concretos.

QR: contiene ID de solicitud, evento, origen, visita y marca de demostración. Espera 8000 ms, verificación 6000 ms y llegada 8000 ms, definidos en config.js. No solicita transporte real.

### Persistencia y afluencia

LocalStorage conserva la visita activa, reseñas por ID único de visita y evento, y un historial separado bicentenario-visits. El promedio incorpora una valoración inicial y las reseñas de ese evento. Recargar no duplica la reseña: se sobrescribe la misma clave de visita. Una nueva movilidad genera otro ID. El reinicio conserva las reseñas y el historial almacenado. La API existente se consulta para Festival; otros eventos muestran explícitamente afluencia simulada. crowdSource permite preparar una conexión individual futura, que requerirá configurar su endpoint por evento.

### Movimiento

View Transitions disuelve el contenido conservando la cabecera y la pantalla anterior durante la composición. CSS añade entradas suaves de foto, título, descripción, etiquetas, mapa, botones, confirmaciones y QR, y tarjetas escalonadas a 55 ms. El QR no tiene pulsación continua. Variables al final de style.css: --motion-exit (150 ms), --motion-enter (250 ms), --motion-distance (8 px), --motion-ease y --motion-stagger. prefers-reduced-motion reduce desplazamiento y duración y desactiva pulsaciones. Navegadores sin View Transitions mantienen entrada por CSS; la disolución de salida requiere soporte de esa API.

### Validación y límites

Pruebas unitarias originales: 4 aprobadas (QR, límites de transporte, sincronización y recursos). Browser QA comprobó pantallas y ausencia de desbordamiento horizontal a 320, 360, 430 y 480 px. `tools/multi-event-qa.mjs` comprueba diez visitas con reloj acelerado: Festival → Cultura → Música → Memorias → Festival, ambas movilidades por evento, QR generado, origen conservado, llegada, cinco estrellas, etiquetas, diez reseñas de cuatro eventos y cero excepciones JavaScript. Resultados: artifacts/multi-event-qa.json. El reloj acelerado comprueba estados y no sustituye una escucha completa en dispositivo ni una medición física de ocho segundos. Pendientes: ilustraciones definitivas por sector, audios específicos y revisión perceptual completa con voz en teléfono. No se descargaron fotos ni se cambió el backend detector.

## Corrección de composición y dimensiones (27 de noviembre de 2026)

Esta sección sustituye las indicaciones anteriores sobre altura fija, franja inferior y scroll interno. Se mantiene la aplicación actual con los cuatro eventos y sus funciones; esta corrección modifica únicamente los estilos y las herramientas de revisión visual.

### Diagnóstico medido en el navegador

Informes: `artifacts/layout-before.json`, `artifacts/layout-after.json` y `artifacts/layout-final.json`. El meta viewport ya era correcto: `width=device-width, initial-scale=1`. La raíz medía 16 px y no existía una transformación global scale().

La regla de escritorio `--preview-width:min(480px,100vw,calc(100dvh * 1290 / 2889))` hacía depender el ancho de la altura. En un navegador de 1200 × 700 px el contenedor medía **312,56 × 700 px**. En 1200 × 1000 medía **446,52 × 1000 px**. Entretanto, los tamaños basados en vw tomaban el ancho del navegador y alcanzaban sus máximos: títulos 29,44 px, cuerpo 18,608 px, botones 16,752 px. La incorporación inicial de eventos había mantenido el contenedor de 480 px; la restricción por altura apareció en los ajustes posteriores de tamaño. Los estilos acumulados de distintas correcciones agravaban la inconsistencia.

En 430 × 963 px el contenedor medía 430 × 963, el encabezado 100 px y main solamente 775 px, pero su contenido requería 1267 px. `height:100dvh`, Flexbox, `overflow:hidden`, `main{overflow-y:auto}` y una reserva fija de 88 px producían el scroll interno. Su barra consumía 15 px de ancho en escritorio. Con solo 312,56 px de contenedor y márgenes de 25 px, las etiquetas quedaban en filas distintas.

No se reprodujo un desbordamiento horizontal del documento en las seis medidas iniciales. Por tanto no se atribuye a un elemento concreto sin evidencia. Se retiraron las restricciones de altura y los anchos dependientes de ella, se fijó min-width:0 en grids y controles, se comprobaron imágenes, mapas y elementos contra los límites del viewport. No se usa overflow-x:hidden como parche. El recorte local de las fotografías de tarjetas se conserva para sus esquinas redondeadas.

### Sistema corregido

`public/style.css` se consolidó para eliminar reglas duplicadas y contradictorias. Referencia de composición: **430 × 963,4 px**. En escritorio el contenedor mide 430 px de ancho con altura natural; en teléfonos utiliza todo el ancho disponible. La altura del viewport no reduce el ancho ni la escala. Solo el documento tiene desplazamiento vertical. En la información del Festival, con la valoración local de las pruebas, la altura completa resultó aproximadamente **1206 px**, incluyendo espacio final para el botón flotante; puede variar con textos, reseñas y fuentes del dispositivo.

Las variables tipográficas usan cqw respecto a `.phone`, no vw respecto al navegador. A 430 px: título **26,333 px**, cuerpo y subtítulo **16,667 px**, botones y etiquetas **15 px**. El interlineado del párrafo pasa de 25 a **20 px**. En 375 y 390 px se conserva un mínimo de 16 px para lectura y 14 px para acciones. La fuente se verificó con CSS.getPlatformFontsForNode: CreatoDisplay-Black, CocoGothic, CocoGothic-Italic y CocoGothic-Bold reales, sin sustitución del texto por fuentes del sistema. Creato sustituye solamente los numerales y signos definidos para las fuentes trial.

Encabezado: **65 px** a 430 px (57 px mínimos en anchos menores). Se conserva el logo original sin deformarlo; su caja mide 182 × 59 px para compensar el margen transparente de su archivo y aproximar el tamaño visible del JPG. Foto: **430 × 213 px**, object-fit:cover. Márgenes útiles: **26 px**, reducidos a 24 px en dispositivos menores. El párrafo del Festival ocupa cinco líneas a 430 px; no se añadieron saltos manuales. Las etiquetas comparten fila y tienen flex-wrap para anchos pequeños. Las acciones recuperan anchos proporcionales de aproximadamente 80 % y 84 % del área útil, con un mínimo táctil de 44 px de altura.

Se preservan los viewBox y proporciones de mapas: 2180/1453 horizontal y 1082/1453 vertical. No cambian las rutas, capas ni coordenadas del marcador. Las tarjetas tienen una altura mínima común y conservan imágenes sin franjas ni deformación.

`#demo` sigue disponible solo con `?demo=1`, en un panel fijo colapsable. Abrirlo no cambia la altura del documento ni añade un scroll interno; no existe en modo normal. El botón de audio conserva 56 × 56 px, color, icono y funcionamiento, anclado al borde del contenedor. El espacio final de main evita que cubra las últimas acciones, sin una franja fija que reduzca el área visible.

### Comparación y pruebas

- `artifacts/reference-430.png`: JPG original reducido proporcionalmente a 430 px.
- `artifacts/layout-evento-430.png`: captura completa del Festival, con el mismo ancho y sin controles de demostración.
- `artifacts/layout-comparison-430.png`: referencia y aplicación a la misma escala, lado a lado.
- `tools/layout-qa.mjs before|after|final`: mediciones y pruebas de las nueve pantallas por cuatro eventos en 375 × 812, 390 × 844, 430 × 932 y 430 × 963, además de escritorio 1200 × 700 y 1200 × 1000. La pasada completa verificó 216 combinaciones sin desbordamiento horizontal, sin scroll interno y sin excepciones JavaScript. La pasada final focaliza información y recomendaciones tras el ajuste de proporciones de botones y logo.
- `tools/layout-details-qa.mjs`: valida fuentes reales, encabezado, foto, etiquetas, modo normal y panel de demostración abierto sin cambios de altura.
- Se conservan las cinco pruebas unitarias de QR, fases, tiempos y rutas; todas aprobadas. Las revisiones de dimensiones y espaciado también se adaptaron al scroll natural.

Diferencias conservadas frente al JPG: la foto actual es distinta de la ilustrada en la referencia y no fue reemplazada; se mantienen los tonos aprobados actuales, el promedio local, la afluencia y tiempos, las bases ilustradas de mapas con sus rutas interactivas y el botón de audio. El mapa horizontal actual mide aproximadamente 378 × 252 px, frente a unos 364 × 189 en la referencia, por su proporción original distinta; no se deformó para igualar la altura. Estos elementos hacen que la página sea más larga. Los nombres extensos se distribuyen naturalmente en varias líneas. No se intenta que toda la información entre en un solo viewport.

## Actualización: siete destinos, iconos y opiniones compartidas

La configuración vigente está en `public/events.js`: cuatro eventos y `proyecto-1`, `proyecto-2`, `proyecto-3`. Las categorías permitidas son **Cultural, Social y Musical**; los tres proyectos son Social provisionalmente. Esta clasificación sustituye la categoría «Innovación urbana» del borrador inicial. Los componentes no contienen datos particulares de los proyectos.

### Editar contenidos y recursos

- En `public/events.js`, edite nombre, `category`, descripción, `image`, `place`, `time`, `accessibility`, `initialRating`, `tags` (dos etiquetas iniciales), `recommendationOptions` (lista independiente), `walk`, `wait`, `crowd` y `crowdSource`. `initialRating: null` muestra cinco estrellas vacías hasta la primera opinión real. Los valores iniciales de los cuatro eventos se identifican como ficticios y no se suman al promedio real.
- Fotografías: coloque los archivos en `public/assets/events/` y cambie `image` por `events/nombre-del-archivo.ext`. Los proyectos comparten por ahora `proyecto-placeholder.svg`, un fondo celeste sencillo sin fotografías inventadas.
- Mapas: cada proyecto tiene sus propios `public/assets/maps/proyecto-N-horizontal.svg` y `proyecto-N-vertical.svg`. Reemplácelos conservando el sistema de coordenadas, o cambie `maps.horizontal` / `maps.vertical` en su configuración. Son copias provisionales de las bases existentes, no imágenes nuevas.
- Rutas: `routeNodes` en `public/events.js` asigna a cada destino un punto de la red (0–80). `routeGeometry` define los senderos comunes y `journey()` en `public/route.js` recorta o invierte el recorrido entre dos destinos. No se cambiaron los nodos ni senderos de los cuatro eventos originales. Si sustituye una base con otras coordenadas, adapte también la geometría. Los marcadores y la ruta son capas SVG independientes de la base.
- Audios: coloque los MP3 en `public/assets/audio/`; `audio.description`, `audio.arrival` y `audio.route` contienen nombres sin extensión; `navigation` permite configurar los cinco textos de voz alternativos, y `audio.available` habilita los archivos propios. Mientras estén pendientes se usan los mensajes generales existentes y voz del dispositivo para las cinco instrucciones de navegación. No se reproducen descripciones o llegadas de otro evento.
- Accesos: `/?evento=proyecto-1`, `/?evento=proyecto-2`, `/?evento=proyecto-3`. Los identificadores anteriores se conservan. El enlace directo abre información; una recarga durante el flujo conserva el estado del mismo destino.

### Iconografía

`public/icons.js` contiene `categoryIcons`: cambie allí la relación Cultural/Social/Musical con cada SVG. El subtítulo sale de `category` del evento y ambos mapas consultan esa misma categoría. Al cambiar únicamente la categoría de un proyecto se actualizan los tres identificadores.

Se sustituyeron los iconos genéricos de caminar, transporte, lugar, horario, afluencia, llegada y opinión registrada por las copias de los originales en `public/assets/icons/`. Los tres iconos de categoría sustituyen el punto genérico de destino de los dos mapas. Las copias SVG recortan solamente el espacio vacío de la mesa de trabajo; conservan trazados y colores. Los once originales de `Referencias de diseño/Iconos de evento/` permanecen intactos.

Se conservan el icono de sonido (no hay equivalente original), las estrellas de valoración, la verificación de transporte y el punto de inicio. El marcador original «tú estás aquí», su movimiento y el halo pulsante siguen separados del destino. **Los originales Evento social.svg y Evento musical.svg contienen actualmente el mismo dibujo**: cada uno tiene su ruta independiente para que puedan corregirse posteriormente sin cambiar componentes.

### Cómo evolucionan las etiquetas

`public/review-model.js` se comparte entre navegador y API. Las etiquetas iniciales no son votos. Se cuentan únicamente las etiquetas confirmadas con CONTINUAR, una vez cada una por visita. Omitir guarda la decisión y las estrellas confirmadas sin las etiquetas pendientes. Las dos etiquetas más frecuentes son las visibles; una sola etiqueta votada se completa con una inicial distinta, y sin votos se mantienen las dos iniciales. Los empates siguen el orden de `recommendationOptions`. No hay duplicados ni cantidades en la pantalla principal. La actualización utiliza opacidad y respeta movimiento reducido. La selección de etiquetas conserva la posición de desplazamiento.

### Almacenamiento y conexión entre dispositivos

**Sí existe almacenamiento compartido cuando los dispositivos abren el mismo servidor Node del proyecto**, iniciado con `Iniciar aplicacion.cmd` o `.tools/node.exe tools/dev-server.mjs` (Node 22.16 incluido). La sección independiente `backend/recommendations.mjs` añade:

- `POST /api/recommendations`: confirma una opinión anónima validada.
- `GET /api/recommendations?event=proyecto-1`: devuelve promedio, cantidad, frecuencias y las dos etiquetas principales de ese destino.
- SQLite persistente en `data/recommendations.sqlite` (excluido de Git); `REVIEWS_DB` permite cambiar la ubicación. Conserve una copia de la base para respaldar la exposición. El servidor debe tener permiso de escritura y almacenamiento persistente. SQLite es experimental en esta versión de Node.

Cada fila incluye identificador, destino, sesión anónima, visita, estrellas confirmadas, decisión, etiquetas y fecha ISO. La API no almacena nombres, contactos ni imágenes. La clave única por ID y por destino/visita evita duplicados; repetir exactamente la solicitud es idempotente, y modificar una visita ya confirmada se rechaza. Las estadísticas reales no incorporan los promedios ficticios iniciales. La API devuelve IDs anónimos de opiniones/visitas, sin las sesiones, para reconciliar el respaldo sin sumar dos veces una opinión.

`public/reviews.js` mantiene la cola en LocalStorage (`bicentenario-opinions-v1`), un caché compartido (`bicentenario-shared-v1`) y la sesión anónima. Envía pendientes al entrar a información, cada 15 segundos mientras se permanece en esa pantalla, y al recuperar conexión. Consulta resultados al abrir cada destino. Sin servidor, la navegación continúa y las estadísticas combinan el último caché conocido con las opiniones locales aún no incluidas, sin duplicarlas. Si nunca hubo conexión, muestra exclusivamente datos locales. Las reseñas del formato local anterior se conservan como respaldo local; no se envían retroactivamente como nuevas visitas.

Los celulares deben estar en la misma red y abrir `http://IP-DEL-PC:8080/`, no `localhost` de cada celular. Un alojamiento estático no comparte LocalStorage: allí se necesita desplegar esta API y SQLite persistente y configurar una ruta del mismo origen hacia `/api/recommendations`. El puente `backend/server.py` mantiene intacta la detección/recepción de afluencia; si se sirve la interfaz exclusivamente con Python, las opiniones quedan locales hasta conectar la API de recomendaciones. `CROWD_API_URL` permite que el servidor Node consulte la API de afluencia existente sin sustituir el detector. Los tres proyectos mantienen simulaciones independientes y no heredan el conteo de cámara.

### Pendientes y comprobaciones

Son provisionales los contenidos, fotos, mapas, rutas, horarios, accesibilidad y audios propios de los tres proyectos. Sus tiempos y afluencias son simulados. Deben reemplazarse cuando los autores entreguen sus recursos. No hay valoraciones ficticias para los nuevos proyectos.

Pruebas de lógica y persistencia: `.tools/node.exe --test tests/*.test.mjs`. Incluyen los siete destinos, combinaciones de rutas, tiempos de transporte, etiquetas iniciales/frecuencias/empates, aislamiento, validación, idempotencia y reapertura de SQLite. `tools/seven-flow-qa.mjs` comprueba los catorce flujos en un navegador de pruebas por CDP en puerto 9339, QR, URLs, confirmación, seis tarjetas y anchos móviles de 320–430 px. `tools/seven-sync-qa.mjs` comprueba dispositivos aislados, respaldo y sincronización. Use una base de pruebas con `REVIEWS_DB` para no introducir opiniones de prueba en la exposición.

La referencia visual se guardó antes de cambiar los estilos en `artifacts/seven-before.png` y las medidas en `artifacts/seven-before.json`; las capturas e informes posteriores se guardan en `artifacts/seven-*`. Se mantienen las variables globales de escala, fuentes, ancho, márgenes, mapas, botones, tarjetas y asistencia. Las reglas nuevas de CSS solo ajustan SVG dentro de sus espacios existentes.

Archivos de esta actualización: modificados `.gitignore`, `package.json`, `public/{app,events,icons,route}.js`, `public/index.html`, `public/style.css`, `tools/dev-server.mjs`, `tools/iniciar.ps1`, `tests/frontend.test.mjs` y este README; creados `public/{review-model,reviews}.js`, `backend/recommendations.mjs`, `tests/recommendations.test.mjs`, los seis mapas `proyecto-N-{horizontal,vertical}.svg`, el placeholder y siete SVG de interfaz antes ausentes en `public/assets/icons/`; ajustadas las copias de los tres iconos de categoría. Pruebas de navegador: `tools/qa-cdp.mjs`, `tools/seven-baseline.mjs`, `tools/seven-flow-qa.mjs` y `tools/seven-sync-qa.mjs`.

Resultado verificado: 9 pruebas automáticas aprobadas, 14 flujos completos con reloj de simulación acelerado, 28 combinaciones de destino/ancho sin desbordamiento, medidas originales conservadas a 430 × 963, persistencia SQLite y sincronización entre dos clientes con LocalStorage aislado. No se realizó una prueba física con dos celulares ni se validó el detector externo.


### Ajustes de botones y tarjetas

Se actualizó la copia del icono de transporte desde el SVG original revisado, conservando sus huecos transparentes. Los botones de movilidad de la descripción alinean icono y texto por su centro mediante flex. Las seis tarjetas mantienen medidas uniformes para cada ancho de pantalla; la altura se deriva de la fotografía original de 982 × 798 px, un título de una sola línea y tres filas de información agrupadas (4 px entre filas, 14 px después del título). Los títulos largos se desvanecen horizontalmente hacia la derecha; el nombre completo sigue disponible al abrir el destino y como título accesible de la tarjeta. Las fotografías originales de 982 × 798 px se ajustan completas mediante `object-fit: contain`, conservando su proporción, sin recortarlas ni estirarlas. El recuadro se ajusta a sus bordes superior, inferior e izquierdo; no quedan franjas libres por encima o debajo de las fotografías. Verificado a 320, 375 y 430 px sin desbordamiento horizontal.
