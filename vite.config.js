import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

// La versión sale de package.json y se muestra en la app (pie y ayuda).
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Dos builds:
// - normal (`npm run build`): web en dist/, con las listas como archivos aparte. Necesita servidor.
// - archivo único (`npm run build:unico`): dist-unico/adivinapp.html con todo dentro.
//   Se abre con doble clic, sin servidor ni Node.
export default defineConfig(({ mode }) => {
  const unico = mode === 'unico';
  const listas = unico ? './src/listas-incrustadas.js' : './src/listas-red.js';
  return {
    // Rutas relativas: el build funciona en la raíz de un dominio o dentro de una subcarpeta.
    base: './',
    define: { __VERSION__: JSON.stringify(version) },
    resolve: { alias: { '@listas': fileURLToPath(new URL(listas, import.meta.url)) } },
    server: { port: 3400, strictPort: true },
    preview: { port: 3500, strictPort: true },
    build: unico
      ? {
          outDir: 'dist-unico',
          copyPublicDir: false, // iconos y manifest solo sirven en la web publicada
          target: 'es2020',
          modulePreload: false,
          cssCodeSplit: false,
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : {
          outDir: 'dist',
          assetsInlineLimit: 0, // las listas siempre como archivos aparte, con hash
          target: 'es2020',
        },
    plugins: unico ? [archivoUnico()] : [],
  };
});

/** Mete el JS y el CSS del build dentro del HTML y lo llama adivinapp.html. */
function archivoUnico() {
  return {
    name: 'archivo-unico',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = Object.values(bundle).find((f) => f.fileName.endsWith('.html'));
      // Fuera los enlaces a archivos de public/, que el archivo único no lleva.
      let texto = String(html.source).replace(/\s*<link [^>]*data-solo-web[^>]*>/g, '');
      for (const [nombre, f] of Object.entries(bundle)) {
        if (f.type === 'chunk') {
          // «</script» dentro del código cerraría la etiqueta antes de tiempo.
          const codigo = f.code.replace(/<\/script/gi, '<\\/script');
          const etiqueta = new RegExp(`<script type="module"[^>]*src="[^"]*${escapar(f.fileName)}"[^>]*></script>`);
          texto = texto.replace(etiqueta, () => `<script type="module">${codigo}</script>`);
          delete bundle[nombre];
        } else if (f.fileName.endsWith('.css')) {
          const etiqueta = new RegExp(`<link rel="stylesheet"[^>]*href="[^"]*${escapar(f.fileName)}"[^>]*>`);
          texto = texto.replace(etiqueta, () => `<style>${f.source}</style>`);
          delete bundle[nombre];
        }
      }
      if (/src="\.\/assets|href="\.\/assets/.test(texto)) this.error('Quedan referencias a assets/ en el HTML');
      delete bundle[html.fileName];
      this.emitFile({ type: 'asset', fileName: 'adivinapp.html', source: texto });
    },
  };
}

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
