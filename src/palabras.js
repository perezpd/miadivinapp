// Listas de palabras. De dónde salen lo decide el build: archivos aparte (normal)
// o incrustadas en el código (archivo único). Ver vite.config.js.
import { leerSoluciones } from './seleccion.js';
import { textoLista } from '@listas';

const cache = new Map();

function descargar(nombre) {
  if (!cache.has(nombre)) {
    const promesa = textoLista(nombre);
    promesa.catch(() => cache.delete(nombre)); // permite reintentar
    cache.set(nombre, promesa);
  }
  return cache.get(nombre);
}

const solucionesCache = new Map();
const validasCache = new Map();

/** Soluciones de una longitud: array por número; las retiradas son null. */
export async function soluciones(n) {
  if (!solucionesCache.has(n)) solucionesCache.set(n, leerSoluciones(await descargar(`soluciones-${n}`)));
  return solucionesCache.get(n);
}

/** Palabras aceptadas como intento, sin tildes. */
export async function validas(n) {
  if (!validasCache.has(n)) validasCache.set(n, new Set((await descargar(`validas-${n}`)).split('\n')));
  return validasCache.get(n);
}
