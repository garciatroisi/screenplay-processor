import type { Layout } from './layout.type.ts';

export type LearnedLayout = {
  layout: Layout;
  /** Share of character-name candidates that sit on the learned character column; null when there were none. */
  characterConsistency: number | null;
  dialogueConsistency: number | null;
};
