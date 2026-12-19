import './estilos.css';
import { LONGITUDES, LONGITUD_INICIAL, intentosPara, evaluar, estadoTeclado, codigoColores } from './juego.js';
import { Reloj, formatearTiempo } from './reloj.js';
import { Jugadas, elegir, activas, codigoCompartir, leerCodigo } from './seleccion.js';
import { calcular } from './estadisticas.js';
import { leer, guardar, borrar, leerTexto, guardarTexto, borrarTodo } from './guardado.js';
import { lista as listaJugadores, actual as jugadorActual, elegirJugador, crearJugador, problemaNombre, borrarJugador } from './jugadores.js';
import { aplicarTema, alternarTema, elegirTema, temaElegido, vigilarSistema } from './tema.js';
import { soluciones, validas } from './palabras.js';
import { normalizar } from './texto.js';

// ---------------------------------------------------------------------------
// Estado
// ---------------------------------------------------------------------------
const estado = {
  n: LONGITUD_INICIAL,
  val: null, // válidas de la longitud actual
  sol: null, // soluciones de la longitud actual
  partida: null, // { id, i: [], c: [], t: [], acumulado, r: null|'g'|'p'|'a', compartida }
  reloj: new Reloj(),
  escrito: [], // una letra por casilla de la fila actual ('' = hueco)
  cursor: 0, // casilla donde irá la siguiente letra
  ultima: -1, // casilla recién escrita (para la animación)
  bloqueado: false, // mientras se revela una fila
};

const $ = (sel) => document.querySelector(sel);

// Formato PC: mismo criterio que la media query de estilos.css.
const ESCRITORIO = matchMedia('(min-width: 1000px) and (min-height: 600px)');
const el = (etiqueta, props = {}, ...hijos) => {
  const nodo = Object.assign(document.createElement(etiqueta), props);
  for (const h of hijos) if (h !== null && h !== undefined && h !== false) nodo.append(h);
  return nodo;
};

// ---------------------------------------------------------------------------
// Guardado
// ---------------------------------------------------------------------------
const jugadasDe = (n) => Jugadas.desdeTexto(leer(`jugadas-${n}`, ''));
const guardarJugadas = (n, j) => guardar(`jugadas-${n}`, j.aTexto());
const registro = () => leer('registro', []);
const vueltas = (n) => leer(`vueltas-${n}`, 0);

function guardarPartida() {
  const p = estado.partida;
  if (!p) return;
  p.acumulado = Math.round(estado.reloj.total());
  guardar(`partida-${estado.n}`, p);
}

const jugando = () => estado.partida && estado.partida.r === null;
const solucion = () => estado.sol[estado.partida.id];
const solucionNorm = () => normalizar(solucion());

// ---------------------------------------------------------------------------
// Partidas
// ---------------------------------------------------------------------------
async function cargarLongitud(n) {
  guardarPartida();
  estado.reloj.pausar();
  estado.n = n;
  vaciarEscrito();
  guardar('longitud', n);
  pintarLongitudes();
  try {
    const [sol, val] = await Promise.all([soluciones(n), validas(n)]);
    if (estado.n !== n) return false; // se cambió de longitud mientras cargaba
    estado.sol = sol;
    estado.val = val;
  } catch (error) {
    console.error(error);
    aviso('No se pudieron cargar las palabras. Revisa la conexión y recarga.', 5000);
    return false;
  }
  const p = leer(`partida-${n}`);
  estado.partida = p && estado.sol[p.id] ? p : null;
  // Sin ningún intento enviado no hay nada que conservar: el tiempo vuelve a cero.
  if (estado.partida && estado.partida.r === null && !estado.partida.i.length) estado.partida.acumulado = 0;
  estado.reloj = new Reloj({ acumulado: estado.partida?.acumulado ?? 0 });
  return true;
}

async function cambiarLongitud(n) {
  if (!(await cargarLongitud(n))) return;
  if (!estado.partida) nuevaPartida();
  else pintar();
}

function nuevaPartida() {
  const n = estado.n;
  const j = jugadasDe(n);
  const total = activas(estado.sol);
  const hechas = j.contar(estado.sol);
  if (leer(`completada-${n}`) !== null && hechas < total) {
    aviso(`Hay ${total - hechas} palabras nuevas de ${n} letras`, 3500);
    borrar(`completada-${n}`);
  }
  const id = elegir(estado.sol, j);
  if (id === null) {
    estado.partida = null;
    borrar(`partida-${n}`);
    pintar();
    return;
  }
  iniciar(id);
}

function iniciar(id, compartida = false) {
  estado.partida = { id, i: [], c: [], t: [], acumulado: 0, r: null, compartida };
  estado.reloj = new Reloj();
  vaciarEscrito();
  guardarPartida();
  pintar();
}

function vaciarEscrito() {
  estado.escrito = Array(estado.n).fill('');
  estado.cursor = 0;
  estado.ultima = -1;
}

/** Tras escribir: el siguiente hueco a la derecha; si no hay, el primero libre; si está llena, avanza una. */
function siguienteHueco(desde) {
  const e = estado.escrito;
  for (let k = desde + 1; k < e.length; k++) if (!e[k]) return k;
  const libre = e.indexOf('');
  return libre >= 0 ? libre : Math.min(desde + 1, e.length - 1);
}

const puedeEscribir = () => jugando() && !estado.bloqueado && !document.querySelector('dialog[open]');

