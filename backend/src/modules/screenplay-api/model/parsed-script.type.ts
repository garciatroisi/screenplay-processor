import type { Layout } from '../../screenplay-parsing/model/layout.type.ts';
import type { LineKind } from '../../screenplay-parsing/model/line-kind.type.ts';
import type { Scene } from '../../screenplay-parsing/model/scene.type.ts';
import type { ScriptRow } from '../../format-study/model/script-row.type.ts';
import type { ScreenplayChunk } from '../../screenplay-chunking/model/screenplay-chunk.type.ts';

/** What the UI receives for one dropped PDF. Positions are PDF points, origin top-left. */
export type ParsedScript = {
  file: string;
  row: ScriptRow;
  layout: Layout | null;
  pages: ParsedPage[];
  /** Empty when the script needs OCR. */
  scenes: Scene[];
  /** What liquid-os would store and send to extraction; empty when the script needs OCR. */
  chunks: ScreenplayChunk[];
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
