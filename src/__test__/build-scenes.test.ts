import { describe, expect, it } from 'vitest';

import type { LineKind } from '../model/line-kind.type.ts';
import type { TaggedLine } from '../model/tagged-line.type.ts';
import { buildScenes } from '../utils/build-scenes.ts';

const tag = (kind: LineKind, text: string): TaggedLine => ({
  kind,
  line: { page: 0, x: 0, top: 0, text, items: [], gapBefore: 12 },
});

describe('buildScenes', () => {
  it('splits the script at headings, parses each heading, and collects who speaks', () => {
    const pages = [
      [tag('transition', 'FADE IN:'), tag('scene_heading', '4 EXT. DRISKILL HOTEL - PORTICO - DAY 4'), tag('character', 'JOE'), tag('dialogue', 'Run.')],
      [
        tag('character', "APRIL (CONT'D)"),
        tag('dialogue', 'Where?'),
        tag('character', 'JOE, (O.S.)'),
        tag('scene_heading', 'INT./EXT. BLUE CAMARO - CONTINUOUS'),
        tag('scene_heading', 'B8 INT. AIRPLANE B8'),
      ],
    ];

    const scenes = buildScenes(pages);

    expect(scenes.map(({ number, intExt, location, time, start, lastPage, cast }) => ({ number, intExt, location, time, start, lastPage, cast }))).toEqual([
      { number: '4', intExt: 'EXT', location: 'DRISKILL HOTEL - PORTICO', time: 'DAY', start: { page: 0, line: 1 }, lastPage: 1, cast: ['JOE', 'APRIL'] },
      { number: null, intExt: 'INT/EXT', location: 'BLUE CAMARO', time: 'CONTINUOUS', start: { page: 1, line: 3 }, lastPage: 1, cast: [] },
      { number: 'B8', intExt: 'INT', location: 'AIRPLANE', time: null, start: { page: 1, line: 4 }, lastPage: 1, cast: [] },
    ]);
  });
});
