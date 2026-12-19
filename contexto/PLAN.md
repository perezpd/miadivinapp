# Adivinapp: plan del proyecto

Juego web estático en español para adivinar palabras, con longitud elegible, partidas ilimitadas y cronómetro. Cada partida es una palabra nueva. Sin servidor, sin base de datos y sin cuentas: varios jugadores por navegador, identificados solo por su nombre.

Estado (2026-12-18): el juego funciona en local, con varios jugadores por navegador, probado en Chrome (móvil y escritorio). También hay versión de archivo único (`npm run build:unico`) que se abre con doble clic, probada en Chrome y Firefox. Falta probarlo en Firefox, repasar a mano todas las soluciones y decidir dónde se publica (fase 7).

## 1. Reglas del juego

- Hay que adivinar la palabra oculta en un número limitado de intentos, que depende de la longitud: 6 intentos con 4 y 5 letras, y 5 intentos de 6 a 10 letras. Las palabras largas dan más pistas en cada intento: en una simulación con las palabras reales, de 6 letras en adelante casi siempre se acierta en 5 intentos o menos, y con 4 letras es donde más se falla.
- Cada intento debe ser una palabra del diccionario. Si no lo es, el juego avisa con «No está en el diccionario», la fila tiembla, lo escrito se queda para corregirlo y no se gasta el intento. Así no se puede tantear con letras al azar (AEIOU), y el aviso no da ninguna pista sobre la palabra oculta.
- Cada partida saca al azar una palabra que esa persona aún no ha jugado en esa longitud. Al terminar, «Otra palabra» empieza la siguiente, sin límite hasta jugar todas las de esa longitud (ver «Diccionario completado»).
- Cada longitud guarda su partida a medias: se puede cambiar de 5 a 7 letras y volver sin perder nada.
- Una partida a medias se puede abandonar con «Rendirse», que enseña la palabra y cuenta como fallo.
- La longitud se elige de 4 a 10 letras. Por defecto, 5. Se recuerda la última elegida.
- Las tildes no cuentan: ARBOL vale por ÁRBOL. La Ñ sí es una letra distinta de la N. Al terminar se muestra la palabra con su tilde.

### Colores

| Casilla | Significado |
|---|---|
| Fondo verde | La letra está en la posición correcta |
| Fondo verde y letra azul | Posición correcta, y además la letra aparece más de una vez en la palabra oculta |
| Fondo amarillo | La letra está en otra posición, y en esa fila aún queda alguna suya sin poner en verde |
| Fondo gris | La letra no está, o ya están en verde (en esa fila) todas las que hay |

### Letras repetidas

Las copias de más de una letra no se cuentan mientras no esté colocada: si la palabra la lleva y en esa fila aún queda alguna sin poner en verde, todas las copias fuera de sitio salen amarillas. Cuando todas sus apariciones están en verde en la fila, las copias de más salen grises. Así el gris de las copias encaja con el azul: un verde con letra blanca significa que no hay más de esa letra, y sus copias salen grises; un verde con letra azul significa que hay más, y las copias siguen amarillas hasta que estén todas colocadas. Da menos información que contar apariciones (el juego no avisa de que una letra está solo una vez hasta que la colocas) y lo hace algo más difícil.

| Oculta | Intento | Resultado |
|---|---|---|
| PASTA | SALSA | Las dos S amarillas (aunque PASTA solo tiene una), A verde y azul, L gris, última A verde y azul |
| PASTA | PLATO | P verde, L gris, A amarilla, T verde, O gris |
| PASTA | PASOS | P verde, A verde y azul, S verde, O gris, última S gris (la única S ya está en verde) |
| HURRA | ARMAS | Las dos A amarillas (la A aún no está colocada), R amarilla, M y S grises |
| HURRA | HUCHA | H y U verdes, C gris, segunda H gris (la única H ya está en verde), A verde |
| HURRA | ARREO | A amarilla, primera R amarilla (HURRA tiene dos y solo una está en verde), segunda R verde y azul, E y O grises |
| CERCA | COSTA | C verde y azul (CERCA tiene otra C), O, S y T grises, A verde |

El azul avisa de que la letra acertada está repetida aunque el intento solo la tenga una vez, como la C de COSTA. Se mantiene aunque ya se hayan encontrado todas las repeticiones.

