import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

import { pdfjsAssets } from './vite/pdfjs-assets.plugin.ts';

export default defineConfig({
  plugins: [react(), tailwindcss(), pdfjsAssets()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@backend': fileURLToPath(new URL('../backend/src', import.meta.url)),
    },
  },
  server: {
    host: 'localhost',
    port: 5199,
    proxy: { '/api': `http://localhost:${process.env.BACKEND_PORT ?? 3001}` },
  },
});
