import { CHARS_PER_TOKEN } from '../model/constants.ts';

/** Same estimate as liquid-os `estimateTokens`. */
export function estimateTokens(text: string): number {
  return Math.max(1, Math.floor(text.length / CHARS_PER_TOKEN));
}