function pulsar(tecla) {
  if (!puedeEscribir()) return;
  // El tiempo empieza con la primera letra; después cualquier tecla lo reanuda.
  const esLetra = !['enviar', 'borrar', 'suprimir', 'izquierda', 'derecha'].includes(tecla);
  if (esLetra || estado.reloj.total() > 0) estado.reloj.actividad();
  const e = estado.escrito;
  const n = estado.n;
  estado.ultima = -1;
  if (tecla === 'enviar') return enviar();
  if (tecla === 'borrar') {
    // Borra la letra del cursor; si está vacío, retrocede y borra la anterior.
    if (!e[estado.cursor] && estado.cursor > 0) estado.cursor--;
    e[estado.cursor] = '';
  } else if (tecla === 'suprimir') {
    e[estado.cursor] = '';
  } else if (tecla === 'izquierda') {
    estado.cursor = Math.max(0, estado.cursor - 1);
  } else if (tecla === 'derecha') {
    estado.cursor = Math.min(n - 1, estado.cursor + 1);
  } else {
    e[estado.cursor] = tecla;
    estado.ultima = estado.cursor;
    estado.cursor = siguienteHueco(estado.cursor);
  }
  pintarTablero();
}

/** Tocar un hueco de la fila actual lleva ahí el cursor. */
function ponerCursor(k) {
  if (!puedeEscribir()) return;
  estado.cursor = k;
  estado.ultima = -1;
  pintarTablero();
}

function enviar() {
  const p = estado.partida;
  const w = estado.escrito.join('');
  if (estado.escrito.some((x) => !x)) {
    estado.cursor = estado.escrito.indexOf('');
    pintarTablero();
    return rechazar('Faltan letras');
  }
  // Lo que no está en el diccionario no gasta el intento: se avisa y la fila se queda para corregirla.
  if (!estado.val.has(w)) return rechazar('No está en el diccionario');

  const sol = solucionNorm();
  p.i.push(w);
  p.c.push(codigoColores(evaluar(sol, w)));
  p.t.push(Math.round(estado.reloj.total()));
  vaciarEscrito();

  const fila = p.i.length - 1;
  if (w === sol) terminar('g', { revelar: fila });
  else if (p.i.length >= intentosPara(estado.n)) terminar('p', { revelar: fila });
  else {
    guardarPartida();
    pintar({ revelar: fila });
  }
}

function rechazar(texto) {
  aviso(texto);
  const fila = $('#tablero').children[estado.partida.i.length];
  fila?.classList.remove('agitar');
  void fila?.offsetWidth;
  fila?.classList.add('agitar');
}

/** Cierra la partida, la apunta en el registro y marca la palabra como jugada. */
async function terminar(r, { revelar = null, silencioso = false } = {}) {
  const n = estado.n;
  const p = estado.partida;
  estado.reloj.pausar();
  p.r = r;
  const tt = Math.round(estado.reloj.total());

  const reg = registro();
  const antes = calcular(reg, n);
  reg.push({ f: Date.now(), n, id: p.id, r, i: p.i, c: p.c, t: p.t, tt });
  guardar('registro', reg);

  const j = jugadasDe(n);
  j.marcar(p.id);
  guardarJugadas(n, j);
  const completa = j.contar(estado.sol) >= activas(estado.sol);
  if (completa) guardar(`completada-${n}`, activas(estado.sol));
  guardarPartida();

  const todas = completa && (await Promise.all(LONGITUDES.map(longitudCompleta))).every(Boolean);
  const record = r === 'g' && antes.ganadas > 0 && tt < antes.masRapida.ms;

  pintar({ revelar });
  if (silencioso) return;
  estado.bloqueado = true;
  const espera = revelar === null ? 0 : estado.n * 90 + 600;
  setTimeout(() => {
    estado.bloqueado = false;
    mostrarFin({ r, tt, record, completa, todas });
  }, espera);
}

async function longitudCompleta(n) {
  const sol = await soluciones(n);
  return jugadasDe(n).contar(sol) >= activas(sol);
}

async function rendirse() {
  if (!jugando()) return;
  const ok = await confirmar('¿Te rindes? Verás la palabra y la partida contará como perdida.', 'Rendirme');
  if (ok) terminar('a');
}

async function volverAEmpezar() {
  const n = estado.n;
  const ok = await confirmar(
    `Empezarás otra vuelta a las palabras de ${n} letras. Tus estadísticas se conservan.`,
    'Empezar',
  );
  if (!ok) return;
  borrar(`jugadas-${n}`);
  borrar(`completada-${n}`);
  guardar(`vueltas-${n}`, vueltas(n) + 1);
  nuevaPartida();
}

/** Abre la palabra de un enlace compartido. */
async function abrirCompartida({ n, id }) {
  if (!(await cargarLongitud(n))) return;
  if (!estado.sol[id]) {
    aviso('Ese enlace ya no lleva a ninguna palabra');
    if (!estado.partida) nuevaPartida();
    else pintar();
    return;
  }
  const p = estado.partida;
  if (p && p.r === null && p.i.length > 0) {
    pintar();
    const ok = await confirmar(
      `Tienes una partida de ${n} letras a medias. Si juegas la palabra compartida, esa contará como abandonada.`,
      'Jugar la compartida',
    );
    if (!ok) return;
    await terminar('a', { silencioso: true });
  }
  iniciar(id, true);
}

// ---------------------------------------------------------------------------
// Pintado
// ---------------------------------------------------------------------------
function pintar(opciones = {}) {
  const completada = !estado.partida;
  $('#tablero').hidden = completada;
  $('#completado').hidden = !completada;
  pintarSolucion();
  if (completada) pintarCompletado();
  else pintarTablero(opciones);
  pintarTeclado();
  pintarEstado();
  pintarLongitudes();
  pintarPanel();
}

/** Enlace a la definición en el diccionario de la RAE (abre pestaña nueva). */
const enlaceRae = (palabra, texto = '¿Qué significa?') =>
  el('a', { className: 'enlace-rae', href: `https://dle.rae.es/${encodeURIComponent(palabra)}`, target: '_blank', rel: 'noopener', textContent: texto });

/** Si la partida se ha perdido o abandonado, la palabra queda escrita bajo el tablero. */
function pintarSolucion() {
  const linea = $('#solucion');
  const p = estado.partida;
  const perdida = p && (p.r === 'p' || p.r === 'a') && solucion();
  linea.hidden = !perdida;
  if (!perdida) return linea.replaceChildren();
  linea.replaceChildren('La palabra era ', el('strong', { textContent: solucion() }), ' · ', enlaceRae(solucion()));
}

