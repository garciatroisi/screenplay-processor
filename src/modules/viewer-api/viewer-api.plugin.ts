import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

import type { ScriptRow } from '../format-study/model/script-row.type.ts';
import { measureScreenplay } from '../format-study/utils/measure-screenplay.ts';
import type { Screenplay } from '../screenplay-parsing/model/screenplay.type.ts';
import { parseScreenplay } from '../screenplay-parsing/utils/parse-screenplay.ts';
import type { ParsedScript } from './model/parsed-script.type.ts';

/** The pdf.js asset folders the browser fetches at run time: image decoders, standard fonts, character maps. */
const PDFJS_ASSET_PATH = /^\/pdfjs\/(wasm|standard_fonts|cmaps)\/([\w.-]+)$/;
const PDFJS_DIR = dirname(createRequire(import.meta.url).resolve('pdfjs-dist/package.json'));

/**
 * Serves the parser to the UI from inside Vite's dev server, so `yarn ui` is the only process.
 * Moving to liquid-os means replacing this file with a controller that calls the same `parseScreenplay`.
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
  const screenplay = await parseScreenplay(new Uint8Array(await readBody(req)));
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(toParsedScript(file, screenplay, measureScreenplay(file, screenplay))));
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

function toParsedScript(file: string, { pages, learned, tagged, scenes }: Screenplay, row: ScriptRow): ParsedScript {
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
