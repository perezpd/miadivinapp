import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { evaluar, estadoTeclado, intentosPara, codigoColores, LONGITUDES } from '../src/juego.js';
import { Reloj, formatearTiempo } from '../src/reloj.js';
import { leerSoluciones, Jugadas, elegir, codigoCompartir, leerCodigo, activas } from '../src/seleccion.js';
import { calcular } from '../src/estadisticas.js';
import { normalizar } from '../src/texto.js';

const ver = (sol, int) => evaluar(sol, int).map((c) => c.estado[0] + (c.repetida ? '*' : '')).join(' ');

test('colores: ejemplos del plan', () => {
  // c = correcta, p = presente, a = ausente, * = letra azul (repetida en la solución)
  assert.equal(ver('pasta', 'salsa'), 'p c* a p c*');
  assert.equal(ver('pasta', 'plato'), 'c a p c a');
  assert.equal(ver('cerca', 'costa'), 'c* a a a c');
});

test('colores: amarillo mientras quede alguna sin poner en verde', () => {
  // perro / arroz: la R central es verde (y azul, perro tiene dos), la otra R y la O amarillas
  assert.equal(ver('perro', 'arroz'), 'a p c* p a');
  // «llama» frente a «palas»: las dos L amarillas aunque palas solo tenga una
  assert.equal(ver('palas', 'llama'), 'p p p a p');
  // la única S ya está en verde: las otras S salen grises
  assert.equal(ver('pasta', 'sesos'), 'a a c a a');
  assert.equal(ver('pasta', 'pasos'), 'c c* c a a');
  // hurra: la única H ya está en verde, la segunda H gris
  assert.equal(ver('hurra', 'hucha'), 'c c a a c');
  // hurra: una A sin colocar, las dos copias amarillas
  assert.equal(ver('hurra', 'armas'), 'p p a p a');
  // hurra tiene dos R y una está en verde: la otra sigue amarilla
  assert.equal(ver('hurra', 'arreo'), 'p p c* a a');
  // perro / error: solo la R central es verde; quedan R por poner, las otras amarillas
  assert.equal(ver('perro', 'error'), 'p p c* p p');
  // acierto total
  assert.equal(ver('plato', 'plato'), 'c c c c c');
  // ñ distinta de n
  assert.equal(ver('niño', 'nino'), 'c c a c'); // la N tercera no es la Ñ, y la única N ya está en verde
});

test('colores: la letra azul aparece aunque el intento la tenga una sola vez', () => {
  const r = evaluar('cerca', 'cobra');
  assert.equal(r[0].estado, 'correcta');
  assert.equal(r[0].repetida, true);
  assert.equal(r[3].repetida, false); // la R de cerca solo está una vez
});

test('teclado: se queda con la mejor pista', () => {
  const t = estadoTeclado([evaluar('pasta', 'salsa'), evaluar('pasta', 'pasta')]);
  assert.equal(t.s, 'correcta');
  assert.equal(t.l, 'ausente');
});

test('intentos por longitud', () => {
  assert.deepEqual(LONGITUDES.map(intentosPara), [6, 6, 5, 5, 5, 5, 5]);
  assert.equal(codigoColores(evaluar('pasta', 'plato')), 'vgavg');
});

test('normalizar quita tildes pero conserva la ñ', () => {
  assert.equal(normalizar('Árbol'), 'arbol');
  assert.equal(normalizar('pingüino'), 'pinguino');
  assert.equal(normalizar('AÑO'), 'año');
});

test('reloj: arranca con la primera pulsación y limita la inactividad', () => {
  let t = 0;
  const r = new Reloj({ limite: 120_000, ahora: () => t });
  t = 50_000;
  assert.equal(r.total(), 0); // aún no ha empezado
  r.actividad();
  t += 10_000;
  r.actividad();
  assert.equal(r.total(), 10_000);
  t += 600_000; // diez minutos sin tocar nada
  assert.equal(r.total(), 130_000); // solo suman dos
  assert.equal(r.inactivo, true);
  r.actividad();
  t += 1_000;
  assert.equal(r.total(), 131_000);
});

test('reloj: la pausa no cuenta y se reanuda con la siguiente pulsación', () => {
  let t = 0;
  const r = new Reloj({ acumulado: 5_000, ahora: () => t });
  r.actividad();
  t = 3_000;
  r.pausar();
  t = 100_000;
  assert.equal(r.total(), 8_000);
  r.actividad();
  t = 101_000;
  assert.equal(r.total(), 9_000);
});

