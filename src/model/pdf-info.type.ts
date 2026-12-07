export type PdfInfo = {
  pages: number;
  /** Authoring tool read from Creator/Producer, normalised to one of `TOOLS`. */
  tool: string;
  /** Year the PDF was created, not the film's release year. */
  year: number | null;
};
