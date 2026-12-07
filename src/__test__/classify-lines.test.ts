import { describe, expect, it } from 'vitest';

import type { TextLine } from '../model/text-line.type.ts';
import { classifyLines } from '../utils/classify-lines.ts';
import { learnLayout } from '../utils/learn-layout.ts';

const ACTION = 108;
const PARENTHETICAL = 223;
const DIALOGUE = 180;
const CHARACTER = 266;

/** [left edge, blank lines before, text], laid out top to bottom 12pt apart. */
const SCRIPT: [number, number, string][] = [
  [540, 0, '4.'],
  [ACTION, 1, 'A4 EXT. STREET - DAY A4'],
  [ACTION, 1, 'Knowles stands at the edge of the track. A train'],
  [ACTION, 0, 'pulls in on the opposite side. Tony watches from'],
  [ACTION, 0, 'the door of his own train, frozen.'],
  [CHARACTER, 1, 'KNOWLES (O.S.)'],
  [PARENTHETICAL, 0, '(yelling)'],
  [DIALOGUE, 0, "Look! I'M CLEAN NOW!"],
  [ACTION, 1, 'He steps off the platform.'],
  [CHARACTER, 1, 'TONY,'],
  [DIALOGUE, 0, 'No!'],
  [CHARACTER, 1, "KNOWLES (CONT'D)"],
  [DIALOGUE, 0, 'Too late.'],
  [432, 1, 'CUT TO:'],
  [ACTION, 1, 'C8 CONTINUED: C8'],
  [54, 1, 'G32 OMITTED G32'],
];

function toLines(script: [number, number, string][]): TextLine[] {
  let top = 36;
  return script.map(([x, blanks, text], i) => {
    const gap = (blanks + 1) * 12;
    top += i === 0 ? 0 : gap;
    return { page: 0, x, top, text, items: [{ x, width: text.length * 7.2, text, fontFamily: 'monospace' }], gapBefore: i === 0 ? Infinity : gap };
  });
}

describe('classifyLines', () => {
  it('learns the columns from the script and types each line by them', () => {
    const pages = [{ lines: toLines(SCRIPT), width: 612, height: 792 }];

    const { layout, characterConsistency } = learnLayout(pages);
    const kinds = classifyLines(pages, layout)[0].map((t) => t.kind);

    expect(layout).toEqual({ action: ACTION, character: CHARACTER, dialogue: DIALOGUE, parenthetical: PARENTHETICAL, lineHeight: 12 });
    expect(characterConsistency).toBe(1);
    expect(kinds).toEqual([
      'page_number',
      'scene_heading',
      'action',
      'action',
      'action',
      'character',
      'parenthetical',
      'dialogue',
      'action',
      'character',
      'dialogue',
      'character',
      'dialogue',
      'transition',
      'continued',
      'omitted',
    ]);
  });
});
