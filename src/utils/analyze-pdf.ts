import { MIN_CHARS_PER_PAGE, MIN_WORDLIKE_RATIO } from '../model/constants.ts';
import type { Analysis } from '../model/analysis.type.ts';
import type { ScriptRow } from '../model/script-row.type.ts';
import { buildScenes } from './build-scenes.ts';
import { classifyLines } from './classify-lines.ts';
import { learnLayout } from './learn-layout.ts';
import { measureScript } from './measure-script.ts';
import { readPdf } from './read-pdf.ts';
import { roundTo } from './round-to.ts';
import { textQuality } from './text-quality.ts';

export async function analyzePdf(data: Uint8Array, file: string): Promise<Analysis> {
  const { info, pages } = await readPdf(data);
  const text = pages.flatMap((page) => page.lines.map((line) => line.text)).join('\n');
  const { charsPerPage, wordlike } = textQuality(text, info.pages);
  const needsOcr = charsPerPage < MIN_CHARS_PER_PAGE || wordlike < MIN_WORDLIKE_RATIO;
  const row: ScriptRow = {
    file,
    kind: /pilot/i.test(file) ? 'tv_pilot' : 'film',
    tool: info.tool,
    pdf_year: info.year,
    text_quality: roundTo(wordlike, 2),
    needs_ocr: needsOcr,
    pages: info.pages,
  };
  if (needsOcr) return { row, pages, learned: null, tagged: null, scenes: null };

  const learned = learnLayout(pages);
  const tagged = classifyLines(pages, learned.layout);
  return { row: { ...row, ...measureScript(pages, learned, tagged) }, pages, learned, tagged, scenes: buildScenes(tagged) };
}
