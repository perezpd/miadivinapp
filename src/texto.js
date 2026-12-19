// Quita tildes y diéresis, pero conserva la ñ como letra propia.
export function normalizar(palabra) {
  return palabra
    .toLowerCase()
    .replace(/ñ/g, '\u0000')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0000/g, 'ñ');
}

export const LETRAS = 'abcdefghijklmnñopqrstuvwxyz';
