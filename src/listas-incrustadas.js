// Listas dentro del propio código (archivo único): no se descarga nada, así que la
// página funciona abierta con doble clic, sin servidor.
const textos = import.meta.glob('./listas/*.txt', { query: '?raw', import: 'default', eager: true });

export async function textoLista(nombre) {
  return textos[`./listas/${nombre}.txt`];
}
