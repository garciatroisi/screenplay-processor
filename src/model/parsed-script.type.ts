import type { Layout } from './layout.type.ts';
import type { LineKind } from './line-kind.type.ts';
import type { Scene } from './scene.type.ts';
import type { ScriptRow } from './script-row.type.ts';

/** What the UI receives for one dropped PDF. Positions are PDF points, origin top-left. */
export type ParsedScript = {
  file: string;
  row: ScriptRow;
  layout: Layout | null;
  pages: ParsedPage[];
  /** Empty when the script needs OCR. */
  scenes: Scene[];
};

export type ParsedPage = {
  width: number;
  height: number;
  lines: ParsedLine[];
};

export type ParsedLine = {
  x: number;
  right: number;
  /** Baseline. */
  top: number;
  text: string;
  /** Null when the script needs OCR and its lines were never typed. */
  kind: LineKind | null;
};
