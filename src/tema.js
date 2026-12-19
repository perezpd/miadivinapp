// Tema: por defecto el del navegador. Si se elige uno, se guarda y se mantiene.
import { leerTexto, guardarTexto } from './guardado.js';

const consulta = matchMedia('(prefers-color-scheme: dark)');

/** 'claro' | 'oscuro' | 'auto' */
export function temaElegido() {
  const t = leerTexto('tema');
  return t === 'claro' || t === 'oscuro' ? t : 'auto';
}

export const esOscuro = () => {
  const t = temaElegido();
  return t === 'oscuro' || (t === 'auto' && consulta.matches);
};

export function aplicarTema() {
  const t = temaElegido();
  const raiz = document.documentElement;
  if (t === 'auto') delete raiz.dataset.tema;
  else raiz.dataset.tema = t;
  const oscuro = esOscuro();
  raiz.toggleAttribute('data-oscuro', oscuro);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#121213' : '#f7f7f5');
}

export function elegirTema(t) {
  guardarTexto('tema', t === 'auto' ? null : t);
  aplicarTema();
}

/** Botón de la cabecera: cambia al contrario del que se ve ahora y lo deja fijo. */
export function alternarTema() {
  elegirTema(esOscuro() ? 'claro' : 'oscuro');
}

export function vigilarSistema(alCambiar) {
  consulta.addEventListener('change', () => {
    aplicarTema();
    alCambiar?.();
  });
}
