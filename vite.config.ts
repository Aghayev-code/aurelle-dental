import { readFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** `import data from './x.glb?base64'` puts a model into its own script chunk, so it needs no separate file request. */
const base64Models = (): Plugin => ({
  name: 'base64-models', enforce: 'pre',
  async load(id) {
    if (!id.endsWith('.glb?base64')) return null;
    const data = await readFile(id.slice(0, -'?base64'.length), 'base64');
    return { code: `export default ${JSON.stringify(data)}`, map: null, moduleType: 'js' };
  },
});

/** Drops the redirect that only the unbuilt index.html needs. */
const stripSourceOnly = (): Plugin => ({
  name: 'strip-source-only', apply: 'build',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/\s*<!-- source-only[\s\S]*?<!-- \/source-only -->/, '') },
});

// Relative base: the build runs from any folder or subpath.
export default defineConfig({
  base: './',
  plugins: [stripSourceOnly(), base64Models(), react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1100,
    rollupOptions: { input: { main: 'index.html', privacy: 'privacy.html', terms: 'terms.html' } },
  },
});
