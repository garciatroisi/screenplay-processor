import { SCENE_HEADING_PARTS, TIME_WORDS } from '../model/constants.ts';
import type { Scene } from '../model/scene.type.ts';
import type { TaggedLine } from '../model/tagged-line.type.ts';
import { characterName } from './character-name.ts';

const TRAILING_TIME = new RegExp(`^(.*?)\\s*[-–—]+\\s*((?:${TIME_WORDS})\\b.*)$`);

/** Lines before the first heading (title page, `FADE IN:`) belong to no scene. */
export function buildScenes(tagged: TaggedLine[][]): Scene[] {
  const scenes: Scene[] = [];
  tagged.forEach((page, pageIndex) =>
    page.forEach(({ line, kind }, lineIndex) => {
      if (kind === 'scene_heading') {
        scenes.push({ ...parseSceneHeading(line.text), index: scenes.length + 1, start: { page: pageIndex, line: lineIndex }, lastPage: pageIndex, cast: [] });
        return;
      }
      const scene = scenes.at(-1);
      if (!scene) return;
      scene.lastPage = pageIndex;
      if (kind !== 'character') return;
      const name = characterName(line.text).replace(/\s+/g, ' ').toUpperCase();
      if (!scene.cast.includes(name)) scene.cast.push(name);
    }),
  );
  return scenes;
}

function parseSceneHeading(heading: string): Pick<Scene, 'number' | 'heading' | 'intExt' | 'location' | 'time'> {
  const [, number = null, prefix = '', rest = heading] = SCENE_HEADING_PARTS.exec(heading) ?? [];
  const timed = TRAILING_TIME.exec(rest);
  return {
    number,
    heading,
    intExt: toIntExt(prefix),
    location: (timed ? timed[1] : rest).replace(/[\s\-–—]+$/, '').trim(),
    time: timed ? timed[2].replace(/[.\s]+$/, '') : null,
  };
}

function toIntExt(prefix: string): Scene['intExt'] {
  if (/\/|I\/E/.test(prefix)) return 'INT/EXT';
  if (/^INT/.test(prefix)) return 'INT';
  if (/^EXT/.test(prefix)) return 'EXT';
  return null;
}
