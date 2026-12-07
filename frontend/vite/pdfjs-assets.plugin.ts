import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

/** The pdf.js asset folders the browser fetches at run time: image decoders, standard fonts, character maps. */
const PDFJS_ASSET_PATH = /^\/pdfjs\/(wasm|standard_fonts|cmaps)\/([\w.-]+)$/;
const PDFJS_DIR = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));

/** The folder comes from an allow-list and the file name has no slashes, so nothing outside pdfjs-dist is served. */
export function pdfjsAssets(): Plugin {
  return {
    name: 'pdfjs-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = req.method === 'GET' ? PDFJS_ASSET_PATH.exec(req.url?.split('?')[0] ?? '') : null;
        if (!match) return next();
        const [, folder, file] = match;
        // WebAssembly only compiles while streaming when it is served as application/wasm.
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
        readFile(join(PDFJS_DIR, folder, file)).then(
          (data) => res.end(data),
          () => {
            res.statusCode = 404;
            res.end();
          },
        );
      });
    },
  };
}
