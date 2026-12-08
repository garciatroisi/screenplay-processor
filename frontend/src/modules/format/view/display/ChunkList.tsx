import { ChevronDown, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

import type { ScreenplayChunk } from '@backend/modules/screenplay-chunking/model/screenplay-chunk.type.ts';
import type { Scene } from '@backend/modules/screenplay-parsing/model/scene.type.ts';

import { CopyButton } from '../../../../view/display/CopyButton.tsx';

type Props = {
  chunks: ScreenplayChunk[];
  scenes: Scene[];
  onOpenScene: (scene: Scene) => void;
};

type PassageEntry = { passage: ScreenplayChunk; scenes: Scene[] };

/**
 * Every passage liquid-os would send to extraction, with the scenes it holds. A passage's scenes
 * are read from the spans, as they would be there: the chunks themselves never point at each other.
 */
export function ChunkList({ chunks, scenes, onOpenScene }: Props) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const entries = useMemo(() => collect(chunks, scenes), [chunks, scenes]);

  if (!entries.length) {
    return <p className="p-4 text-sm text-secondary-text">No chunks: the script needs OCR or has no text.</p>;
  }

  const toggle = (index: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <ol className="min-h-0 flex-1 overflow-auto text-sm">
      {entries.map(({ passage, scenes: held }, i) => (
        <li key={passage.orderIndex} className="border-b border-secondary-border">
          <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-surface-2" onClick={() => toggle(i)}>
            {open.has(i) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <span className="font-medium">Passage {i + 1}</span>
            <span className="text-xs text-secondary-text">{held.length} scenes</span>
            <span className="ml-auto text-xs text-secondary-text">{passage.tokenCountEstimate} tok</span>
          </button>
          <div className="flex flex-wrap gap-1 px-3 pb-2 pl-8">
            {held.map((scene) => (
              <button
                key={scene.index}
                type="button"
                title={scene.heading}
                className="max-w-full truncate rounded bg-surface-3 px-1.5 text-[11px] hover:bg-highlight-bg"
                onClick={() => onOpenScene(scene)}
              >
                {scene.index} · {scene.location}
              </button>
            ))}
          </div>
          {open.has(i) && (
            <div className="space-y-2 px-3 pb-3 pl-8">
              {passage.precedingContext && (
                <p className="whitespace-pre-wrap rounded bg-surface-2 p-2 text-xs text-secondary-text">
                  <span className="font-semibold">Preceding context: </span>…{passage.precedingContext}
                </p>
              )}
              <div className="flex justify-end">
                <CopyButton value={passage.text} label="Copy text" />
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed">{passage.text}</pre>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

function collect(chunks: ScreenplayChunk[], scenes: Scene[]): PassageEntry[] {
  const sceneRows = chunks.filter((chunk) => chunk.chunkType === 'scene');
  return chunks
    .filter((chunk) => chunk.chunkType === 'passage')
    .map((passage) => ({
      passage,
      scenes: sceneRows
        .filter((row) => row.charSpanStart < passage.charSpanEnd && passage.charSpanStart < row.charSpanEnd)
        .map((row) => scenes[(row.structuralMetadata['sceneIndex'] as number) - 1]!),
    }));
}
