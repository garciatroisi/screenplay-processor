import type { LearnedLayout } from './learned-layout.type.ts';
import type { Page } from './page.type.ts';
import type { PdfInfo } from './pdf-info.type.ts';
import type { Scene } from './scene.type.ts';
import type { TaggedLine } from './tagged-line.type.ts';

/** Everything read from one PDF. What comes from typed lines is null when the script needs OCR. */
export type Screenplay = {
  info: PdfInfo;
  /** Share of text tokens that read as words; low when the text layer is broken. */
  wordlike: number;
  needsOcr: boolean;
  pages: Page[];
  learned: LearnedLayout | null;
  tagged: TaggedLine[][] | null;
  scenes: Scene[] | null;
};
