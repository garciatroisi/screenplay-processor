import { extractTextItems, getDocumentProxy, getMeta } from 'unpdf';

import { TOOLS } from '../model/constants.ts';
import type { Page } from '../model/page.type.ts';
import type { PdfInfo } from '../model/pdf-info.type.ts';
import { groupLines } from './group-lines.ts';

export async function readPdf(data: Uint8Array): Promise<{ info: PdfInfo; pages: Page[] }> {
  const pdf = await getDocumentProxy(data, { verbosity: 0 });
  try {
    const { info } = await getMeta(pdf);
    const { items } = await extractTextItems(pdf);
    const pages: Page[] = [];
    for (let i = 0; i < pdf.numPages; i++) {
      const viewport = (await pdf.getPage(i + 1)).getViewport({ scale: 1 });
      const toPagePoint = (x: number, y: number) => viewport.convertToViewportPoint(x, y) as [number, number];
      pages.push({ lines: groupLines(items[i] ?? [], i, toPagePoint), width: viewport.width, height: viewport.height });
    }
    return { info: toPdfInfo(info, pdf.numPages), pages };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

function toPdfInfo(info: Record<string, unknown>, pages: number): PdfInfo {
  const source = `${String(info.Creator ?? '')} ${String(info.Producer ?? '')}`.toLowerCase();
  const year = /(19|20)\d{2}/.exec(String(info.CreationDate ?? ''));
  return {
    pages,
    tool: TOOLS.find(([, needle]) => source.includes(needle))?.[0] ?? (source.trim() ? 'other' : 'unknown'),
    year: year ? Number(year[0]) : null,
  };
}
