import type { Screenplay } from '../../screenplay-parsing/model/screenplay.type.ts';
import { roundTo } from '../../screenplay-parsing/utils/round-to.ts';
import type { ScriptRow } from '../model/script-row.type.ts';
import { measureScript } from './measure-script.ts';

/** One CSV row: what the file is, then what its typed lines measure. */
export function measureScreenplay(file: string, { info, wordlike, needsOcr, pages, learned, tagged }: Screenplay): ScriptRow {
  const row: ScriptRow = {
    ...identityRow(file, info.tool),
    pdf_year: info.year,
    text_quality: roundTo(wordlike, 2),
    needs_ocr: needsOcr,
    pages: info.pages,
  };
  if (!learned || !tagged) return row;
  return { ...row, ...measureScript(pages, learned, tagged) };
}

/** The corpus marks TV pilots in the file name; everything else is a film. */
export function identityRow(file: string, tool: string): ScriptRow {
  return { file, kind: /pilot/i.test(file) ? 'tv_pilot' : 'film', tool };
}
