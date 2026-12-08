import type { Paragraph } from './paragraph.type.ts';

/** The script as the text the LLM reads, with where each block sits in it. */
export type RenderedScript = {
  text: string;
  paragraphs: Paragraph[];
};
