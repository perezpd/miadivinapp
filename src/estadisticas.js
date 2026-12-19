// Cálculo de estadísticas a partir del registro de partidas terminadas.
//
// Cada partida del registro:
//   { f: fecha (ms), n: longitud, id: número de palabra,
//     r: 'g' ganada | 'p' perdida | 'a' abandonada,
//     i: intentos (palabras sin tildes), c: colores de cada intento ('vagg…'),
//     t: tiempo acumulado al enviar cada intento (ms), tt: tiempo total (ms) }

import { intentosPara } from './juego.js';

export function calcular(registro, n = null) {
  const partidas = n === null ? registro : registro.filter((p) => p.n === n);
  const max = n === null ? 6 : intentosPara(n);

  const e = {
    jugadas: partidas.length,
    ganadas: 0,
    porcentaje: 0,
    intentos: 0,
    mediaIntentos: null,
    distribucion: Array(max).fill(0),
    racha: 0,
    mejorRacha: 0,
    letras: { total: 0, v: 0, a: 0, g: 0 },
    porLetra: {},
    masRapida: null,
    masLenta: null,
    mediaGanada: null,
    intentoMasRapido: null,
    mediaIntento: null,
  };

  let intentosEnAciertos = 0;
  let tiempoGanadas = 0;
  let tiempoIntentos = 0;
  let numIntentosConTiempo = 0;

  for (const p of partidas) {
    e.intentos += p.i.length;
    if (p.r === 'g') {
      e.ganadas++;
      intentosEnAciertos += p.i.length;
      e.distribucion[p.i.length - 1]++;
      e.racha++;
      e.mejorRacha = Math.max(e.mejorRacha, e.racha);
      tiempoGanadas += p.tt;
      if (!e.masRapida || p.tt < e.masRapida.ms) e.masRapida = { ms: p.tt, f: p.f };
      if (!e.masLenta || p.tt > e.masLenta.ms) e.masLenta = { ms: p.tt, f: p.f };
    } else {
      e.racha = 0;
    }

    p.i.forEach((palabra, k) => {
      const colores = p.c[k];
      for (let j = 0; j < palabra.length; j++) {
        const letra = palabra[j];
        const color = colores[j];
        e.letras.total++;
        e.letras[color]++;
        const l = (e.porLetra[letra] ??= { usos: 0, v: 0, a: 0, g: 0 });
        l.usos++;
        l[color]++;
      }
      const ms = p.t[k] - (k > 0 ? p.t[k - 1] : 0);
      tiempoIntentos += ms;
      numIntentosConTiempo++;
      if (e.intentoMasRapido === null || ms < e.intentoMasRapido) e.intentoMasRapido = ms;
    });
  }

  if (e.jugadas) e.porcentaje = Math.round((100 * e.ganadas) / e.jugadas);
  if (e.ganadas) {
    e.mediaIntentos = intentosEnAciertos / e.ganadas;
    e.mediaGanada = tiempoGanadas / e.ganadas;
  }
  if (numIntentosConTiempo) e.mediaIntento = tiempoIntentos / numIntentosConTiempo;
  return e;
}
