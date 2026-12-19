// Acceso a localStorage. Los datos de juego se guardan codificados para que no se lean
// a simple vista (no es cifrado: solo evita ver palabras jugadas al curiosear).
// Si el navegador no deja guardar (modo privado estricto), se usa memoria.

const PREFIJO = 'adivinapp:';
const CLAVE = 'adivinapp';

const memoria = new Map();
const almacen = (() => {
  try {
    const k = PREFIJO + 'prueba';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return {
      getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
      setItem: (k, v) => memoria.set(k, String(v)),
      removeItem: (k) => memoria.delete(k),
    };
  }
})();

function ofuscar(texto) {
  const bytes = new TextEncoder().encode(texto);
  for (let i = 0; i < bytes.length; i++) bytes[i] ^= CLAVE.charCodeAt(i % CLAVE.length);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function desofuscar(texto) {
  const bytes = Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));
  for (let i = 0; i < bytes.length; i++) bytes[i] ^= CLAVE.charCodeAt(i % CLAVE.length);
  return new TextDecoder().decode(bytes);
}

/** Texto plano (tema, longitud…). */
export function leerTexto(clave) {
  return almacen.getItem(PREFIJO + clave);
}

export function guardarTexto(clave, valor) {
  if (valor === null || valor === undefined) almacen.removeItem(PREFIJO + clave);
  else almacen.setItem(PREFIJO + clave, valor);
}

// Los datos de juego van separados por jugador: «adivinapp:j3:registro».
// Sin jugador elegido se usan las claves antiguas, sin prefijo de jugador.
let jugador = '';
const claveJuego = (clave, id = jugador) => PREFIJO + (id ? `j${id}:` : '') + clave;

/** A partir de aquí, leer/guardar/borrar usan los datos de este jugador. */
export function usarJugador(id) {
  jugador = id ? String(id) : '';
}

/** Datos de juego, codificados. Devuelve `porDefecto` si no hay nada o está dañado. */
export function leer(clave, porDefecto = null) {
  const crudo = almacen.getItem(claveJuego(clave));
  if (crudo === null) return porDefecto;
  try {
    return JSON.parse(desofuscar(crudo));
  } catch {
    return porDefecto;
  }
}

export function guardar(clave, valor) {
  try {
    almacen.setItem(claveJuego(clave), ofuscar(JSON.stringify(valor)));
  } catch (error) {
    console.warn('No se pudo guardar', clave, error);
  }
}

export function borrar(clave) {
  almacen.removeItem(claveJuego(clave));
}

/** Borra todas las claves de la app que empiezan por `prefijo` (vacío: todas). */
function borrarConPrefijo(prefijo) {
  const completo = PREFIJO + prefijo;
  if (almacen !== localStorage) {
    for (const k of [...memoria.keys()]) if (k.startsWith(completo)) memoria.delete(k);
    return;
  }
  const claves = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(completo)) claves.push(k);
  }
  for (const k of claves) localStorage.removeItem(k);
}

/** Borra todos los datos de un jugador. */
export const borrarDatosJugador = (id) => borrarConPrefijo(`j${id}:`);

/** Borra todo lo que la app guarda en este navegador. */
export const borrarTodo = () => borrarConPrefijo('');

/** Pasa los datos guardados antes de que hubiera jugadores al jugador indicado. */
export function moverDatosAntiguos(claves, id) {
  for (const clave of claves) {
    const crudo = almacen.getItem(claveJuego(clave, ''));
    if (crudo === null) continue;
    if (almacen.getItem(claveJuego(clave, id)) === null) almacen.setItem(claveJuego(clave, id), crudo);
    almacen.removeItem(claveJuego(clave, ''));
  }
}

export { ofuscar, desofuscar };
