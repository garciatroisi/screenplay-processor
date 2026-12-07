import {
  BLANK_LINE_GAP,
  COLUMN_TOLERANCE_PT,
  SCENE_HEADING,
  MIN_ACTION_LINE_SHARE,
  MIN_CHARACTER_OFFSET_PT,
  MIN_LINE_GAP_SHARE,
  TRANSITION,
} from '../model/constants.ts';
import type { LearnedLayout } from '../model/learned-layout.type.ts';
import type { Page } from '../model/page.type.ts';
import { isCharacterText } from './is-character-text.ts';
import { isNear } from './is-near.ts';
import { roundTo } from './round-to.ts';

/** 12pt Courier, single-spaced: what a script with no two lines on one page would have used. */
const DEFAULT_LINE_HEIGHT = 12;

/**
 * Columns are learned per script because only their order is standard: where the character name
 * sits depends on the tool and the era. A character name is an all-caps line right of action
 * followed straight away by a line that sits between the two.
 */
export function learnLayout(pages: Page[]): LearnedLayout {
  const lines = pages.flatMap((page) => page.lines);
  const gaps = lines.filter((l) => Number.isFinite(l.gapBefore) && l.gapBefore > 0).map((l) => l.gapBefore);
  const lineHeight = gaps.length ? smallestCommon(gaps, MIN_LINE_GAP_SHARE) : DEFAULT_LINE_HEIGHT;
  const action = smallestCommon(
    lines.map((l) => l.x),
    MIN_ACTION_LINE_SHARE,
  );
  const characters: number[] = [];
  const dialogue: number[] = [];
  const parentheticals: number[] = [];

  for (const page of pages) {
    page.lines.forEach((line, i) => {
      const next = page.lines.at(i + 1);
      if (!next || next.gapBefore > BLANK_LINE_GAP * lineHeight) return;
      if (SCENE_HEADING.test(line.text) || TRANSITION.test(line.text) || !isCharacterText(line.text)) return;
      if (line.x < action + MIN_CHARACTER_OFFSET_PT) return;
      if (next.x <= action + COLUMN_TOLERANCE_PT || next.x >= line.x - COLUMN_TOLERANCE_PT) return;
      characters.push(line.x);
      (next.text.startsWith('(') ? parentheticals : dialogue).push(next.x);
    });
  }

  const layout = { action, character: mode(characters), dialogue: mode(dialogue), parenthetical: mode(parentheticals), lineHeight };
  return {
    layout,
    characterConsistency: shareNear(characters, layout.character),
    dialogueConsistency: shareNear(dialogue, layout.dialogue),
  };
}

function mode(values: number[]): number | null {
  const counts = countRounded(values);
  let best: number | null = null;
  for (const [value, count] of counts) if (best === null || count > (counts.get(best) ?? 0)) best = value;
  return best;
}

/**
 * The smallest value that holds a real share of all values. The most common one would be wrong
 * for both uses: dialogue lines can outnumber action lines, and blank-line gaps can outnumber single ones.
 */
function smallestCommon(values: number[], minShare: number): number {
  const counts = countRounded(values);
  const common = [...counts].filter(([, n]) => n >= minShare * values.length).map(([v]) => v);
  return Math.min(...(common.length ? common : counts.keys()));
}

function countRounded(values: number[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const value of values) counts.set(Math.round(value), (counts.get(Math.round(value)) ?? 0) + 1);
  return counts;
}

function shareNear(values: number[], column: number | null): number | null {
  return values.length ? roundTo(values.filter((v) => isNear(v, column)).length / values.length, 3) : null;
}
