// Elección de palabra, progreso por longitud y enlaces para compartir.
// No revela nunca qué palabras se han jugado: solo responde cuántas y elige una nueva.

/**
 * Lee un archivo de soluciones. Cada línea es una palabra con su número fijo (la línea).
 * Las retiradas empiezan por «-» y quedan como null para no mover los números.
 */
export function leerSoluciones(texto) {
  return texto
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => (l.startsWith('-') ? null : l.trim()));
}

export const activas = (soluciones) => soluciones.filter(Boolean).length;

/** Conjunto de números jugados, guardado como mapa de bits en base64. */
export class Jugadas {
  constructor(bits = new Uint8Array(0)) {
    this.bits = bits;
  }

  static desdeTexto(texto) {
    if (!texto) return new Jugadas();
    const bin = atob(texto);
    return new Jugadas(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }

  aTexto() {
    return btoa(String.fromCharCode(...this.bits));
  }

  tiene(id) {
    return ((this.bits[id >> 3] ?? 0) & (1 << (id & 7))) !== 0;
  }

  marcar(id) {
    const byte = id >> 3;
    if (byte >= this.bits.length) {
      const mayor = new Uint8Array(byte + 1);
      mayor.set(this.bits);
      this.bits = mayor;
    }
    this.bits[byte] |= 1 << (id & 7);
  }

  /** Cuántas de las soluciones activas están jugadas. */
  contar(soluciones) {
    let n = 0;
    soluciones.forEach((s, id) => {
      if (s && this.tiene(id)) n++;
    });
    return n;
  }
}

/** Número de una solución activa no jugada, al azar, o null si están todas jugadas. */
export function elegir(soluciones, jugadas, azar = Math.random) {
  const libres = [];
  soluciones.forEach((s, id) => {
    if (s && !jugadas.tiene(id)) libres.push(id);
  });
  if (libres.length === 0) return null;
  return libres[Math.floor(azar() * libres.length)];
}

// Código de compartir: longitud y número mezclados para que no se lean a simple vista.
const MULT = 7919;
const SUMA = 104729;

export function codigoCompartir(n, id) {
  return ((id * 16 + n) * MULT + SUMA).toString(36);
}

/** @returns {{n: number, id: number} | null} */
export function leerCodigo(codigo) {
  if (!/^[0-9a-z]{1,12}$/.test(codigo ?? '')) return null;
  const v = parseInt(codigo, 36) - SUMA;
  if (v < 0 || v % MULT !== 0) return null;
  const x = v / MULT;
  return { n: x % 16, id: Math.floor(x / 16) };
}
