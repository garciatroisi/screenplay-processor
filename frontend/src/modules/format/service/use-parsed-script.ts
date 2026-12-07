import workerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';
import { useCallback, useEffect, useState } from 'react';
import { definePDFJSModule, getDocumentProxy } from 'unpdf';

import type { ParsedScript } from '@backend/modules/screenplay-api/model/parsed-script.type.ts';

type PdfDocument = Awaited<ReturnType<typeof getDocumentProxy>>;

/** Served by the dev server's API plugin (src/ui-api.ts). */
const PDFJS_ASSETS = '/pdfjs';

/** unpdf's own pdf.js leaves out the decoders scanned pages are stored in (JBIG2, CCITT, JPEG 2000), so the browser uses the full build. */
const pdfjsReady = definePDFJSModule(async () => {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  return pdfjs;
});

export type ScriptState =
  | { status: 'idle' }
  | { status: 'loading'; name: string }
  | { status: 'ready'; script: ParsedScript; pdf: PdfDocument }
  | { status: 'error'; message: string };

/** Sends a dropped PDF to the parser and opens it locally for drawing, both at once. */
export function useParsedScript() {
  const [state, setState] = useState<ScriptState>({ status: 'idle' });

  const load = useCallback(async (file: File) => {
    setState({ status: 'loading', name: file.name });
    try {
      const [script, pdf] = await Promise.all([parse(file), open(file)]);
      setState({ status: 'ready', script, pdf });
    } catch (error) {
      setState({ status: 'error', message: String(error) });
    }
  }, []);

  const pdf = state.status === 'ready' ? state.pdf : null;
  useEffect(() => () => void pdf?.loadingTask.destroy(), [pdf]);

  return { state, load };
}

async function parse(file: File): Promise<ParsedScript> {
  const response = await fetch(`/api/parse?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
  if (!response.ok) throw new Error(await response.text());
  return (await response.json()) as ParsedScript;
}

async function open(file: File): Promise<PdfDocument> {
  await pdfjsReady;
  return getDocumentProxy(new Uint8Array(await file.arrayBuffer()), {
    wasmUrl: `${PDFJS_ASSETS}/wasm/`,
    standardFontDataUrl: `${PDFJS_ASSETS}/standard_fonts/`,
    cMapUrl: `${PDFJS_ASSETS}/cmaps/`,
  });
}
