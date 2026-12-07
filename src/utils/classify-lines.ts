import { BLANK_LINE_GAP, CONTINUED, SCENE_HEADING, OMITTED, PAGE_NUMBER, TRANSITION } from '../model/constants.ts';
import type { Layout } from '../model/layout.type.ts';
import type { LineKind } from '../model/line-kind.type.ts';
import type { Page } from '../model/page.type.ts';
import type { TaggedLine } from '../model/tagged-line.type.ts';
import type { TextLine } from '../model/text-line.type.ts';
import { isCharacterText } from './is-character-text.ts';
import { isNear } from './is-near.ts';
import { pageBand } from './page-band.ts';

/** A blank line or a new page ends a speech. */
export function classifyLines(pages: Page[], layout: Layout): TaggedLine[][] {
  return pages.map((page) => {
    let inDialogue = false;
    let parenOpen = false;
    return page.lines.map((line) => {
      if (line.gapBefore > BLANK_LINE_GAP * layout.lineHeight) {
        inDialogue = false;
        parenOpen = false;
      }
      const kind = lineKind(line, page.height, layout, inDialogue, parenOpen);
      inDialogue = kind === 'character' || kind === 'parenthetical' || kind === 'dialogue';
      parenOpen = kind === 'parenthetical' && !line.text.includes(')');
      return { line, kind };
    });
  });
}

function lineKind(line: TextLine, pageHeight: number, layout: Layout, inDialogue: boolean, parenOpen: boolean): LineKind {
  const text = line.text;
  if (PAGE_NUMBER.test(text) && pageBand(line.top, pageHeight) !== null) return 'page_number';
  if (text === '(MORE)') return 'more';
  if (CONTINUED.test(text)) return 'continued';
  if (OMITTED.test(text)) return 'omitted';
  if (SCENE_HEADING.test(text)) return 'scene_heading';
  if (TRANSITION.test(text)) return 'transition';
  if (inDialogue && (parenOpen || text.startsWith('('))) return 'parenthetical';
  if (isNear(line.x, layout.character) && isCharacterText(text)) return 'character';
  if (inDialogue && isNear(line.x, layout.dialogue)) return 'dialogue';
  if (isNear(line.x, layout.action)) return 'action';
  return 'other';
}
