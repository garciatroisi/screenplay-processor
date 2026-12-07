import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

import type { Analysis } from './model/analysis.type.ts';
import type { ParsedScript } from './model/parsed-script.type.ts';
import { analyzePdf } from './utils/analyze-pdf.ts';

/** The pdf.js asset folders the browser fetches at run time: image decoders, standard fonts, character maps. */
const PDFJS_ASSET_PATH = /^\/pdfjs\/(wasm|standard_fonts|cmaps)\/([\w.-]+)$/;
const PDFJS_DIR = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));

/**
 * Serves the parser to the UI from inside Vite's dev server, so `yarn ui` is the only process.
 * Moving to liquid-os means replacing this file with a controller that calls the same `analyzePdf`.
 */
export function screenplayApi(): Plugin {
  return {
    name: 'screenplay-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost');
        const asset = req.method === 'GET' ? PDFJS_ASSET_PATH.exec(url.pathname) : null;
        const handler = asset
          ? pdfjsAsset(res, asset[1], asset[2])
          : req.method === 'POST' && url.pathname === '/api/parse'
            ? parse(req, res, url.searchParams.get('name') ?? 'script.pdf')
            : null;
        if (!handler) return next();
        handler.catch((error: unknown) => {
          res.statusCode = 500;
          res.end(String(error));
        });
      });
    },
  };
}

async function parse(req: IncomingMessage, res: ServerResponse, name: string): Promise<void> {
  const file = name.replace(/\.pdf$/i, '');
  const analysis = await analyzePdf(new Uint8Array(await readBody(req)), file);
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(toParsedScript(file, analysis)));
}

/** The folder comes from an allow-list and the file name has no slashes, so nothing outside pdfjs-dist is served. */
async function pdfjsAsset(res: ServerResponse, folder: string, file: string): Promise<void> {
  // WebAssembly only compiles while streaming when it is served as application/wasm.
  res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream');
  res.end(await readFile(join(PDFJS_DIR, folder, file)));
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function toParsedScript(file: string, { row, pages, learned, tagged, scenes }: Analysis): ParsedScript {
  return {
    file,
    row,
    layout: learned?.layout ?? null,
    scenes: scenes ?? [],
    pages: pages.map((page, i) => ({
      width: page.width,
      height: page.height,
      lines: page.lines.map((line, j) => ({
        x: line.x,
        right: Math.max(...line.items.map((item) => item.x + item.width)),
        top: line.top,
        text: line.text,
        kind: tagged?.[i][j].kind ?? null,
      })),
    })),
  };
}
