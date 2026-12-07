import type { StructuredTextItem } from 'unpdf';

import { SAME_LINE_TOLERANCE_PT, WORD_GAP_FONT_SHARE } from '../model/constants.ts';
import type { TextLine } from '../model/text-line.type.ts';

type PositionedItem = Pick<StructuredTextItem, 'str' | 'x' | 'y' | 'width' | 'fontSize' | 'fontFamily'>;
type PlacedItem = { x: number; top: number; width: number; text: string; fontSize: number; fontFamily: string };

/** Maps a point in PDF space to the page as it is shown: origin top-left, after any page rotation. */
export type ToPagePoint = (x: number, y: number) => [x: number, top: number];

export function groupLines(items: PositionedItem[], page: number, toPagePoint: ToPagePoint): TextLine[] {
  const placed = items
    .filter((item) => item.str.trim() !== '')
    .map((item) => place(item, toPagePoint))
    .sort((a, b) => a.top - b.top || a.x - b.x);

  const rows: PlacedItem[][] = [];
  for (const item of placed) {
    const row = rows.at(-1);
    if (row && Math.abs(item.top - row[0].top) <= SAME_LINE_TOLERANCE_PT) row.push(item);
    else rows.push([item]);
  }

  return rows.map((row, i) => {
    const sorted = row.sort((a, b) => a.x - b.x);
    return {
      page,
      x: sorted[0].x,
      top: row[0].top,
      text: joinRuns(sorted),
      items: sorted.map(({ x, width, text, fontFamily }) => ({ x, width, text, fontFamily })),
      gapBefore: i === 0 ? Infinity : row[0].top - rows[i - 1][0].top,
    };
  });
}

/** A run's leading spaces would put its left edge before the first letter. */
function place(item: PositionedItem, toPagePoint: ToPagePoint): PlacedItem {
  const lead = item.str.length - item.str.trimStart().length;
  const charWidth = item.width / item.str.length;
  const [x, top] = toPagePoint(item.x, item.y);
  return {
    x: x + lead * charWidth,
    top,
    width: item.width - lead * charWidth,
    text: item.str.trimStart(),
    fontSize: item.fontSize,
    fontFamily: item.fontFamily,
  };
}

function joinRuns(runs: PlacedItem[]): string {
  let text = runs[0].text;
  for (let i = 1; i < runs.length; i++) {
    const previous = runs[i - 1];
    const gap = runs[i].x - (previous.x + previous.width);
    text += (gap > WORD_GAP_FONT_SHARE * runs[i].fontSize ? ' ' : '') + runs[i].text;
  }
  return text.replace(/\s+/g, ' ').trim();
}
