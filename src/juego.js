// Reglas del juego, sin tocar la pantalla. Las palabras llegan ya normalizadas (sin tildes).

export const LONGITUDES = [4, 5, 6, 7, 8, 9, 10];
export const LONGITUD_INICIAL = 5;

/** Intentos disponibles según la longitud de la palabra. */
export const intentosPara = (n) => (n <= 5 ? 6 : 5);

/**
 * Colorea un intento frente a la solución.
 * - Verde: la letra va ahí. Marcada como «repetida» (letra azul) si la solución la tiene más de una vez.
 * - Amarillo: la solución la tiene en otro sitio y, en esta fila, aún queda alguna aparición
 *   suya sin poner en verde. Se pinta en todas las copias, sin contar cuántas hay.
 * - Gris: la solución no la tiene, o todas sus apariciones ya están en verde en esta fila.
 * @returns {{letra: string, estado: 'correcta'|'presente'|'ausente', repetida: boolean}[]}
 */
export function evaluar(solucion, intento) {
  const verdes = new Map();
  for (let i = 0; i < intento.length; i++) {
    if (intento[i] === solucion[i]) verdes.set(intento[i], (verdes.get(intento[i]) ?? 0) + 1);
  }
  return [...intento].map((letra, i) => {
    const total = contar(solucion, letra);
    if (letra === solucion[i]) return { letra, estado: 'correcta', repetida: total > 1 };
    const quedan = total - (verdes.get(letra) ?? 0);
    return { letra, estado: quedan > 0 ? 'presente' : 'ausente', repetida: false };
  });
}

function contar(palabra, letra) {
  let n = 0;
  for (const c of palabra) if (c === letra) n++;
  return n;
}

const PRIORIDAD = { ausente: 1, presente: 2, correcta: 3 };

/** Mejor pista conocida de cada letra, para colorear el teclado. */
export function estadoTeclado(evaluaciones) {
  const teclas = {};
  for (const fila of evaluaciones) {
    for (const { letra, estado } of fila) {
      if (!teclas[letra] || PRIORIDAD[estado] > PRIORIDAD[teclas[letra]]) teclas[letra] = estado;
    }
  }
  return teclas;
}

/** Código compacto de colores de un intento: v (verde), a (amarillo), g (gris). */
export const codigoColores = (evaluacion) =>
  evaluacion.map(({ estado }) => (estado === 'correcta' ? 'v' : estado === 'presente' ? 'a' : 'g')).join('');
