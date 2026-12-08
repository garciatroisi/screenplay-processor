import { BLANK_LINE_GAP } from '../../screenplay-parsing/model/constants.ts';
import type { TaggedLine } from '../../screenplay-parsing/model/tagged-line.type.ts';
import { SKIPPED_KINDS } from '../model/constants.ts';
import type { Paragraph } from '../model/paragraph.type.ts';
import type { RenderedScript } from '../model/rendered-script.type.ts';

type Block = { text: string; scene: number | null };
type OpenBlock = { kind: 'action'; parts: string[] } | { kind: 'speech'; label: string; parts: string[] };

const SEPARATOR = '\n\n';

/**
 * Typed lines as prose an LLM reads: action as paragraphs, each speech as `NAME: (aside) line`.
 * The name goes in front of every speech because column position, which says who speaks on the
 * page, does not survive as text.
 */
export function renderScript(tagged: TaggedLine[][], lineHeight: number): RenderedScript {
  const blocks = toBlocks(tagged, lineHeight);
  const paragraphs: Paragraph[] = [];
  let offset = 0;

  for (const block of blocks) {
    paragraphs.push({ text: block.text, start: offset, end: offset + block.text.length, scene: block.scene });
    offset += block.text.length + SEPARATOR.length;
  }

  return { text: blocks.map((block) => block.text).join(SEPARATOR), paragraphs };
}

function toBlocks(tagged: TaggedLine[][], lineHeight: number): Block[] {
  const blocks: Block[] = [];
  let scene: number | null = null;
  let open: OpenBlock | null = null;

  const close = () => {
    if (open === null) return;
    const body = open.parts.join(' ');
    blocks.push({ text: open.kind === 'speech' ? `${open.label}: ${body}` : body, scene });
    open = null;
  };

  for (const { line, kind } of tagged.flat()) {
    if (SKIPPED_KINDS.has(kind)) continue;
    const text = line.text.trim();

    if (kind === 'scene_heading') {
      close();
      scene = scene === null ? 0 : scene + 1;
      blocks.push({ text, scene });
    } else if (kind === 'character') {
      close();
      open = { kind: 'speech', label: text, parts: [] };
    } else if ((kind === 'dialogue' || kind === 'parenthetical') && open?.kind === 'speech') {
      open.parts.push(text);
    } else if (kind === 'transition') {
      close();
      blocks.push({ text, scene });
    } else {
      // A blank line in the PDF is what separates two action paragraphs.
      if (open?.kind !== 'action' || line.gapBefore > BLANK_LINE_GAP * lineHeight) {
        close();
        open = { kind: 'action', parts: [] };
      }
      open.parts.push(text);
    }
  }
  close();

  return blocks;
}
