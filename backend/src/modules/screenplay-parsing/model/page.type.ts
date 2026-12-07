import type { TextLine } from './text-line.type.ts';

/** Size in PDF points, as the page is shown (after rotation). */
export type Page = {
  lines: TextLine[];
  width: number;
  height: number;
};
