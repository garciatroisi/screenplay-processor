import type { LineKind } from './line-kind.type.ts';
import type { TextLine } from './text-line.type.ts';

export type TaggedLine = {
  line: TextLine;
  kind: LineKind;
};
