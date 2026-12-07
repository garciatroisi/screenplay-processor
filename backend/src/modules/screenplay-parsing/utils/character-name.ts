import { TRAILING_EXTENSION } from '../model/constants.ts';

/** A character name without its extensions, or a stray trailing comma: `JO (V.O.) (CONT'D)` → `JO`, `DUBOIS,` → `DUBOIS`. */
export function characterName(text: string): string {
  let previous: string | undefined;
  let name = text;
  while (previous !== name) {
    previous = name;
    name = name.replace(TRAILING_EXTENSION, '');
  }
  return name.trim().replace(/,+$/, '');
}
