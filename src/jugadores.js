// Jugadores de este navegador: solo un nombre, sin contraseña. Cada uno tiene sus
// propias partidas, palabras jugadas y estadísticas (ver guardado.js).
import { leerTexto, guardarTexto, guardar, usarJugador, moverDatosAntiguos, borrarDatosJugador } from './guardado.js';
import { LONGITUDES } from './juego.js';

export const MAX_NOMBRE = 20;

/** @returns {{id: number, nombre: string}[]} */
export function lista() {
  try {
    const l = JSON.parse(leerTexto('jugadores') ?? '[]');
    return Array.isArray(l) ? l.filter((j) => Number.isInteger(j?.id) && typeof j.nombre === 'string') : [];
  } catch {
    return [];
  }
}

/** Jugador elegido la última vez (o el primero si no consta). */
export function actual() {
  const l = lista();
  const id = Number(leerTexto('jugador'));
  return l.find((j) => j.id === id) ?? l[0] ?? null;
}

/** Borra un jugador y sus datos. Si era el elegido, pasa al primero que quede (o a ninguno). */
export function borrarJugador(id) {
  const eraActual = actual()?.id === id;
  borrarDatosJugador(id);
  const resto = lista().filter((j) => j.id !== id);
  guardarTexto('jugadores', JSON.stringify(resto));
  if (eraActual) {
    if (resto.length) elegirJugador(resto[0].id);
    else {
      guardarTexto('jugador', null);
      usarJugador(null);
    }
  }
}

export function elegirJugador(id) {
  guardarTexto('jugador', String(id));
  usarJugador(id);
}

export const limpiarNombre = (nombre) => String(nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOMBRE);

/** Comprueba un nombre nuevo. Devuelve el texto del problema, o null si vale. */
export function problemaNombre(nombre) {
  const limpio = limpiarNombre(nombre);
  if (!limpio) return 'Escribe un nombre';
  if (lista().some((j) => j.nombre.toLocaleLowerCase('es') === limpio.toLocaleLowerCase('es'))) return 'Ya hay un jugador con ese nombre';
  return null;
}

/** Crea un jugador y lo deja elegido. El primero se queda con los datos de antes de haber jugadores. */
export function crearJugador(nombre) {
  const l = lista();
  const id = l.reduce((m, j) => Math.max(m, j.id), 0) + 1;
  const jugador = { id, nombre: limpiarNombre(nombre) };
  if (!l.length) {
    const claves = ['registro'];
    for (const n of LONGITUDES) claves.push(`partida-${n}`, `jugadas-${n}`, `vueltas-${n}`, `completada-${n}`);
    moverDatosAntiguos(claves, id);
    const longitud = leerTexto('longitud');
    if (longitud) {
      usarJugador(id);
      guardar('longitud', Number(longitud));
      guardarTexto('longitud', null);
    }
  }
  guardarTexto('jugadores', JSON.stringify([...l, jugador]));
  elegirJugador(id);
  return jugador;
}
