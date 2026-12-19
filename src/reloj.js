// Cronómetro de partida.
//
// - No corre hasta la primera pulsación.
// - Cada pulsación cuenta como actividad. Si pasan más de `limite` ms sin actividad,
//   el reloj deja de sumar: ese hueco cuenta como mucho `limite`.
// - pausar() lo detiene (pestaña oculta, móvil bloqueado). Vuelve con la siguiente pulsación.
// - Usa un reloj monótono, que no cambia con la hora del sistema.

export const INACTIVIDAD_MS = 2 * 60 * 1000;

export class Reloj {
  constructor({ acumulado = 0, limite = INACTIVIDAD_MS, ahora = () => performance.now() } = {}) {
    this.acumulado = acumulado;
    this.limite = limite;
    this.ahora = ahora;
    this.marca = null; // momento de la última actividad mientras corre
  }

  get corriendo() {
    return this.marca !== null;
  }

  /** Registra una pulsación: arranca el reloj o suma el tramo desde la anterior. */
  actividad() {
    const t = this.ahora();
    if (this.marca !== null) this.acumulado += Math.min(t - this.marca, this.limite);
    this.marca = t;
  }

  pausar() {
    if (this.marca === null) return;
    this.acumulado += Math.min(this.ahora() - this.marca, this.limite);
    this.marca = null;
  }

  /** Tiempo total en ms, incluido el tramo en curso (con el límite de inactividad). */
  total() {
    if (this.marca === null) return this.acumulado;
    return this.acumulado + Math.min(this.ahora() - this.marca, this.limite);
  }

  /** true si el reloj corre pero está parado por inactividad. */
  get inactivo() {
    return this.marca !== null && this.ahora() - this.marca >= this.limite;
  }
}

/** 83456 → «1:23.4» ; 3723000 → «1:02:03.0» */
export function formatearTiempo(ms, { decimas = true } = {}) {
  const totalDecimas = Math.floor(ms / 100);
  const d = totalDecimas % 10;
  const s = Math.floor(totalDecimas / 10) % 60;
  const m = Math.floor(totalDecimas / 600) % 60;
  const h = Math.floor(totalDecimas / 36000);
  const ss = String(s).padStart(2, '0');
  const base = h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
  return decimas ? `${base}.${d}` : base;
}
