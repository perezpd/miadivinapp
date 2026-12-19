# Cambios de Adivinapp

Cada versión publicada lleva su número en `package.json`, que es el que se ve en la app (abajo, junto a «Limpiar datos», y en la ayuda). Formato `MAYOR.MENOR.PARCHE`:

- **Mayor:** cambios que rompen lo guardado o cambian mucho el juego.
- **Menor:** novedades.
- **Parche:** arreglos pequeños.

Para publicar una versión nueva:

1. Sube el número en `package.json` (y en `package-lock.json`, con `npm install` se actualiza solo).
2. Añade aquí sus cambios, arriba del todo.
3. `npm run build` y sube `dist/` a Netlify.

## v1.0.0 — 2026-12-19

Primera versión publicada.

### Juego
- Palabras de 4 a 10 letras, en español de España. Con 4 o 5 letras hay 6 intentos; con 6 o más, 5.
- Partidas ilimitadas: cada una es una palabra al azar que ese jugador aún no ha jugado. Aviso al completar una longitud y al completar todo el diccionario.
- Solo se aceptan palabras del diccionario: si no existe, avisa y no gasta el intento.
- Colores:
  - Verde: la letra va ahí; en azul si la palabra la tiene más de una vez.
  - Amarillo: está en otro sitio, y en esa fila aún queda alguna sin poner en verde.
  - Gris: no está, o ya están en verde todas las que hay.
- Al perder o rendirse, la palabra queda escrita bajo el tablero hasta empezar otra, con un enlace «¿Qué significa?» al diccionario de la RAE (también en la ventana de fin de partida).
- Cursor en las casillas: se puede tocar cualquier hueco para escribir o corregir; en el ordenador, flechas, retroceso y suprimir.
- Cronómetro por intento y por partida. Empieza con la primera letra, se para al cambiar de pestaña o tras 2 minutos sin tocar nada, y vuelve a cero al recargar si no se ha enviado ningún intento.

### Jugadores y estadísticas
- Varios jugadores por navegador, solo con nombre y sin contraseña. Cada uno ve solo sus partidas y estadísticas.
- Botón con la inicial para cambiar, añadir o borrar jugadores.
- Estadísticas generales, por longitud y por letra, con tiempos más rápido y más lento.
- «Limpiar datos» borra todo lo de la app en ese navegador.
- Menú oculto (5 toques seguidos en el título) para borrar las estadísticas de una longitud o de todas.

### Pantalla
- Formato móvil y formato de escritorio con paneles laterales, elegido solo según el tamaño de pantalla.
- Tema claro u oscuro, como el navegador o elegido a mano.
- Compartir el resultado con emojis.
- Icono redondo (M blanca sobre verde) en la pestaña, y en favoritos y pantalla de inicio del móvil (iconos PNG y `manifest.webmanifest` en `public/`). Añadida a la pantalla de inicio, se abre a pantalla completa como una app.

### Publicación
- `npm run build`: web en `dist/` para Netlify o cualquier alojamiento estático.
- `npm run build:unico`: todo en un único `adivinapp.html` que se abre con doble clic, sin servidor.
