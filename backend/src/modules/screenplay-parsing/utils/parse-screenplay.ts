import { MIN_CHARS_PER_PAGE, MIN_WORDLIKE_RATIO } from '../model/constants.ts';
import type { Screenplay } from '../model/screenplay.type.ts';
import { buildScenes } from './build-scenes.ts';
import { classifyLines } from './classify-lines.ts';
import { learnLayout } from './learn-layout.ts';
import { readPdf } from './read-pdf.ts';
import { textQuality } from './text-quality.ts';

export async function parseScreenplay(data: Uint8Array): Promise<Screenplay> {
  const { info, pages } = await readPdf(data);
  const text = pages.flatMap((page) => page.lines.map((line) => line.text)).join('\n');
  const { charsPerPage, wordlike } = textQuality(text, info.pages);
  const needsOcr = charsPerPage < MIN_CHARS_PER_PAGE || wordlike < MIN_WORDLIKE_RATIO;
  if (needsOcr) return { info, wordlike, needsOcr, pages, learned: null, tagged: null, scenes: null };

  const learned = learnLayout(pages);
  const tagged = classifyLines(pages, learned.layout);
  return { info, wordlike, needsOcr, pages, learned, tagged, scenes: buildScenes(tagged) };
}
