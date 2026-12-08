import { describe, expect, it } from 'vitest';

import type { LineKind } from '../../screenplay-parsing/model/line-kind.type.ts';
import type { Scene } from '../../screenplay-parsing/model/scene.type.ts';
import type { Screenplay } from '../../screenplay-parsing/model/screenplay.type.ts';
import type { TaggedLine } from '../../screenplay-parsing/model/tagged-line.type.ts';
import { buildChunks } from '../utils/build-chunks.ts';

const LINE_HEIGHT = 12;

const tag = (kind: LineKind, text: string, gapBefore = LINE_HEIGHT): TaggedLine => ({
  kind,
  line: { page: 0, x: 0, top: 0, text, items: [], gapBefore },
});

const scene = (index: number, location: string, cast: string[]): Scene => ({
  index,
  number: null,
  heading: `INT. ${location} - DAY`,
  intExt: 'INT',
  location,
  time: 'DAY',
  start: { page: 0, line: 0 },
  lastPage: 0,
  cast,
});

const screenplay = (tagged: TaggedLine[], scenes: Scene[]): Screenplay =>
  ({
    tagged: [tagged],
    scenes,
    learned: { layout: { action: 0, character: null, dialogue: null, parenthetical: null, lineHeight: LINE_HEIGHT } },
  }) as unknown as Screenplay;

describe('buildChunks', () => {
  it('packs whole scenes into one passage, each scene row following it with its own span', () => {
    const chunks = buildChunks(
      screenplay(
        [
          tag('transition', 'FADE IN:'),
          tag('scene_heading', 'INT. KITCHEN - DAY'),
          tag('action', 'Ana opens the fridge.'),
          tag('action', 'Empty.'),
          tag('character', 'ANA'),
          tag('parenthetical', '(to herself)'),
          tag('dialogue', 'Again.'),
          tag('page_number', '2.'),
          tag('scene_heading', 'INT. HALL - DAY'),
          tag('action', 'She leaves.'),
        ],
        [scene(1, 'KITCHEN', ['ANA']), scene(2, 'HALL', [])],
      ),
    );

    expect(chunks.map((chunk) => chunk.chunkType)).toEqual(['document', 'passage', 'scene', 'scene']);
    const [, passage, kitchen, hall] = chunks;
    expect(passage!.text).toBe(
      'FADE IN:\n\nINT. KITCHEN - DAY\n\nAna opens the fridge. Empty.\n\nANA: (to herself) Again.\n\nINT. HALL - DAY\n\nShe leaves.',
    );
    expect(passage!.text.slice(kitchen!.charSpanStart, kitchen!.charSpanEnd)).toBe(
      'INT. KITCHEN - DAY\n\nAna opens the fridge. Empty.\n\nANA: (to herself) Again.',
    );
    expect(hall!.structuralMetadata).toMatchObject({ sceneIndex: 2, location: 'HALL', cast: [] });
  });

  it('splits a scene over the maximum between paragraphs, its scene row spanning every piece', () => {
    const paragraph = 'word '.repeat(80).trim();
    const longScene = Array.from({ length: 25 }, () => tag('action', paragraph, LINE_HEIGHT * 2));
    const chunks = buildChunks(
      screenplay([tag('scene_heading', 'INT. KITCHEN - DAY'), ...longScene], [scene(1, 'KITCHEN', [])]),
    );

    const passages = chunks.filter((chunk) => chunk.chunkType === 'passage');
    const [sceneRow] = chunks.filter((chunk) => chunk.chunkType === 'scene');
    expect(passages).toHaveLength(2);
    expect(passages.every((passage) => passage.tokenCountEstimate <= 1500)).toBe(true);
    const preceding = passages[1]!.precedingContext!;
    expect(passages[0]!.text.endsWith(preceding) && preceding.length >= 200).toBe(true);
    expect([sceneRow!.charSpanStart, sceneRow!.charSpanEnd]).toEqual([passages[0]!.charSpanStart, passages[1]!.charSpanEnd]);
  });
});
