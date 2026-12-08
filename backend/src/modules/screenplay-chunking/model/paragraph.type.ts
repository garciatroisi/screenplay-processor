/** One block of the rendered script: a heading, an action paragraph, a speech, or a transition. */
export type Paragraph = {
  text: string;
  start: number;
  end: number;
  /** Index into `Screenplay.scenes`; null for what comes before the first heading. */
  scene: number | null;
};
