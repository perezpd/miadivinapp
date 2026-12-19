// Listas como archivos aparte (build normal): Vite les pone un hash en el nombre
// y solo se descargan cuando hacen falta.
const urls = import.meta.glob('./listas/*.txt', { query: '?url', import: 'default', eager: true });

export async function textoLista(nombre) {
  const r = await fetch(urls[`./listas/${nombre}.txt`]);
  if (!r.ok) throw new Error(`No se pudo cargar ${nombre} (${r.status})`);
  return r.text();
}
