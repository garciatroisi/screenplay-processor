import type { LearnedLayout } from '../../screenplay-parsing/model/learned-layout.type.ts';
import type { LineKind } from '../../screenplay-parsing/model/line-kind.type.ts';
import type { Page } from '../../screenplay-parsing/model/page.type.ts';
import type { TaggedLine } from '../../screenplay-parsing/model/tagged-line.type.ts';
import type { TextLine } from '../../screenplay-parsing/model/text-line.type.ts';
import { characterName } from '../../screenplay-parsing/utils/character-name.ts';
import { isNear } from '../../screenplay-parsing/utils/is-near.ts';
import { pageBand } from '../../screenplay-parsing/utils/page-band.ts';
import { roundTo } from '../../screenplay-parsing/utils/round-to.ts';
import {
  ACT_MARKER,
  ELEMENT_PATTERNS,
  ENDING,
  EXTENSIONS,
  SCENE_HEADING_PATTERNS,
  SCENE_HEADING_PERIOD,
  LEADING_SCENE_NUMBER,
  MIN_CHARACTER_LINES_FOR_INTRO,
  POINTS_PER_INCH,
  REVISION_HEADER,
  REVISION_MARK,
  RIGHT_ALIGNED_MIN_OFFSET_PT,
  SCENE_NUMBER,
  TIME_OF_DAY,
} from '../model/constants.ts';
import type { ScriptRow } from '../model/script-row.type.ts';
import { deciles } from './deciles.ts';
import { median } from './median.ts';

const SPEECH_KINDS = new Set<LineKind>(['character', 'parenthetical', 'dialogue']);

/** Column positions are in inches from the page's left edge. */
export function measureScript(pages: Page[], learned: LearnedLayout, tagged: TaggedLine[][]): ScriptRow {
  const { layout, characterConsistency, dialogueConsistency } = learned;
  const all = tagged.flat();
  const ofKind = (kind: LineKind) => all.filter((t) => t.kind === kind).map((t) => t.line);
  const { action, character, dialogue, parenthetical } = layout;

  const sceneHeadings = ofKind('scene_heading');
  const characters = ofKind('character');
  const outsideSpeech = all.filter((t) => !SPEECH_KINDS.has(t.kind)).map((t) => t.line.text);
  const transitions = ofKind('transition').filter((l) => !l.text.startsWith('FADE IN'));
  const content = all.filter((t) => t.kind !== 'page_number');
  const numberedPages = tagged.slice(1).map((page) => page.find((t) => t.kind === 'page_number')?.line ?? null);
  const pageNumbers = numberedPages.filter((l): l is TextLine => l !== null);
  const gridFound = character !== null && dialogue !== null;

  return {
    title_page: isTitlePage(tagged[0] ?? []),
    starts_fade_in: pages.slice(0, 2).some((p) => p.lines.some((l) => l.text.startsWith('FADE IN'))),
    ends_fade_out: pages.slice(-2).some((p) => p.lines.some((l) => ENDING.test(l.text))),
    act_markers: all.some((t) => ACT_MARKER.test(t.line.text)),
    scene_headings: sceneHeadings.length,
    scene_heading_caps: ratio(sceneHeadings, (l) => l.text === l.text.toUpperCase()),
    scene_heading_int_period: ratio(sceneHeadings, (l) => SCENE_HEADING_PERIOD.test(l.text)),
    scene_heading_time_of_day: ratio(sceneHeadings, (l) => TIME_OF_DAY.test(l.text)),
    scene_heading_numbers: ratio(sceneHeadings, (l) => SCENE_NUMBER.test(l.text)),
    scene_heading_at_action_col: ratio(sceneHeadings, (l) => isNear(sceneHeadingTextStart(l), action)),
    grid_found: gridFound,
    grid_order: character !== null && dialogue !== null && character > dialogue && dialogue > action,
    paren_between:
      character === null || dialogue === null || parenthetical === null
        ? null
        : character > parenthetical && parenthetical > dialogue,
    action_in: inches(action),
    parenthetical_in: inches(parenthetical),
    dialogue_in: inches(dialogue),
    character_in: inches(character),
    character_consistency: characterConsistency,
    dialogue_consistency: dialogueConsistency,
    grid_coverage: content.length ? roundTo(1 - content.filter((t) => t.kind === 'other').length / content.length, 3) : null,
    dialogue_width_p90: widthP90(ofKind('dialogue')),
    action_width_p90: widthP90(ofKind('action')),
    monospace_share: monospaceShare(all),
    ...Object.fromEntries(Object.entries(EXTENSIONS).map(([name, rx]) => [name, characters.some((l) => rx.test(l.text))])),
    ...Object.fromEntries(Object.entries(SCENE_HEADING_PATTERNS).map(([name, rx]) => [name, sceneHeadings.some((l) => rx.test(l.text))])),
    ...Object.fromEntries(Object.entries(ELEMENT_PATTERNS).map(([name, rx]) => [name, outsideSpeech.some((t) => rx.test(t))])),
    uses_revision_mark: all.some((t) => REVISION_MARK.test(t.line.text)),
    uses_revision_header: all.some(
      (t) => pageBand(t.line.top, pages[t.line.page].height) === 'top' && REVISION_HEADER.test(t.line.text),
    ),
    uses_more: all.some((t) => t.kind === 'more'),
    uses_continued: all.some((t) => t.kind === 'continued'),
    uses_omitted: all.some((t) => t.kind === 'omitted'),
    transitions: transitions.length,
    transitions_right_aligned: ratio(transitions, (l) => l.x - action >= RIGHT_ALIGNED_MIN_OFFSET_PT),
    page_numbers: numberedPages.length ? roundTo(pageNumbers.length / numberedPages.length, 3) : null,
    page_number_top: ratio(pageNumbers, (l) => pageBand(l.top, pages[l.page].height) === 'top'),
    page_number_period: ratio(pageNumbers, (l) => l.text.endsWith('.')),
    lines_per_page: pages.length > 1 ? median(pages.slice(1).map((p) => p.lines.length)) : null,
    intro_caps: introCaps(all),
  };
}