const DESCRIPCION = {
  correcta: 'en su sitio',
  presente: 'está en otro sitio',
  ausente: 'no está',
};

function casilla(letra, ev, extra = '') {
  const clases = ['casilla'];
  let etiqueta = letra ? letra.toUpperCase() : 'vacía';
  if (ev) {
    clases.push(ev.estado);
    if (ev.repetida) clases.push('repetida');
    etiqueta += `, ${DESCRIPCION[ev.estado]}${ev.repetida ? ' y se repite' : ''}`;
  } else if (letra) {
    clases.push('llena');
  }
  if (extra) clases.push(extra);
  return el('div', { className: clases.join(' '), textContent: letra ?? '', role: 'gridcell', ariaLabel: etiqueta });
}

function pintarTablero({ revelar = null } = {}) {
  const tablero = $('#tablero');
  const p = estado.partida;
  const n = estado.n;
  const filas = intentosPara(n);
  const sol = solucionNorm();
  tablero.replaceChildren();
  for (let f = 0; f < filas; f++) {
    const fila = el('div', { className: 'fila', role: 'row' });
    fila.style.setProperty('--n', n);
    if (f === revelar) fila.classList.add('revelar');
    if (f < p.i.length) {
      evaluar(sol, p.i[f]).forEach((ev, k) => {
        const c = casilla(ev.letra, ev);
        c.style.setProperty('--i', k);
        fila.append(c);
      });
    } else {
      const actual = f === p.i.length && p.r === null;
      if (actual) fila.classList.add('actual');
      for (let k = 0; k < n; k++) {
        const extra = [];
        if (actual && k === estado.ultima) extra.push('nueva');
        if (actual && k === estado.cursor) extra.push('cursor');
        const c = casilla(actual ? estado.escrito[k] : '', null, extra.join(' '));
        if (actual) {
          if (k === estado.cursor) c.ariaLabel += ', cursor';
          c.addEventListener('click', () => ponerCursor(k));
        }
        fila.append(c);
      }
    }
    tablero.append(fila);
  }
  ajustarTamano();
}

function ajustarTamano() {
  const zona = $('#zona-tablero');
  const n = estado.n;
  const filas = intentosPara(n);
  const hueco = 5;
  const ancho = zona.clientWidth - 4;
  const linea = $('#solucion');
  const alto = zona.clientHeight - 20 - (linea.hidden ? 0 : linea.offsetHeight + 10);
  const maximo = ESCRITORIO.matches ? 72 : 64;
  const lado = Math.floor(Math.min(maximo, (ancho - hueco * (n - 1)) / n, (alto - hueco * (filas - 1)) / filas));
  $('#tablero').style.setProperty('--casilla', `${Math.max(lado, 24)}px`);
}

const FILAS_TECLADO = ['qwertyuiop', 'asdfghjklñ', ['enviar', ...'zxcvbnm', 'borrar']];

function crearTeclado() {
  const teclado = $('#teclado');
  for (const fila of FILAS_TECLADO) {
    const div = el('div', { className: 'teclado-fila' });
    for (const t of fila) {
      const especial = t === 'enviar' || t === 'borrar';
      const b = el('button', {
        type: 'button',
        className: 'tecla' + (especial ? ' ancha' : ''),
        textContent: t === 'enviar' ? 'Enviar' : t === 'borrar' ? '⌫' : t,
        ariaLabel: t === 'borrar' ? 'Borrar' : t === 'enviar' ? 'Enviar' : t.toUpperCase(),
      });
      b.dataset.tecla = t;
      b.addEventListener('click', () => {
        b.blur();
        if (t === 'enviar' && estado.partida && !jugando()) return otraPalabra();
        pulsar(t);
      });
      div.append(b);
    }
    teclado.append(div);
  }
}

function pintarTeclado() {
  const p = estado.partida;
  const sol = p ? solucionNorm() : '';
  const estados = p ? estadoTeclado(p.i.map((w) => evaluar(sol, w))) : {};
  for (const b of document.querySelectorAll('.tecla')) {
    const t = b.dataset.tecla;
    b.classList.remove('correcta', 'presente', 'ausente');
    if (estados[t]) {
      b.classList.add(estados[t]);
      b.ariaLabel = `${t.toUpperCase()}, ${DESCRIPCION[estados[t]]}`;
    }
    if (t === 'enviar') b.textContent = p && !jugando() ? 'Otra' : 'Enviar';
  }
}

function pintarEstado() {
  const total = activas(estado.sol ?? []);
  const hechas = estado.sol ? jugadasDe(estado.n).contar(estado.sol) : 0;
  $('#progreso').textContent = estado.sol ? `${hechas.toLocaleString('es-ES')} de ${total.toLocaleString('es-ES')}` : '';
  $('#progreso').title = `Palabras de ${estado.n} letras jugadas`;
  const boton = $('#btn-rendirse');
  boton.hidden = !estado.partida;
  boton.textContent = jugando() ? 'Rendirse' : 'Otra palabra';
  $('#cronometro').hidden = leerTexto('crono') === '0' || !estado.partida;
  pintarReloj();
}

function pintarReloj() {
  const crono = $('#cronometro');
  crono.textContent = formatearTiempo(estado.reloj.total());
  crono.classList.toggle('parado', !estado.reloj.corriendo || estado.reloj.inactivo);
}

function pintarLongitudes() {
  const nav = $('#longitudes');
  if (!nav.children.length) {
    for (const n of LONGITUDES) {
      const b = el('button', { type: 'button', className: 'longitud', textContent: n, title: `${n} letras` });
      b.dataset.n = n;
      b.addEventListener('click', () => {
        b.blur();
        if (n !== estado.n) cambiarLongitud(n);
      });
      nav.append(b);
    }
  }
  for (const b of nav.children) {
    const n = Number(b.dataset.n);
    b.setAttribute('aria-pressed', String(n === estado.n));
    marcarHecha(b, n);
  }
}

