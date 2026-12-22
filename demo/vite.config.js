import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The Serve Day app with made-up people and no database, for previews and
// for showing leaders how it works. Not part of the live site.
//   npx vite --config demo/vite.config.js
//   npx vite build --config demo/vite.config.js   (writes dist-demo/)
export default defineConfig({
  root: 'demo',
  base: './',
  plugins: [
    react(),
    {
      // One plain script, so the preview opens wherever its files are put.
      name: 'plain-script',
      enforce: 'post',
      transformIndexHtml: (html) => html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"'),
    },
  ],
  publicDir: false,
  build: {
    outDir: '../dist-demo',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rolldownOptions: { output: { format: 'iife', codeSplitting: false } },
  },
});