function isTitlePage(page: TaggedLine[]): boolean {
  return page.length > 0 && page.length <= 30 && !page.some((t) => ['scene_heading', 'character', 'dialogue'].includes(t.kind));
}

function ratio(lines: TextLine[], predicate: (line: TextLine) => boolean): number | null {
  return lines.length ? roundTo(lines.filter(predicate).length / lines.length, 3) : null;
}

/** Where the scene heading's words start: a scene number can be its own run, or share one with them. */
function sceneHeadingTextStart(line: TextLine): number {
  const [first, second] = line.items;
  const prefix = LEADING_SCENE_NUMBER.exec(first.text)?.[0];
  if (!prefix) return line.x;
  if (prefix.length >= first.text.length) return second?.x ?? line.x;
  return first.x + (prefix.length * first.width) / first.text.length;
}

function inches(points: number | null): number | null {
  return points === null ? null : roundTo(points / POINTS_PER_INCH, 2);
}

function widthP90(lines: TextLine[]): number | null {
  return lines.length >= 2 ? deciles(lines.map((l) => l.text.length)).at(-1)! : null;
}

/** Share of characters set in a fixed-width font: what makes a column a fixed number of characters wide. */
function monospaceShare(all: TaggedLine[]): number | null {
  const items = all.flatMap((t) => t.line.items);
  const total = items.reduce((n, item) => n + item.text.length, 0);
  if (!total) return null;
  const monospace = items.filter((item) => item.fontFamily === 'monospace').reduce((n, item) => n + item.text.length, 0);
  return roundTo(monospace / total, 3);
}

/** Share of recurring speakers whose name shows up in caps in action before they first speak. */
function introCaps(all: TaggedLine[]): number | null {
  const actionText: string[] = [];
  const firstSpoken = new Map<string, number>();
  const lineCounts = new Map<string, number>();
  let length = 0;

  for (const { line, kind } of all) {
    if (kind === 'action') {
      actionText.push(line.text);
      length += line.text.length + 1;
    } else if (kind === 'character') {
      const name = characterName(line.text);
      lineCounts.set(name, (lineCounts.get(name) ?? 0) + 1);
      if (!firstSpoken.has(name)) firstSpoken.set(name, length);
    }
  }

  const joined = actionText.join('\n');
  const names = [...lineCounts].filter(([, n]) => n >= MIN_CHARACTER_LINES_FOR_INTRO).map(([name]) => name);
  if (!names.length) return null;
  const introduced = names.filter((name) => {
    const pattern = new RegExp(`(?<![A-Z])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Z])`);
    return pattern.test(joined.slice(0, firstSpoken.get(name)));
  });
  return roundTo(introduced.length / names.length, 3);
}