async function marcarHecha(boton, n) {
  const hecha = await longitudCompleta(n).catch(() => false);
  boton.classList.toggle('hecha', hecha);
  boton.ariaLabel = `${n} letras${hecha ? ', completada' : ''}`;
}

function pintarCompletado() {
  const n = estado.n;
  const e = calcular(registro(), n);
  const total = activas(estado.sol);
  const v = vueltas(n);
  const seccion = $('#completado');
  seccion.replaceChildren(
    el('h2', { textContent: `¡${n} letras completadas!` }),
    el('p', {
      textContent: `Has jugado las ${total.toLocaleString('es-ES')} palabras de ${n} letras${v ? ` (y ya llevabas ${v} ${v === 1 ? 'vuelta' : 'vueltas'})` : ''}.`,
    }),
    cifras([
      [e.jugadas, 'Jugadas'],
      [`${e.porcentaje}%`, 'Aciertos'],
      [e.mejorRacha, 'Mejor racha'],
      [e.masRapida ? formatearTiempo(e.masRapida.ms, { decimas: false }) : '—', 'Más rápida'],
    ]),
    el(
      'div',
      { className: 'botones' },
      boton('Volver a empezar', volverAEmpezar),
      boton('Estadísticas', () => abrirEstadisticas(n), true),
    ),
  );
  longitudesCompletas().then((todas) => {
    if (todas) seccion.insertBefore(el('p', { className: 'destacado', textContent: '¡Diccionario completado! Has jugado todas las palabras de todas las longitudes.' }), seccion.children[2]);
  });
}

const longitudesCompletas = async () => (await Promise.all(LONGITUDES.map(longitudCompleta))).every(Boolean);

function boton(texto, accion, secundario = false) {
  const b = el('button', { type: 'button', className: 'boton' + (secundario ? ' secundario' : ''), textContent: texto });
  b.addEventListener('click', accion);
  return b;
}

function cifras(lista) {
  return el(
    'div',
    { className: 'cifras' },
    ...lista.map(([valor, texto]) => el('div', { className: 'cifra' }, el('strong', { textContent: valor }), el('span', { textContent: texto }))),
  );
}

// ---------------------------------------------------------------------------
// Ventanas
// ---------------------------------------------------------------------------
function abrir(id) {
  const d = $(id);
  if (!d.open) d.showModal();
  // Foco en el botón principal si lo hay; si no, en la ventana (sin marcar la ✕).
  const foco = d.querySelector('[data-foco]');
  if (foco) foco.focus();
  else {
    d.tabIndex = -1;
    d.focus();
  }
  estado.reloj.pausar();
}

function mostrarFin({ r, tt, record, completa, todas }) {
  const n = estado.n;
  const p = estado.partida;
  const max = intentosPara(n);
  const e = calcular(registro(), n);
  $('#fin-titulo').textContent = r === 'g' ? '¡Acertaste!' : r === 'p' ? 'Esta vez no' : 'Partida abandonada';
  const detalle =
    r === 'g'
      ? `En ${p.i.length} de ${max} intentos · ${formatearTiempo(tt)}`
      : r === 'p'
        ? `Se acabaron los ${max} intentos · ${formatearTiempo(tt)}`
        : `Tiempo: ${formatearTiempo(tt)}`;

  $('#fin').replaceChildren(
    ...[
    el('p', { className: 'fin-detalle', textContent: 'La palabra era' }),
    el('p', { className: 'fin-palabra', textContent: solucion() }),
    el('p', { className: 'fin-rae' }, enlaceRae(solucion(), '¿Qué significa? Ver en el diccionario de la RAE')),
    el('p', { className: 'fin-detalle', textContent: detalle }),
    record && el('p', { className: 'destacado', textContent: `¡Nuevo récord! Tu partida más rápida de ${n} letras.` }),
    completa && el('p', { className: 'destacado', textContent: `Has completado las ${activas(estado.sol).toLocaleString('es-ES')} palabras de ${n} letras.` }),
    todas && el('p', { className: 'destacado', textContent: '¡Diccionario completado! Ya has jugado todas las palabras de todas las longitudes.' }),
    cifras([
      [e.jugadas, 'Jugadas'],
      [`${e.porcentaje}%`, 'Aciertos'],
      [e.racha, 'Racha'],
      [e.mejorRacha, 'Mejor racha'],
    ]),
    el(
      'div',
      { className: 'botones' },
      boton(completa ? 'Ver resumen' : 'Otra palabra', () => {
        $('#dlg-fin').close();
        otraPalabra();
      }),
      r !== 'a' ? boton('Compartir', compartir, true) : null,
      boton('Estadísticas', () => {
        $('#dlg-fin').close();
        abrirEstadisticas(n);
      }, true),
    ),
    ].filter(Boolean),
  );
  $('#fin .boton').dataset.foco = '';
  abrir('#dlg-fin');
}

function otraPalabra() {
  if (jugando()) return;
  nuevaPartida();
}

let resolverConfirmacion = null;
function confirmar(texto, si = 'Sí', { peligro = false } = {}) {
  $('#conf-texto').textContent = texto;
  $('#conf-si').textContent = si;
  $('#conf-si').classList.toggle('peligro', peligro);
  $('#dlg-confirmar').returnValue = '';
  abrir('#dlg-confirmar');
  return new Promise((resolver) => (resolverConfirmacion = resolver));
}