## 2. Pantalla

- **Cabecera:** a la izquierda ayuda y jugador (un círculo con su inicial); en el centro el nombre (Adivinapp); a la derecha estadísticas y tema. Debajo, el selector de longitud (4 a 10).
- **Tablero:** tantas filas como intentos (6 o 5) por N columnas, adaptado al móvil también con 10 letras: las casillas se encogen hasta unos 32 px en una pantalla de 360 px.
- **Cursor:** una raya que parpadea marca la casilla donde irá la siguiente letra. Se puede tocar cualquier hueco de la fila actual para escribir o corregir ahí, y en PC moverse con ← →. Retroceso borra la letra del cursor (o la anterior si está vacía). Con huecos, Enviar avisa de que faltan letras.
- **Teclado:** QWERTY con Ñ, coloreado con la mejor pista de cada letra. También funciona el teclado físico.
- **Bajo la cabecera:** cronómetro de la partida y progreso de la longitud, por ejemplo «312 de 1.109». El cronómetro se puede ocultar desde la ayuda; aunque esté oculto, el tiempo se sigue midiendo.
- **Al terminar:** palabra, tiempo, estadísticas, botón «Otra palabra» y botón para compartir. Se comparte el resultado con emojis y un enlace que da a otra persona la misma palabra, sin escribirla en claro.
- **Formato PC:** con pantallas de 1000 px de ancho y 600 de alto o más, la página pasa a tres columnas: reglas resumidas y atajos de teclado a la izquierda, el juego en el centro con casillas de hasta 72 px, y a la derecha los números de la longitud que se juega (aciertos, rachas, distribución, tiempos y progreso). En PC la ayuda no se abre sola la primera vez. Por debajo de ese tamaño se mantiene el formato móvil.
- **Accesibilidad:** contraste mínimo de 3:1 en las letras de las casillas, incluido el azul sobre verde, y texto para lectores de pantalla con el estado de cada letra.

### Tema

Por defecto sigue al navegador (`prefers-color-scheme`). Si se pulsa el botón, la elección (claro u oscuro) se guarda y se mantiene. Desde la ayuda se puede volver a «automático». El tema se aplica antes de pintar la página para evitar parpadeos.

## 3. Jugadores

Varias personas pueden jugar en el mismo navegador, cada una con sus partidas, palabras jugadas y estadísticas. No hay contraseñas ni cuentas: solo un nombre.

- **Primera vez:** antes de jugar se pide el nombre («¿Cómo te llamas?»). Esa ventana no se puede cerrar sin ponerlo.
- **Un solo jugador:** al abrir entra directo, sin preguntar.
- **Varios jugadores:** al abrir se pregunta «¿Quién juega?», con el último elegido marcado. Cerrar la ventana sigue con ese.
- **Cambiar o añadir:** el botón de la inicial abre la lista para cambiar de jugador o añadir otro. Al cambiar, la partida a medias se queda guardada para quien la estaba jugando.
- **Nombres:** de 1 a 20 caracteres, sin repetir (sin distinguir mayúsculas).
- **Qué es de cada jugador:** registro de partidas, partida a medias de cada longitud, palabras jugadas, vueltas, avisos de completado y última longitud. Lo demás (tema, cronómetro visible, ayuda vista) es del navegador.
- **Datos de antes:** lo guardado antes de existir los jugadores pasa al primer jugador que se crea.
- **Menú oculto:** borra solo las estadísticas del jugador actual.
- **Borrar un jugador:** papelera junto a cada nombre en la lista, con confirmación. Borra sus partidas, palabras jugadas y estadísticas. Si era el que jugaba, se pasa al primero que quede; si no queda ninguno, se vuelve a pedir el nombre.
- **Limpiar datos:** enlace discreto en la esquina inferior derecha. Tras confirmar («¿Deseas borrar los datos de la app? Se perderán las partidas y estadísticas de todos los jugadores de este navegador»), borra todo lo de la app en este navegador, incluido el tema, y la página vuelve a empezar pidiendo el nombre.

## 3b. Estadísticas

Se guardan en el navegador de cada persona con `localStorage`. Cumple lo mismo que una cookie local, pero admite más datos (una cookie se queda en unos 4 KB) y no se envía al servidor en cada visita. Si se borran los datos del navegador o se cambia de dispositivo, se empieza de cero.

