import { describe, expect, it } from 'vitest';

import { groupLines } from '../utils/group-lines.ts';

const PAGE_HEIGHT = 792;
const run = (str: string, x: number, top: number, width = str.length * 7.2) => ({
  str,
  x,
  y: PAGE_HEIGHT - top,
  width,
  fontSize: 12,
  fontFamily: 'monospace',
});

describe('groupLines', () => {
  it('joins runs on one baseline into a line, top to bottom, with real left edges and gaps', () => {
    const lines = groupLines(
      [
        run('No!', 180, 96),
        run('TONY', 266, 84),
        run('4', 72, 60),
        run('EXT. STREET', 108, 60.8),
        run('- DAY', 194, 60),
        run('   KNOWLES', 244.4, 84 + 24),
      ],
      0,
      (x, y) => [x, PAGE_HEIGHT - y],
    );

    expect(lines.map((l) => [l.text, l.x, l.gapBefore])).toEqual([
      ['4 EXT. STREET - DAY', 72, Infinity],
      ['TONY', 266, 24],
      ['No!', 180, 12],
      ['KNOWLES', 266, 12],
    ]);
  });
});
