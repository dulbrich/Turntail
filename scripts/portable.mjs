// Use the same entry point and bundler for a self-contained, offline copy.
import { build } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const result = await build({
  configFile: false,
  base: './',
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: 4_000_000,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const assets = result.output;
const js = assets.find((f) => f.type === 'chunk' && f.isEntry).code;
const style = assets.find((f) => f.fileName.endsWith('.css')).source;
const icon = await readFile('public/nori.svg');
const notices = await readFile('public/third-party-notices.txt', 'utf8');
const html = assets
  .find((f) => f.fileName === 'index.html')
  .source.replace(
    /<link rel="icon"[^>]*>/,
    () => '<link rel="icon" href="data:image/svg+xml;base64,' + icon.toString('base64') + '">'
  )
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + style + '</style>')
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>'
  )
  .replace(
    '</body>',
    () => '<script type="text/plain" id="third-party-notices">' + notices + '</script></body>'
  );
if (
  html.includes('./assets/') ||
  !html.includes('data:audio/mpeg;base64,') ||
  !html.includes('<style>') ||
  !html.includes('<script type="module">')
) {
  throw new Error('The portable build is missing an inline asset.');
}
await mkdir('portable', { recursive: true });
await writeFile('portable/Turntail.html', html);
console.log('Wrote portable/Turntail.html');