async function compartir() {
  const p = estado.partida;
  const n = estado.n;
  const sol = solucionNorm();
  const filas = p.i
    .map((w) =>
      evaluar(sol, w)
        .map((c) => (c.estado === 'correcta' ? (c.repetida ? '🟦' : '🟩') : c.estado === 'presente' ? '🟨' : '⬜'))
        .join(''),
    )
    .join('\n');
  const marcador = p.r === 'g' ? p.i.length : 'X';
  const tiempo = formatearTiempo(estado.reloj.total(), { decimas: false });
  const url = `${location.origin}${location.pathname}?p=${codigoCompartir(n, p.id)}`;
  const texto = `Adivinapp · ${n} letras · ${marcador}/${intentosPara(n)} · ⏱ ${tiempo}\n\n${filas}\n\n¿Te atreves con la misma?`;

  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text: texto, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${texto}\n${url}`);
    aviso('Resultado copiado');
  } catch {
    aviso('No se pudo copiar el resultado');
  }
}

// ---------------------------------------------------------------------------
// Estadísticas
// ---------------------------------------------------------------------------
let ambitoEstadisticas = null;

function abrirEstadisticas(ambito = ambitoEstadisticas) {
  ambitoEstadisticas = ambito;
  pintarEstadisticas();
  abrir('#dlg-estadisticas');
}

const pct = (parte, total) => (total ? `${Math.round((100 * parte) / total)}%` : '—');
const tiempo = (ms) => (ms === null || ms === undefined ? '—' : formatearTiempo(ms));
const fecha = (f) => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const media = (x) => (x === null ? '—' : x.toLocaleString('es-ES', { maximumFractionDigits: 2 }));

function tabla(cabeceras, filas) {
  return el(
    'div',
    { className: 'tabla-scroll' },
    el(
      'table',
      {},
      el('thead', {}, el('tr', {}, ...cabeceras.map((c) => el('th', { scope: 'col', textContent: c })))),
      el('tbody', {}, ...filas.map((f) => el('tr', {}, ...f.map((v, i) => el(i === 0 ? 'th' : 'td', i === 0 ? { scope: 'row', textContent: v } : { textContent: v }))))),
    ),
  );
}

async function pintarEstadisticas() {
  $('#est-titulo').textContent = `Estadísticas de ${jugadorActual()?.nombre ?? 'jugador'}`;
  const ambito = ambitoEstadisticas;
  const reg = registro();
  const e = calcular(reg, ambito);
  const cuerpo = $('#estadisticas');

  const pestanas = el('div', { className: 'pestanas', role: 'tablist', ariaLabel: 'Ámbito: general o número de letras' });
  for (const a of [null, ...LONGITUDES]) {
    const b = el('button', { type: 'button', className: 'pestana', role: 'tab', textContent: a === null ? 'General' : String(a) });
    if (a !== null) b.ariaLabel = `${a} letras`;
    b.setAttribute('aria-selected', String(a === ambito));
    b.addEventListener('click', () => {
      ambitoEstadisticas = a;
      pintarEstadisticas();
    });
    pestanas.append(b);
  }

  // Progreso
  const longitudes = ambito === null ? LONGITUDES : [ambito];
  const progreso = await Promise.all(
    longitudes.map(async (n) => {
      const [sol, val] = await Promise.all([soluciones(n), validas(n)]);
      return { n, hechas: jugadasDe(n).contar(sol), total: activas(sol), vueltas: vueltas(n) };
    }),
  );
  const suma = (k) => progreso.reduce((s, x) => s + x[k], 0);

  const partes = [
    pestanas,
    cifras([
      [e.jugadas, 'Jugadas'],
      [`${e.porcentaje}%`, 'Aciertos'],
      [e.racha, 'Racha'],
      [e.mejorRacha, 'Mejor racha'],
    ]),
  ];

  if (!e.jugadas) {
    partes.push(el('p', { className: 'vacio', textContent: 'Aún no hay partidas terminadas aquí.' }));
  } else {
    partes.push(
      el('h3', { textContent: 'Aciertos por número de intentos' }),
      barras(e),
      el('p', {
        className: 'pequeno',
        textContent: `Intentos usados: ${e.intentos.toLocaleString('es-ES')} · media por acierto: ${media(e.mediaIntentos)} · perdidas o abandonadas: ${e.jugadas - e.ganadas}`,
      }),
      el('h3', { textContent: 'Tiempos' }),
      tabla(
        ['', 'Tiempo', 'Fecha'],
        [
          ['Partida ganada más rápida', tiempo(e.masRapida?.ms), e.masRapida ? fecha(e.masRapida.f) : ''],
          ['Partida ganada más lenta', tiempo(e.masLenta?.ms), e.masLenta ? fecha(e.masLenta.f) : ''],
          ['Media por partida ganada', tiempo(e.mediaGanada), ''],
          ['Intento más rápido', tiempo(e.intentoMasRapido), ''],
          ['Media por intento', tiempo(e.mediaIntento), ''],
        ],
      ),
    );
  }

  partes.push(
    el('h3', { textContent: 'Progreso' }),
    el('p', {
      textContent:
        `${suma('hechas').toLocaleString('es-ES')} de ${suma('total').toLocaleString('es-ES')} palabras jugadas` +
        ` · ${suma('vueltas')} ${suma('vueltas') === 1 ? 'vuelta completada' : 'vueltas completadas'}`,
    }),
  );

  if (ambito === null) {
    partes.push(
      el('h3', { textContent: 'Por longitud' }),
      tabla(
        ['Letras', 'Jugadas', 'Aciertos', 'Media int.', 'Mejor racha', 'Más rápida', 'Más lenta', 'Progreso'],
        LONGITUDES.map((n, k) => {
          const x = calcular(reg, n);
          const pr = progreso[k];
          return [
            String(n),
            x.jugadas,
            pct(x.ganadas, x.jugadas),
            media(x.mediaIntentos),
            x.mejorRacha,
            tiempo(x.masRapida?.ms),
            tiempo(x.masLenta?.ms),
            pct(pr.hechas, pr.total),
          ];
        }),
      ),
    );
  }

  if (e.letras.total) {
    const L = e.letras;
    partes.push(
      el('h3', { textContent: 'Letras' }),
      el('p', {
        className: 'pequeno',
        textContent: `${L.total.toLocaleString('es-ES')} letras probadas: ${pct(L.v, L.total)} verdes, ${pct(L.a, L.total)} amarillas, ${pct(L.g, L.total)} grises`,
      }),
      tabla(
        ['Letra', 'Usos', 'Verde', 'Amarilla', 'Gris'],
        Object.entries(e.porLetra)
          .sort((a, b) => b[1].usos - a[1].usos || a[0].localeCompare(b[0], 'es'))
          .map(([letra, x]) => [letra.toUpperCase(), x.usos, pct(x.v, x.usos), pct(x.a, x.usos), pct(x.g, x.usos)]),
      ),
    );
  }

  if (ambitoEstadisticas === ambito) cuerpo.replaceChildren(...partes);
}

function barras(e) {
  const maxBarra = Math.max(1, ...e.distribucion);
  return el(
    'div',
    { className: 'barras' },
    ...e.distribucion.map((v, k) => {
      const barra = el('div', { textContent: v });
      barra.style.width = `${Math.max(8, (100 * v) / maxBarra)}%`;
      return el('div', { className: 'barra' }, el('span', { textContent: k + 1 }), barra);
    }),
  );
}

/** Panel lateral (solo PC): números de la longitud que se está jugando. */
function pintarPanel() {
  if (!ESCRITORIO.matches || !estado.sol) return;
  const n = estado.n;
  const e = calcular(registro(), n);
  const total = activas(estado.sol);
  const hechas = jugadasDe(n).contar(estado.sol);
  const v = vueltas(n);
  const progreso = el('div', { className: 'panel-progreso', role: 'progressbar', ariaValueMin: 0, ariaValueMax: total, ariaValueNow: hechas });
  progreso.append(el('div'));
  progreso.firstChild.style.width = `${total ? (100 * hechas) / total : 0}%`;

  const dato = (texto, valor) => [el('dt', { textContent: texto }), el('dd', { textContent: valor })];
  const ver = el('button', { type: 'button', className: 'enlace', textContent: 'Ver todas las estadísticas' });
  ver.addEventListener('click', () => abrirEstadisticas(n));

  $('#panel-numeros').replaceChildren(
    el('div', { className: 'panel-titulo' }, el('h2', { textContent: 'Tus números' }), el('span', { className: 'pequeno', textContent: `${jugadorActual()?.nombre ?? ''} · ${n} letras` })),
    cifras([
      [e.jugadas, 'Jugadas'],
      [`${e.porcentaje}%`, 'Aciertos'],
      [e.racha, 'Racha'],
      [e.mejorRacha, 'Mejor racha'],
    ]),
    el('h3', { textContent: 'Aciertos por intento' }),
    e.ganadas ? barras(e) : el('p', { className: 'pequeno', textContent: `Aún no has acertado ninguna de ${n} letras.` }),
    el('h3', { textContent: 'Tiempos' }),
    el(
      'dl',
      { className: 'tiempos' },
      ...dato('Más rápida', tiempo(e.masRapida?.ms)),
      ...dato('Más lenta', tiempo(e.masLenta?.ms)),
      ...dato('Media ganada', tiempo(e.mediaGanada)),
      ...dato('Media por intento', tiempo(e.mediaIntento)),
    ),
    el('h3', { textContent: 'Progreso' }),
    progreso,
    el('p', {
      className: 'pequeno',
      textContent: `${hechas.toLocaleString('es-ES')} de ${total.toLocaleString('es-ES')} palabras${v ? ` · ${v} ${v === 1 ? 'vuelta' : 'vueltas'}` : ''}`,
    }),
    ver,
  );
}

// ---------------------------------------------------------------------------
// Menú oculto: borrar estadísticas
// ---------------------------------------------------------------------------
function abrirReinicio() {
  const opciones = $('#opciones-reinicio');
  if (!opciones.children.length) {
    for (const valor of ['todas', ...LONGITUDES]) {
      const input = el('input', { type: 'radio', name: 'reinicio', value: String(valor) });
      opciones.append(el('label', {}, input, valor === 'todas' ? ' Todas las longitudes' : ` ${valor} letras`));
    }
  }
  opciones.querySelector('input[value="todas"]').checked = true;
  $('#reinicio-progreso').checked = false;
  $('#reinicio-jugador').textContent = jugadorActual()?.nombre ?? '';
  abrir('#dlg-reinicio');
}

async function reiniciar() {
  const valor = document.querySelector('input[name="reinicio"]:checked')?.value ?? 'todas';
  const todas = valor === 'todas';
  const objetivo = todas ? LONGITUDES : [Number(valor)];
  const progreso = $('#reinicio-progreso').checked;
  const nombre = todas ? 'de todas las longitudes' : `de ${valor} letras`;
  $('#dlg-reinicio').close();
  const ok = await confirmar(
    `¿Seguro? Se borrarán las estadísticas ${nombre}${progreso ? ' y su progreso' : ''} de ${jugadorActual()?.nombre}. No se puede deshacer.`,
    'Borrar',
  );
  if (!ok) return;

  guardar('registro', todas ? [] : registro().filter((p) => p.n !== Number(valor)));
  if (progreso) {
    for (const n of objetivo) {
      borrar(`jugadas-${n}`);
      borrar(`vueltas-${n}`);
      borrar(`completada-${n}`);
    }
  }
  // Si la longitud actual estaba completada y se ha borrado su progreso, vuelve a haber palabras.
  if (!estado.partida && progreso && objetivo.includes(estado.n)) nuevaPartida();
  else pintar();
  aviso(`Estadísticas ${nombre} borradas`, 2500);
}

/** Cinco pulsaciones seguidas en el título (en menos de 2 s) abren el menú. */
function vigilarTitulo() {
  let toques = [];
  $('.titulo').addEventListener('click', () => {
    const ahora = Date.now();
    toques = [...toques.filter((t) => ahora - t < 2000), ahora];
    if (toques.length >= 5) {
      toques = [];
      abrirReinicio();
    }
  });
}

// ---------------------------------------------------------------------------
// Jugadores
// ---------------------------------------------------------------------------
let arrancado = false; // ya hay una partida cargada en pantalla

function pintarJugador() {
  const j = jugadorActual();
  $('#inicial-jugador').textContent = j ? [...j.nombre][0] : '';
  $('#btn-jugador').hidden = !j;
  const texto = j ? `Juega ${j.nombre}. Cambiar de jugador` : 'Cambiar de jugador';
  $('#btn-jugador').title = texto;
  $('#btn-jugador').ariaLabel = texto;
}

/** Primera vez: pide el nombre. Después: lista para elegir jugador y campo para añadir otro. */
function abrirJugadores({ primera = false } = {}) {
  const d = $('#dlg-jugador');
  d.dataset.primera = primera ? '1' : '';
  $('#jugador-titulo').textContent = primera ? '¿Cómo te llamas?' : '¿Quién juega?';
  $('#jugador-intro').hidden = !primera;
  $('#jugador-cerrar').hidden = primera;
  $('#nombre-etiqueta').textContent = primera ? 'Tu nombre' : 'Añadir jugador';
  $('#btn-crear-jugador').textContent = primera ? 'Empezar' : 'Añadir';
  $('#nombre-jugador').value = '';
  $('#error-jugador').textContent = '';
  const yo = jugadorActual();
  const botones = primera
    ? []
    : listaJugadores().map((j) => {
        const actual = j.id === yo?.id;
        const b = el('button', { type: 'button', className: 'elegir' }, el('span', { textContent: j.nombre }), actual && el('span', { className: 'marca', textContent: 'jugando' }));
        b.setAttribute('aria-current', String(actual));
        if (actual) b.dataset.foco = '';
        b.addEventListener('click', () => cambiarJugador(j.id));
        const papelera = el('button', { type: 'button', className: 'icono', title: `Borrar a ${j.nombre}`, ariaLabel: `Borrar a ${j.nombre}` });
        papelera.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>';
        papelera.addEventListener('click', () => quitarJugador(j));
        return el('div', { className: 'fila-jugador' }, b, papelera);
      });
  $('#lista-jugadores').replaceChildren(...botones);
  abrir('#dlg-jugador');
  if (primera) $('#nombre-jugador').focus();
}

const esperarCierre = (d) => new Promise((resolver) => d.addEventListener('close', resolver, { once: true }));

async function cambiarJugador(id) {
  $('#dlg-jugador').close();
  if (id === jugadorActual()?.id && arrancado) return;
  if (arrancado) {
    guardarPartida();
    estado.partida = null;
  }
  elegirJugador(id);
  if (arrancado) await cargarJugador();
}

async function quitarJugador(j) {
  const ok = await confirmar(`¿Borrar a ${j.nombre}? Se perderán sus partidas y estadísticas. No se puede deshacer.`, 'Borrar', { peligro: true });
  if (!ok) return;
  const eraActual = j.id === jugadorActual()?.id;
  if (eraActual) estado.partida = null; // que no se vuelva a guardar su partida
  borrarJugador(j.id);
  aviso(`${j.nombre} borrado`, 2500);
  if (!listaJugadores().length) {
    $('#dlg-jugador').close();
    if (!arrancado) return; // al abrir: prepararJugador ya vuelve a pedir el nombre
    arrancado = false;
    pintarJugador();
    await prepararJugador();
    await cargarJugador();
    return;
  }
  if (eraActual && arrancado) await cargarJugador();
  abrirJugadores();
}

/** Enlace del pie: borra todo lo de la app en este navegador y vuelve a empezar. */
async function limpiarDatos() {
  const ok = await confirmar('¿Deseas borrar los datos de la app? Se perderán las partidas y estadísticas de todos los jugadores de este navegador. No se puede deshacer.', 'Borrar', {
    peligro: true,
  });
  if (!ok) return;
  estado.partida = null; // que al recargar no se vuelva a guardar
  borrarTodo();
  location.reload();
}

async function crearDesdeFormulario(ev) {
  ev.preventDefault();
  const nombre = $('#nombre-jugador').value;
  const problema = problemaNombre(nombre);
  if (problema) {
    $('#error-jugador').textContent = problema;
    $('#nombre-jugador').focus();
    return;
  }
  if (arrancado) {
    guardarPartida();
    estado.partida = null;
  }
  crearJugador(nombre);
  $('#dlg-jugador').close();
  if (arrancado) await cargarJugador();
}

/** Carga la longitud y la partida del jugador elegido. */
async function cargarJugador() {
  pintarJugador();
  const guardada = Number(leer('longitud'));
  await cambiarLongitud(LONGITUDES.includes(guardada) ? guardada : LONGITUD_INICIAL);
  arrancado = true;
  if (listaJugadores().length > 1) aviso(`Juega ${jugadorActual().nombre}`);
}

/** Al abrir: sin jugadores pide el nombre; con varios pregunta quién juega; con uno, entra directo. */
async function prepararJugador() {
  const d = $('#dlg-jugador');
  let preguntado = false;
  for (;;) {
    const cuantos = listaJugadores().length;
    if (!cuantos) abrirJugadores({ primera: true });
    else if (cuantos > 1 && !preguntado) {
      preguntado = true;
      abrirJugadores();
    } else break;
    await esperarCierre(d);
  }
  elegirJugador(jugadorActual().id);
}

// ---------------------------------------------------------------------------
// Avisos
// ---------------------------------------------------------------------------
function aviso(texto, ms = 1800) {
  const nodo = el('div', { className: 'aviso', textContent: texto });
  $('#avisos').append(nodo);
  setTimeout(() => nodo.remove(), ms);
}

// ---------------------------------------------------------------------------
// Ayuda y ajustes
// ---------------------------------------------------------------------------
function pintarEjemplo(selector, sol, intento) {
  $(selector).replaceChildren(...evaluar(sol, intento).map((ev) => casilla(ev.letra, ev)));
}

function abrirAyuda() {
  for (const r of document.querySelectorAll('input[name="tema"]')) r.checked = r.value === temaElegido();
  $('#ajuste-crono').checked = leerTexto('crono') !== '0';
  abrir('#dlg-ayuda');
}

// ---------------------------------------------------------------------------
// Eventos
// ---------------------------------------------------------------------------
function conectar() {
  $('#btn-ayuda').addEventListener('click', abrirAyuda);
  $('#btn-ayuda-panel').addEventListener('click', abrirAyuda);
  $('#btn-reiniciar').addEventListener('click', reiniciar);
  $('#btn-jugador').addEventListener('click', () => abrirJugadores());
  $('#btn-limpiar').addEventListener('click', limpiarDatos);
  $('#form-jugador').addEventListener('submit', crearDesdeFormulario);
  // La primera vez no se puede cerrar sin poner nombre.
  $('#dlg-jugador').addEventListener('cancel', (ev) => $('#dlg-jugador').dataset.primera && ev.preventDefault());
  vigilarTitulo();
  ESCRITORIO.addEventListener('change', () => {
    pintarPanel();
    if (estado.partida) ajustarTamano();
  });
  $('#btn-estadisticas').addEventListener('click', () => abrirEstadisticas(ambitoEstadisticas ?? null));
  $('#btn-tema').addEventListener('click', alternarTema);
  $('#btn-rendirse').addEventListener('click', (ev) => {
    ev.currentTarget.blur();
    jugando() ? rendirse() : otraPalabra();
  });
  // Al cerrar una ventana no dejamos el foco marcado en el botón que la abrió.
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => document.activeElement?.blur());

  for (const r of document.querySelectorAll('input[name="tema"]')) r.addEventListener('change', () => elegirTema(r.value));
  $('#ajuste-crono').addEventListener('change', (ev) => {
    guardarTexto('crono', ev.target.checked ? null : '0');
    pintarEstado();
  });

  for (const d of document.querySelectorAll('dialog')) {
    d.addEventListener('click', (ev) => {
      if (ev.target === d && !d.dataset.primera) d.close(); // clic en el fondo
    });
    d.addEventListener('close', () => {
      if (d.id === 'dlg-confirmar') resolverConfirmacion?.(d.returnValue === 'si');
    });
    for (const b of d.querySelectorAll('[data-cerrar]')) b.addEventListener('click', () => d.close());
  }
  for (const b of document.querySelectorAll('#dlg-confirmar [data-respuesta]')) {
    b.addEventListener('click', () => $('#dlg-confirmar').close(b.dataset.respuesta));
  }

  document.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('dialog[open]')) return;
    if (ev.key === 'Enter') {
      ev.preventDefault();
      if (estado.partida && !jugando()) otraPalabra();
      else pulsar('enviar');
    } else if (ev.key === 'Backspace') {
      ev.preventDefault();
      pulsar('borrar');
    } else if (ev.key === 'Delete') {
      ev.preventDefault();
      pulsar('suprimir');
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      pulsar(ev.key === 'ArrowLeft' ? 'izquierda' : 'derecha');
    } else if (ev.key.length === 1) {
      const letra = normalizar(ev.key);
      if (/^[a-zñ]$/.test(letra)) {
        ev.preventDefault();
        pulsar(letra);
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      estado.reloj.pausar();
      guardarPartida();
    }
  });
  addEventListener('pagehide', guardarPartida);
  addEventListener('resize', () => estado.partida && ajustarTamano());
  setInterval(() => {
    if (jugando()) pintarReloj();
  }, 100);
}

// ---------------------------------------------------------------------------
// Arranque
// ---------------------------------------------------------------------------
async function arrancar() {
  for (const nodo of document.querySelectorAll('[data-version]')) nodo.textContent = `v${__VERSION__}`;
  aplicarTema();
  vigilarSistema();
  crearTeclado();
  conectar();
  pintarEjemplo('#ejemplo-1', 'pasta', 'salsa');
  pintarEjemplo('#ejemplo-2', 'cerca', 'costa');
  pintarEjemplo('#ejemplo-3', 'pasta', 'pasos');

  const parametros = new URLSearchParams(location.search);
  const compartida = leerCodigo(parametros.get('p'));
  if (parametros.has('p')) history.replaceState(null, '', location.pathname);

  await prepararJugador();
  pintarJugador();

  if (compartida && LONGITUDES.includes(compartida.n)) {
    await abrirCompartida(compartida);
    arrancado = true;
  } else {
    if (parametros.has('p')) aviso('Ese enlace no es válido');
    await cargarJugador();
  }

  if (import.meta.env.DEV) await herramientasDesarrollo(parametros);

  // En PC las reglas ya están a la vista en el panel izquierdo.
  if (!leerTexto('visto')) {
    guardarTexto('visto', '1');
    if (!ESCRITORIO.matches) abrirAyuda();
  }
}

// Solo en `npm run dev`; el build de producción no incluye esto.
async function herramientasDesarrollo(parametros) {
  window.adivinapp = { estado, registro, solucion };
  const palabra = parametros.get('palabra');
  if (palabra) {
    const w = normalizar(palabra);
    if (!LONGITUDES.includes(w.length)) return aviso(`Longitud no válida: ${w}`);
    await cargarLongitud(w.length);
    const id = estado.sol.findIndex((s) => s && normalizar(s) === w);
    if (id < 0) return aviso(`«${w}» no es una solución`);
    iniciar(id);
  }
  if (parametros.has('casi')) {
    const j = new Jugadas();
    const libres = [];
    estado.sol.forEach((s, id) => s && libres.push(id));
    libres.slice(1).forEach((id) => j.marcar(id));
    guardarJugadas(estado.n, j);
    iniciar(libres[0]);
    aviso(`Queda 1 palabra de ${estado.n} letras`);
  }
}

arrancar();
