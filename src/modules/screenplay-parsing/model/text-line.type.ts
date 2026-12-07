import type { TextItem } from './text-item.type.ts';

/** One visual line of a page: every run of text that shares a baseline. */
export type TextLine = {
  /** 0-based. */
  page: number;
  /** Left edge of the first run, in PDF points from the page's left edge. */
  x: number;
  /** Baseline, in PDF points from the page's top edge. */
  top: number;
  text: string;
  items: TextItem[];
  /** Points from the line above; Infinity for a page's first line. */
  gapBefore: number;
};
