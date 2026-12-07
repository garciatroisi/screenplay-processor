import { CHARACTER_NAME } from '../model/constants.ts';
import { characterName } from './character-name.ts';

export function isCharacterText(text: string): boolean {
  return CHARACTER_NAME.test(characterName(text)) && !text.endsWith(':');
}
