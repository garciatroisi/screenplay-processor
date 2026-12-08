import type { IncomingMessage, ServerResponse } from 'node:http';

import type { ScriptRow } from '../format-study/model/script-row.type.ts';
import { measureScreenplay } from '../format-study/utils/measure-screenplay.ts';
import { buildChunks } from '../screenplay-chunking/utils/build-chunks.ts';
import type { Screenplay } from '../screenplay-parsing/model/screenplay.type.ts';
import { parseScreenplay } from '../screenplay-parsing/utils/parse-screenplay.ts';
import type { ParsedScript } from './model/parsed-script.type.ts';

/** `POST /api/parse?name=<file>.pdf` with the PDF bytes as body. In liquid-os this is a controller calling `parseScreenplay`. */
export async function handleParse(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
  const file = (url.searchParams.get('name') ?? 'script.pdf').replace(/\.pdf$/i, '');
  const screenplay = await parseScreenplay(new Uint8Array(await readBody(req)));
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(toParsedScript(file, screenplay, measureScreenplay(file, screenplay))));
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

function toParsedScript(file: string, screenplay: Screenplay, row: ScriptRow): ParsedScript {
  const { pages, learned, tagged, scenes } = screenplay;
  return {
    file,
    row,
    layout: learned?.layout ?? null,
    scenes: scenes ?? [],
    chunks: buildChunks(screenplay),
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