Las tablas son tres:

1. **General:** todas las longitudes juntas.
2. **Por longitud:** una fila por cada longitud, de 4 a 10, para compararlas.
3. **Letras:** por letra, veces usada y cuántas fueron verdes, amarillas y grises.

| Dato | General | Por longitud |
|---|---|---|
| Partidas terminadas, aciertos y % de acierto | Sí | Sí |
| Intentos totales y media de intentos por acierto | Sí | Sí |
| Aciertos según el número de intentos usados (hasta 6 o 5, según la longitud) | Sí | Sí |
| Racha actual y mejor racha | Partidas seguidas acertadas | Partidas seguidas acertadas de esa longitud |
| Letras probadas y % de verdes, amarillas y grises | Sí | Sí |
| Partida ganada más rápida y más lenta (solo el tiempo y la fecha) | Sí | Sí |
| Tiempo medio por partida ganada | Sí | Sí |
| Intento más rápido y tiempo medio por intento | Sí | Sí |
| Palabras jugadas de las disponibles y vueltas completadas | Suma de todas | Sí |

Una partida cuenta al acabarla, ganada o perdida, y solo una vez aunque se recargue la página. Se guarda un registro compacto por partida (fecha, longitud, número de la palabra, resultado, palabras intentadas y tiempo de cada intento). Las estadísticas de letras salen de las palabras intentadas. Ocupa unos 150 bytes por partida: 10.000 partidas son 1,5 MB, dentro del límite de unos 5 MB de `localStorage`. Las tablas se calculan a partir de ese registro para que no se descuadren entre sí.

**Borrado (menú oculto):** pulsando 5 veces seguidas el título en menos de 2 segundos se abre un menú para borrar las estadísticas de todas las longitudes o de una. Opcionalmente borra también el progreso (palabras jugadas y vueltas). Pide doble confirmación y no toca la partida a medias. No hay ningún botón ni pista visible.

«General» significa el total de una persona, no de todos los visitantes. Sumar a todos los usuarios necesitaría un servidor y queda fuera.

### Tiempos

Se mide el tiempo de cada intento y el de la partida, que es su suma.

- **Inicio:** al escribir la primera letra de la partida, no al abrirla. Las flechas o borrar no lo arrancan. Así no cuenta el rato de mirar la pantalla antes de empezar.
- **Intento:** desde el intento anterior (o el inicio) hasta enviar una palabra válida. Las rechazadas no cortan el tiempo; se suman al intento que sí vale.
- **Pausas:** el reloj se para con la pestaña oculta, la aplicación minimizada o el móvil bloqueado.
- **Inactividad:** tras 2 minutos sin tocar ninguna tecla, el reloj se para hasta la siguiente pulsación. Contará como mucho esos 2 minutos. Sin este límite, dejar la partida abierta mientras se hace otra cosa arruinaría el «más lento».
- **Recarga:** si ya se ha enviado algún intento, el tiempo acumulado se guarda con la partida y el rato con la web cerrada no cuenta. Si todavía no se ha enviado ninguno, el tiempo vuelve a cero, también al cambiar de longitud y volver.
- **Más rápida y más lenta:** solo entre partidas ganadas. Una partida perdida o abandonada no es un récord; su tiempo se guarda, pero solo entra en el tiempo medio por intento.
- **Precisión:** décimas de segundo, con el reloj del navegador para medir intervalos (`performance.now()`), que no le afectan los cambios de hora del sistema.

## 4. Palabras

Hacen falta dos listas por longitud:

- **Válidas:** lo que se puede escribir. Amplia, con plurales y conjugaciones, más las palabras de `datos/validas-extra.txt`: las que el diccionario no trae (préstamos, palabras recientes) y se quieren aceptar como intento. Las de ese archivo nunca salen como solución.
- **Soluciones:** lo que puede salir. Palabras comunes en forma base.

