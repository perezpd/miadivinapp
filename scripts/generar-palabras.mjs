// Genera src/listas/validas-N.txt y src/listas/soluciones-N.txt a partir de datos/fuentes.
//
// - Válidas: todas las formas del diccionario Hunspell (raíces más sus sufijos y prefijos),
//   sin tildes, en minúsculas, una por línea.
// - Soluciones: raíces del diccionario que además están entre las palabras más frecuentes,
//   con su tilde. La lista solo crece: se conserva el orden del archivo anterior, las nuevas
//   se añaden al final y las que ya no pasan el filtro se marcan con «-» delante (retiradas).
//
// Uso: node scripts/generar-palabras.mjs [--informe]

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { normalizar } from '../src/texto.js';

const RAIZ = new URL('..', import.meta.url).pathname;
const FUENTES = RAIZ + 'datos/fuentes/';
const LISTAS = RAIZ + 'src/listas/';
const LONGITUDES = [4, 5, 6, 7, 8, 9, 10];
const TOP_FRECUENCIA = 20000;
const SOLO_LETRAS = /^[a-záéíóúüñ]+$/;
const informe = process.argv.includes('--informe');

// --- Reglas de afijos -------------------------------------------------------
const reglas = new Map();
for (const linea of readFileSync(FUENTES + 'es.aff', 'utf8').split('\n')) {
  const p = linea.trim().split(/\s+/);
  if (p[0] !== 'SFX' && p[0] !== 'PFX') continue;
  if (p.length === 4 && /^\d+$/.test(p[3]) && (p[2] === 'Y' || p[2] === 'N')) {
    reglas.set(p[1], { tipo: p[0], combinable: p[2] === 'Y', casos: [] });
    continue;
  }
  const regla = reglas.get(p[1]);
  if (!regla || p.length < 4) continue;
  const [anadir, banderas = ''] = p[3].split('/');
  const cond = p[4] && p[4] !== '.' ? p[4] : '.';
  regla.casos.push({
    quitar: p[2] === '0' ? '' : p[2],
    anadir: anadir === '0' ? '' : anadir,
    banderas,
    cond: new RegExp(regla.tipo === 'SFX' ? `(?:${cond})$` : `^(?:${cond})`, 'u'),
  });
}

function* aplicar(palabra, banderas) {
  for (const b of banderas) {
    const regla = reglas.get(b);
    if (!regla) continue;
    for (const c of regla.casos) {
      if (!c.cond.test(palabra)) continue;
      if (regla.tipo === 'SFX' && palabra.endsWith(c.quitar)) {
        yield [palabra.slice(0, palabra.length - c.quitar.length) + c.anadir, c.banderas];
      } else if (regla.tipo === 'PFX' && palabra.startsWith(c.quitar)) {
        yield [c.anadir + palabra.slice(c.quitar.length), c.banderas];
      }
    }
  }
}

// --- Diccionario ------------------------------------------------------------
const validas = new Set();
const raices = new Map(); // normalizada -> { forma con tilde, tiene banderas }
const entradas = readFileSync(FUENTES + 'es.dic', 'utf8').split('\n').slice(1);
for (const linea of entradas) {
  const [palabra, banderas = ''] = linea.split('\t')[0].trim().split('/');
  if (!palabra || !SOLO_LETRAS.test(palabra)) continue; // fuera nombres propios y siglas
  const formas = [palabra];
  const prefijos = [...banderas].filter((b) => reglas.get(b)?.tipo === 'PFX').join('');
  for (const [f1, b1] of aplicar(palabra, banderas)) {
    formas.push(f1);
    for (const [f2] of aplicar(f1, b1 + prefijos)) formas.push(f2);
  }
  for (const f of formas) if (SOLO_LETRAS.test(f)) validas.add(normalizar(f));
  const n = normalizar(palabra);
  const previa = raices.get(n);
  if (!previa || (!previa.banderas && banderas)) raices.set(n, { forma: palabra, banderas });
}

// --- Frecuencia y exclusiones -----------------------------------------------
const frecuentes = new Set(
  readFileSync(FUENTES + 'es_50k.txt', 'utf8')
    .split('\n')
    .slice(0, TOP_FRECUENCIA)
    .map((l) => normalizar(l.split(' ')[0])),
);
const leerLista = (nombre) =>
  new Set(
    readFileSync(RAIZ + 'datos/' + nombre, 'utf8')
      .split('\n')
      .map((l) => l.replace(/#.*/, '').trim())
      .filter(Boolean)
      .map(normalizar),
  );
const excluidas = leerLista('excluidas.txt');
const incluidas = leerLista('incluidas.txt');
// Solo para aceptar intentos; no se convierten en candidatas a solución.
for (const w of leerLista('validas-extra.txt')) validas.add(w);

function esCandidata(n, { banderas }) {
  if (excluidas.has(n)) return false;
  if (incluidas.has(n)) return true;
  if (!frecuentes.has(n)) return false;
  // Las entradas sin banderas suelen ser formas verbales sueltas (estaré, hazlo, dirías).
  if (!banderas) return false;
  // Adverbios en -mente: demasiados y poco interesantes.
  if (n.endsWith('mente')) return false;
  return true;
}

// --- Escritura ----------------------------------------------------------------
let total = 0;
for (const n of LONGITUDES) {
  const val = [...validas].filter((w) => w.length === n);
  const candidatas = new Map();
  for (const [w, info] of raices) if (w.length === n && esCandidata(w, info)) candidatas.set(w, info.forma);

  const archivo = `${LISTAS}soluciones-${n}.txt`;
  const previas = existsSync(archivo) ? readFileSync(archivo, 'utf8').split('\n').filter(Boolean) : [];
  const vistas = new Set();
  const salida = previas.map((linea) => {
    const forma = linea.replace(/^-/, '');
    const norm = normalizar(forma);
    vistas.add(norm);
    return candidatas.has(norm) ? candidatas.get(norm) : '-' + forma;
  });
  const nuevas = [...candidatas.keys()].filter((w) => !vistas.has(w));
  barajar(nuevas, n);
  for (const w of nuevas) salida.push(candidatas.get(w));

  // Toda solución activa ha de ser válida.
  for (const s of salida) if (!s.startsWith('-')) validas.add(normalizar(s));
  const valFinal = [...validas].filter((w) => w.length === n).sort();

  writeFileSync(`${LISTAS}validas-${n}.txt`, valFinal.join('\n') + '\n');
  writeFileSync(archivo, salida.join('\n') + '\n');
  const activas = salida.filter((s) => !s.startsWith('-')).length;
  total += activas;
  console.log(`${n} letras: ${val.length} válidas, ${activas} soluciones (${nuevas.length} nuevas, ${salida.length - activas} retiradas)`);
  if (informe) console.log('   ' + nuevas.slice(0, 40).map((w) => candidatas.get(w)).join(' '));
}
console.log(`Total de soluciones: ${total}`);

// Barajado determinista para que regenerar dé siempre el mismo orden.
function barajar(lista, semilla) {
  let s = semilla * 2654435761;
  const azar = () => ((s = (s * 1103515245 + 12345) >>> 0) / 2 ** 32);
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
}
