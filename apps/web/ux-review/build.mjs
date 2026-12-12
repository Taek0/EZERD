import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

// Produce a file:// preview without a server, API, or CDN.
const resolve = (path) => fileURLToPath(new URL(path, import.meta.url));
const result = await build({
  root: resolve('../'),
  configFile: false,
  publicDir: false,
  plugins: [
    react(),
    tailwind(),
    {
      // The offline comparison has no export service or embedded PDF fonts.
      name: 'review-omit-pdf',
      load(id) {
        if (id.endsWith('/native-canvas-pdf.ts'))
          return "export function exportNativeCanvasPdf(){throw Error('목업에서는 내보낼 수 없습니다.')}";
      },
    },
  ],
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: Infinity,
    rolldownOptions: { input: resolve('review.jsx'), output: { codeSplitting: false } },
  },
});
const chunks = result.output.filter((o) => o.type === 'chunk');
const styles = result.output.filter((o) => o.fileName.endsWith('.css'));
if (chunks.length !== 1 || !styles.length) throw Error('Check preview assets');
const html = (await readFile(resolve('index.html'), 'utf8'))
  .replace(
    /<link [^>]*fonts.css"\s*\/>/,
    () => '<style>' + styles.map((o) => o.source).join('\n') + '</style>',
  )
  .replace(
    /<script [^>]+><\/script>/,
    () =>
      '<script type="module">' + chunks[0].code.replace(/<\/script/gi, '<\\/script') + '</script>',
  );
const dir = resolve('../../../artifacts/ux-review-2026-12-12/');
await mkdir(dir, { recursive: true });
await writeFile(dir + 'EZERD.html', html);
console.log(dir + 'EZERD.html');
