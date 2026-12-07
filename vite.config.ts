import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

import { screenplayApi } from './src/modules/viewer-api/viewer-api.plugin.ts';

export default defineConfig({
  root: 'ui',
  plugins: [react(), tailwindcss(), screenplayApi()],
  resolve: { alias: { '@server': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: 'localhost' },
});
