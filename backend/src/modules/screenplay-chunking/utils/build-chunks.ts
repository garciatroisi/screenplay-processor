import type { Scene } from '../../screenplay-parsing/model/scene.type.ts';
import type { Screenplay } from '../../screenplay-parsing/model/screenplay.type.ts';
import { MAX_TOKENS, PRECEDING_MIN_CHARS, TARGET_TOKENS } from '../model/constants.ts';
import type { Paragraph } from '../model/paragraph.type.ts';
import type { ScreenplayChunk } from '../model/screenplay-chunk.type.ts';
import { estimateTokens } from './estimate-tokens.ts';
import { getTrailingText } from './get-trailing-text.ts';
import { renderScript } from './render-script.ts';

/**
 * A screenplay as liquid-os chunks: the document, then each passage followed by the scenes that start in it.
 *
 * Scenes and passages are both children of the document. A passage packs whole scenes up to the
 * target size and carries only text; what a scene is lives on its own row. Which scenes a passage
 * holds is read from the spans, so neither row copies the other.
 */
export function buildChunks({ tagged, scenes, learned }: Screenplay): ScreenplayChunk[] {
  if (tagged === null || scenes === null || learned === null) return [];
  const { text, paragraphs } = renderScript(tagged, learned.layout.lineHeight);
  if (paragraphs.length === 0) return [];

  const groups = groupByScene(paragraphs);
  const chunks: ScreenplayChunk[] = [
    {
      text: '',
      chunkType: 'document',
      orderIndex: 0,
      charSpanStart: 0,
      charSpanEnd: text.length,
      tokenCountEstimate: estimateTokens(text),
      parentIndex: null,
      precedingContext: null,
      structuralMetadata: {},
    },
  ];
  let previous: string | null = null;
  let nextGroup = 0;

  for (const passage of packPassages(groups, text)) {
    const start = passage[0]!.start;
    const end = passage.at(-1)!.end;
    const passageText = text.slice(start, end);

    chunks.push({
      text: passageText,
      chunkType: 'passage',
      orderIndex: chunks.length,
      charSpanStart: start,
      charSpanEnd: end,
      tokenCountEstimate: estimateTokens(passageText),
      parentIndex: 0,
      precedingContext: previous === null ? null : getTrailingText(previous, PRECEDING_MIN_CHARS),
      structuralMetadata: {},
    });
    previous = passageText;

    for (; nextGroup < groups.length && groups[nextGroup]![0]!.start < end; nextGroup++) {
      const group = groups[nextGroup]!;
      const scene = group[0]!.scene;
      if (scene === null) continue;
      chunks.push(toSceneChunk(scenes[scene]!, group, text, chunks.length));
    }
  }

  return chunks;
}

/** Runs of paragraphs that share a scene; what precedes the first heading is a run of its own. */
function groupByScene(paragraphs: Paragraph[]): Paragraph[][] {
  const groups: Paragraph[][] = [];
  for (const paragraph of paragraphs) {
    const last = groups.at(-1);
    if (last && last[0]!.scene === paragraph.scene) last.push(paragraph);
    else groups.push([paragraph]);
  }
  return groups;
}

/** Whole scenes up to the target; a scene over the maximum is split between paragraphs, on its own. */
function packPassages(groups: Paragraph[][], text: string): Paragraph[][] {
  const passages: Paragraph[][] = [];
  let open: Paragraph[] = [];

  for (const group of groups) {
    if (spanTokens(text, group[0]!, group.at(-1)!) > MAX_TOKENS) {
      if (open.length > 0) passages.push(open);
      open = [];
      passages.push(...splitGroup(group, text));
      continue;
    }
    if (open.length > 0 && spanTokens(text, open[0]!, group.at(-1)!) > TARGET_TOKENS) {
      passages.push(open);
      open = [];
    }
    open.push(...group);
  }
  if (open.length > 0) passages.push(open);

  return passages;
}

function spanTokens(text: string, first: Paragraph, last: Paragraph): number {
  return estimateTokens(text.slice(first.start, last.end));
}

function splitGroup(group: Paragraph[], text: string): Paragraph[][] {
  const pieces: Paragraph[][] = [];
  let piece: Paragraph[] = [];
  for (const paragraph of group) {
    if (piece.length > 0 && spanTokens(text, piece[0]!, paragraph) > TARGET_TOKENS) {
      pieces.push(piece);
      piece = [];
    }
    piece.push(paragraph);
  }
  if (piece.length > 0) pieces.push(piece);
  return pieces;
}

function toSceneChunk(scene: Scene, group: Paragraph[], text: string, orderIndex: number): ScreenplayChunk {
  const start = group[0]!.start;
  const end = group.at(-1)!.end;
  return {
    text: '',
    chunkType: 'scene',
    orderIndex,
    charSpanStart: start,
    charSpanEnd: end,
    tokenCountEstimate: estimateTokens(text.slice(start, end)),
    parentIndex: 0,
    precedingContext: null,
    structuralMetadata: {
      sceneIndex: scene.index,
      sceneNumber: scene.number,
      heading: scene.heading,
      intExt: scene.intExt,
      location: scene.location,
      time: scene.time,
      cast: scene.cast,
    },
  };
}
