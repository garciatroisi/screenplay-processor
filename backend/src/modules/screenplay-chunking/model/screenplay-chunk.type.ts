import type { ChunkType } from './chunk-type.type.ts';

/** Same shape as liquid-os `HierarchicalChunk`, so the output can move over as is. */
export type ScreenplayChunk = {
  text: string;
  chunkType: ChunkType;
  orderIndex: number;
  charSpanStart: number;
  charSpanEnd: number;
  tokenCountEstimate: number;
  parentIndex: number | null;
  precedingContext: string | null;
  structuralMetadata: Record<string, unknown>;
};