test('formato de tiempo', () => {
  assert.equal(formatearTiempo(83_456), '1:23.4');
  assert.equal(formatearTiempo(3_723_000), '1:02:03.0');
  assert.equal(formatearTiempo(9_000, { decimas: false }), '0:09');
});

test('elección: no repite y avisa al completar', () => {
  const sol = leerSoluciones('casa\n-perro\ngato\n\nmesa\n');
  assert.equal(sol.length, 4);
  assert.equal(activas(sol), 3);
  const j = new Jugadas();
  const vistas = new Set();
  for (let k = 0; k < 3; k++) {
    const id = elegir(sol, j);
    assert.notEqual(id, 1, 'nunca sale una retirada');
    assert.ok(!vistas.has(id));
    vistas.add(id);
    j.marcar(id);
  }
  assert.equal(elegir(sol, j), null);
  assert.equal(j.contar(sol), 3);
  const copia = Jugadas.desdeTexto(j.aTexto());
  assert.equal(copia.contar(sol), 3);
});

test('jugadas: números grandes', () => {
  const j = new Jugadas();
  j.marcar(1100);
  assert.ok(j.tiene(1100));
  assert.ok(!j.tiene(1099));
  assert.ok(Jugadas.desdeTexto(j.aTexto()).tiene(1100));
});

test('código de compartir: ida y vuelta, y rechaza basura', () => {
  for (const n of LONGITUDES) {
    for (const id of [0, 1, 77, 1112]) assert.deepEqual(leerCodigo(codigoCompartir(n, id)), { n, id });
  }
  assert.equal(leerCodigo('zzzz'), null);
  assert.equal(leerCodigo(''), null);
  assert.equal(leerCodigo('<script>'), null);
});

test('estadísticas: totales, rachas, tiempos y letras', () => {
  const reg = [
    { f: 1, n: 5, id: 0, r: 'g', i: ['plato', 'pasta'], c: ['vgavg', 'vvvvv'], t: [10_000, 25_000], tt: 25_000 },
    { f: 2, n: 5, id: 1, r: 'p', i: ['salsa'], c: ['ggggg'], t: [4_000], tt: 4_000 },
    { f: 3, n: 7, id: 0, r: 'g', i: ['ventana'], c: ['vvvvvvv'], t: [60_000], tt: 60_000 },
    { f: 4, n: 5, id: 2, r: 'g', i: ['cerca'], c: ['vvvvv'], t: [3_000], tt: 3_000 },
  ];
  const g = calcular(reg);
  assert.equal(g.jugadas, 4);
  assert.equal(g.ganadas, 3);
  assert.equal(g.porcentaje, 75);
  assert.equal(g.mejorRacha, 2);
  assert.equal(g.racha, 2);
  assert.deepEqual(g.masRapida, { ms: 3_000, f: 4 });
  assert.deepEqual(g.masLenta, { ms: 60_000, f: 3 });
  assert.equal(g.intentoMasRapido, 3_000);
  assert.equal(g.letras.total, 27);

  const cinco = calcular(reg, 5);
  assert.equal(cinco.jugadas, 3);
  assert.deepEqual(cinco.distribucion, [1, 1, 0, 0, 0, 0]);
  assert.equal(cinco.masLenta.ms, 25_000); // la perdida no cuenta para récords
  assert.equal(cinco.porLetra.p.v, 2);
  assert.equal(calcular(reg, 7).distribucion.length, 5);
});

test('listas generadas: cada solución activa es válida y sin palabras excluidas', () => {
  const excluidas = new Set(
    readFileSync(new URL('../datos/excluidas.txt', import.meta.url), 'utf8')
      .split('\n')
      .map((l) => l.replace(/#.*/, '').trim())
      .filter(Boolean)
      .map(normalizar),
  );
  for (const n of LONGITUDES) {
    const leer = (tipo) => readFileSync(new URL(`../src/listas/${tipo}-${n}.txt`, import.meta.url), 'utf8');
    const validas = new Set(leer('validas').split('\n').filter(Boolean));
    const sol = leerSoluciones(leer('soluciones')).filter(Boolean);
    assert.ok(sol.length >= 400, `${n} letras: pocas soluciones (${sol.length})`);
    for (const s of sol) {
      const norm = normalizar(s);
      assert.equal(norm.length, n, s);
      assert.ok(validas.has(norm), `${s} no está en válidas`);
      assert.ok(!excluidas.has(norm), `${s} está excluida`);
    }
  }
});