| Fuente | Uso | Licencia |
|---|---|---|
| [Diccionario español de LibreOffice (RLA-ES)](https://github.com/LibreOffice/dictionaries/tree/master/es) | Válidas, expandiendo sus reglas de plurales y conjugaciones | GPL 3, LGPL 3 o MPL 1.1, a elegir. Usaremos MPL |
| [FrequencyWords, español 2018](https://github.com/hermitdave/FrequencyWords) | Saber qué palabras son comunes | CC BY-SA 4.0: hay que citar la fuente y publicar la lista derivada con la misma licencia |

Prueba hecha con los datos reales:

| Letras | Válidas | Candidatas a solución | Tamaño de válidas sin comprimir |
|---|---|---|---|
| 4 | 2.440 | 596 | 11 KB |
| 5 | 8.801 | 1.109 | 51 KB |
| 6 | 20.660 | 1.225 | 141 KB |
| 7 | 41.382 | 1.224 | 323 KB |
| 8 | 65.442 | 1.088 | 575 KB |
| 9 | 86.072 | 748 | 840 KB |
| 10 | 97.349 | 516 | 1.045 KB |

El rango es de 4 a 10. Con 3 letras solo hay 193 candidatas. Con 9 y 10 hay menos (516 con 10 letras: diez partidas al día las agotan en unos 50 días) y la lista pesa en torno a 1 MB sin comprimir. El alojamiento la sirve comprimida: medido con gzip, 260 KB la de 10 letras. Además, solo se descarga al elegir esa longitud. Con más de 10 letras el tablero ya no cabe bien en el móvil. Las cifras son de una expansión de prueba y pueden variar algo en la definitiva.

Las candidatas necesitan limpieza. En la muestra salen formas como «hazlo» o «estaré», nombres como «Carmen» y palabras ofensivas. Se filtran con una lista de exclusión (`datos/excluidas.txt`) y un repaso manual.

### Elección de la palabra

- Cada solución tiene un número fijo. Publicado el juego, la lista solo crece: las palabras nuevas se añaden al final y las que haya que quitar se marcan como retiradas, sin borrarlas. Así no cambia el número de las ya jugadas.
- Cada partida elige al azar entre las soluciones de esa longitud que la persona aún no ha jugado. Una palabra cuenta como jugada al terminar la partida, ganada, perdida o abandonada.
- **Palabras ocultas:** la web nunca muestra qué palabras se han jugado ni cuáles faltan, solo cuántas. Cada palabra se ve únicamente al terminar su partida. No hay historial de palabras, y los récords y resúmenes muestran tiempos y cifras, nunca palabras.
- Lo jugado se guarda en el navegador como un mapa de bits codificado, no como texto. Así no se lee a simple vista en las herramientas del navegador; alguien que sepa programar podría descifrarlo, y se acepta igual que con las soluciones.
- El enlace de compartir lleva el número de la palabra, no la palabra. Quien lo abre juega esa palabra, aunque ya la tuviera jugada, y cuenta en sus estadísticas como una partida más.
- Al no haber servidor, alguien con conocimientos puede encontrar la solución en los archivos. Se acepta.

### Diccionario completado

- **Por longitud:** al terminar la última palabra de una longitud, el juego avisa con «Has completado las 1.109 palabras de 5 letras» y un resumen de esa longitud, sin palabras. Desde ese momento el selector la marca como completada.
- **Total:** al completar las 7 longitudes, aviso especial de diccionario completado, con el resumen general.
- **Después:** en una longitud completada no hay más partidas hasta pulsar «Volver a empezar». Eso vacía la lista de jugadas de esa longitud, conserva las estadísticas y suma una vuelta completada.
- **Palabras nuevas:** si una actualización añade palabras a una longitud ya completada, vuelve a abrirse con el aviso «Hay 25 palabras nuevas de 5 letras».

## 5. Tecnología

HTML, CSS y JavaScript sin framework. La única dependencia es **Vite 6**, y solo para desarrollar: da servidor local con recarga, build minificado y nombres de archivo con hash para la caché. Es compatible con el Node 18.19 instalado en este equipo. Node 18 ya no recibe soporte, así que conviene pasar a una versión LTS actual cuando se pueda.

```
Apalabrapp/               carpeta actual; el paquete se llama adivinapp
├── contexto/PLAN.md
├── index.html
├── package.json
├── src/
│   ├── main.js           arranque y unión de las piezas
│   ├── juego.js          reglas y colores, sin tocar la pantalla
│   ├── palabras.js       carga de listas, elección de palabra y progreso
│   ├── estadisticas.js   registro y cálculo de tablas
│   ├── reloj.js          tiempos, pausas e inactividad
│   ├── guardado.js       localStorage
│   ├── tema.js           claro, oscuro y automático
│   ├── interfaz.js       tablero, teclado y ventanas
│   ├── estilos.css
│   └── listas/           validas-N.txt y soluciones-N.txt, generadas
├── datos/                excluidas.txt y licencias
├── scripts/              generador de listas
├── test/
└── dist/                 resultado del build, fuera de git
```

## 6. Local y producción

| Comando | Para qué |
|---|---|
| `npm install` | Preparar el proyecto, una vez |
| `npm run dev` | Trabajar en local, en `http://localhost:3400`, con recarga automática |
| `npm test` | Comprobar reglas, elección de palabra, tiempos y estadísticas |
| `npm run build` | Pasar los tests y generar la versión de producción en `dist/` |
| `npm run build:unico` | Generar `dist-unico/adivinapp.html`, todo en un archivo que se abre con doble clic, sin servidor. Las listas van dentro del código (`src/listas-incrustadas.js`) en vez de descargarse (`src/listas-red.js`) |
| `npm run preview` | Abrir en local el build real de producción, en `http://localhost:3500` |
| `npm run palabras` | Regenerar las listas. Solo al cambiar el diccionario |

Para publicar se sube el contenido de `dist/` a cualquier alojamiento estático (Cloudflare Pages, Netlify, GitHub Pages o un Nginx propio). En producción no hace falta Node. Las rutas serán relativas para que funcione también dentro de una subcarpeta.

En desarrollo, y solo ahí, `?palabra=` fuerza una palabra concreta y `?casi=1` deja una longitud a una palabra de completarse, para probar el aviso. El build de producción lo elimina.

## 7. Fases

| Fase | Trabajo | Terminada cuando |
|---|---|---|
| 1. Base | Vite, estructura, git | `dev`, `build` y `preview` funcionan |
| 2. Palabras | Generador, exclusiones, listas de 4 a 10 | Toda solución está en las válidas y la muestra repasada no tiene nombres ni palabras ofensivas |
| 3. Reglas | Colores, repetidas, elección sin repetir, completado y tiempos | Pasan los tests, incluidos los tres ejemplos de la sección 1, las pausas y el aviso de completado |
| 4. Juego | Tablero, teclado, selector, cronómetro, guardado de partida | Se juegan varias partidas seguidas en móvil y ordenador, y al recargar sigue donde estaba |
| 5. Tema y estadísticas | Botón de tema, las tres tablas y los récords de tiempo | El tema persiste y las tablas cuadran con partidas conocidas |
| 6. Cierre | Ayuda, compartir, accesibilidad, créditos | El build de `dist/` está probado en Chrome y Firefox |
| 7. Publicación | Subir `dist/` | La web abre en su dirección pública |

Fuera de esta versión: cuentas, estadísticas de todos los usuarios, anuncios y otros modos de juego.

## 8. Decisiones

- **Palabras ocultas:** nunca se muestra qué palabras se han jugado ni cuáles faltan, solo cuántas.
- **Español de España:** las soluciones son palabras de uso normal en España. El diccionario es la variante es_ES y los americanismos se excluyen en `datos/excluidas.txt`. Como intento se aceptan todas las palabras del diccionario.
- **Textos propios:** la web, la ayuda y cualquier documento publicado no mencionan otras webs ni de dónde viene la idea. Todos los textos, ejemplos y nombres se escriben desde cero, sin copiar frases de otros juegos.

- **Nombre:** Adivinapp.
- **Jugadores:** varios por navegador, solo con nombre y sin contraseña. Cada uno ve únicamente sus estadísticas.
- **Partidas:** cada partida es una palabra al azar aún no jugada.
- **Completado:** aviso por longitud y aviso de diccionario completado.
- **Tiempos:** por intento y por partida, con récords de más rápida y más lenta por longitud.
- **Longitud:** de 4 a 10 letras.
- **Intentos:** 6 con 4 y 5 letras, 5 de 6 a 10 letras.
- **Pendiente:** dónde se publica. No bloquea nada hasta la fase 7.
