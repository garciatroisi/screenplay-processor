/** One run of text on a line, as the PDF placed it. */
export type TextItem = {
  /** Left edge, in PDF points from the page's left edge. */
  x: number;
  width: number;
  text: string;
  /** pdf.js's generic family (`monospace`, `serif`, `sans-serif`), not the font's own name. */
  fontFamily: string;
};
