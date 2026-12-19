# Adivinapp

Juego web para adivinar palabras en español de España, de 4 a 10 letras. Es una web estática: no necesita servidor ni base de datos, y las partidas y estadísticas se guardan en el navegador de cada jugador.

## Requisitos

Node 18.19 o posterior, solo para desarrollar y compilar.

## Comandos

| Comando | Para qué |
|---|---|
| `npm install` | Instalar dependencias (solo Vite), una vez |
| `npm run dev` | Desarrollo en http://localhost:3400 con recarga automática |
| `npm test` | Tests de reglas, reloj, elección de palabra, estadísticas y listas |
| `npm run build` | Pasa los tests y genera la web de producción en `dist/` |
| `npm run build:unico` | Pasa los tests y genera `dist-unico/adivinapp.html`: todo en un archivo que se abre con doble clic |
| `npm run preview` | Sirve `dist/` en http://localhost:3500 para probar el build real |
| `npm run palabras` | Regenera las listas de `src/listas/` desde `datos/` |

En desarrollo, y solo ahí:

- `?palabra=pasta` fuerza una palabra concreta.
- `?casi=1` deja la longitud actual a una palabra de completarse.

## Archivo único

`npm run build:unico` genera `dist-unico/adivinapp.html` (unos 3,2 MB) con el código, los estilos y las listas de palabras dentro. Se abre con doble clic en el navegador, sin servidor ni Node, y funciona sin conexión. Las partidas se guardan en el navegador; para no perderlas, al actualizar conviene sustituir el archivo en la misma carpeta.

## Publicar

Sube el contenido de `dist/` a cualquier alojamiento estático. Las rutas son relativas, así que funciona en la raíz de un dominio o en una subcarpeta. Conviene que el servidor comprima los `.txt` con gzip o brotli: la lista de 10 letras baja de 1 MB a unos 260 KB.

## Palabras

- `datos/fuentes/`: diccionario y lista de frecuencias de origen, con sus licencias.
- `datos/excluidas.txt`: palabras que nunca serán solución (malsonantes, temas delicados, americanismos, nombres propios).
- `datos/incluidas.txt`: palabras sin flexión en el diccionario que sí queremos como solución.
- `datos/validas-extra.txt`: palabras que el diccionario no trae y se aceptan como intento (nunca como solución).
- `src/listas/soluciones-N.txt`: la lista **solo crece**. Cada línea es el número fijo de una palabra; las retiradas llevan `-` delante. No reordenes ni borres líneas a mano: cambiaría qué palabras ha jugado cada persona.

Tras editar `excluidas.txt`, `incluidas.txt` o `validas-extra.txt`, ejecuta `npm run palabras` y `npm test`.

## Licencias de los datos

- Diccionario: RLA-ES / LibreOffice, usado bajo MPL 1.1.
- Frecuencias: FrequencyWords (Hermit Dave), CC BY-SA 4.0.

Las listas de `src/listas/` derivan de ambos y se distribuyen con esas licencias. Ver `datos/fuentes/LEEME.md`.

## Estructura

Ver `contexto/PLAN.md`.
