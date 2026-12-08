import { AlertTriangle, ChevronLeft, ChevronRight, FileUp, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';

import { cn } from '../../../utils/cn.ts';
import { ThemeToggle } from '../../../view/display/ThemeToggle.tsx';

import type { LineKind } from '@backend/modules/screenplay-parsing/model/line-kind.type.ts';
import type { Scene } from '@backend/modules/screenplay-parsing/model/scene.type.ts';

import { useParsedScript } from '../service/use-parsed-script.ts';
import { ChunkList } from './display/ChunkList.tsx';
import { DropTarget } from './display/DropTarget.tsx';
import { KindBrowser } from './display/KindBrowser.tsx';
import { KindFilter } from './display/KindFilter.tsx';
import { LineList } from './display/LineList.tsx';
import { PageCanvas } from './display/PageCanvas.tsx';
import { RulesPanel } from './display/RulesPanel.tsx';
import { SceneList } from './display/SceneList.tsx';

type Tab = 'lines' | 'types' | 'scenes' | 'chunks';

const TABS: [Tab, string][] = [
  ['lines', 'This page'],
  ['types', 'By type'],
  ['scenes', 'Scenes'],
  ['chunks', 'Chunks'],
];

/**
 * One screenplay at a time: the page as printed, each line boxed in the color of the type the
 * parser gave it, and the rules the whole script follows. Dropping a PDF anywhere replaces it.
 */
export function FormatPage() {
  const { state, load } = useParsedScript();
  const [pageIndex, setPageIndex] = useState(0);
  const [hiddenKinds, setHiddenKinds] = useState<Set<LineKind>>(new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>('lines');
  const input = useRef<HTMLInputElement>(null);

  const script = state.status === 'ready' ? state.script : null;
  const pageCount = script?.pages.length ?? 0;
  const goTo = (target: number | ((current: number) => number)) => {
    setPageIndex((current) => {
      const index = typeof target === 'function' ? target(current) : target;
      if (!Number.isFinite(index)) return current;
      return Math.min(Math.max(index, 0), Math.max(pageCount - 1, 0));
    });
    setSelected(null);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === 'ArrowRight') goTo((current) => current + 1);
      if (event.key === 'ArrowLeft') goTo((current) => current - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Reset before the new script arrives, so no render pairs it with a page index from the last one.
  const open = (file: File) => {
    setPageIndex(0);
    setSelected(null);
    void load(file);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) open(file);
  };

  const openLine = (page: number, line: number) => {
    goTo(page);
    setSelected(line);
  };
  const openScene = (scene: Scene) => openLine(scene.start.page, scene.start.line);

  const toggleKind = (kind: LineKind) =>
    setHiddenKinds((current) => {
      const next = new Set(current);
      if (!next.delete(kind)) next.add(kind);
      return next;
    });

  return (
    <div className="flex h-screen flex-col" onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
      <header className="flex items-center gap-4 border-b border-main-border bg-surface-1 px-5 py-3">
        <h1 className="font-semibold">Screenplay format</h1>
        <span className="truncate text-sm text-secondary-text">
          {state.status === 'ready' && `${state.script.file}.pdf · ${pageCount} pages · ${String(state.script.row.tool)}`}
          {state.status === 'loading' && `Reading ${state.name}…`}
        </span>
        <button
          type="button"
          className="ml-auto flex items-center gap-2 rounded-md bg-main-text px-3 py-1.5 text-sm text-surface-0 hover:opacity-90"
          onClick={() => input.current?.click()}
        >
          <FileUp size={16} /> Open PDF
        </button>
        <ThemeToggle />
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) open(file);
            event.target.value = '';
          }}
        />
      </header>

      {state.status === 'idle' && <DropTarget />}
      {state.status === 'loading' && (
        <div className="flex flex-1 items-center justify-center gap-2 text-secondary-text">
          <Loader2 className="animate-spin" size={18} /> Parsing {state.name}…
        </div>
      )}
      {state.status === 'error' && (
        <div className="m-6 flex items-start gap-2 rounded-md bg-error-bg p-4 text-error">
          <AlertTriangle size={18} /> {state.message}
        </div>
      )}

      {state.status === 'ready' && (
        <div className="grid min-h-0 flex-1 grid-cols-[18rem_1fr_24rem]">
          <RulesPanel script={state.script} />

          <main className="flex min-h-0 flex-col overflow-hidden">
            {state.script.row.needs_ocr === true && (
              <div className="flex items-center gap-2 bg-attention-bg px-4 py-2 text-sm text-attention">
                <AlertTriangle size={16} /> No readable text layer: this script needs OCR. Showing the pages only.
              </div>
            )}
            <nav className="flex items-center justify-center gap-3 border-b border-secondary-border py-2 text-sm">
              <button type="button" className="rounded p-1 hover:bg-surface-2" onClick={() => goTo(pageIndex - 1)}>
                <ChevronLeft size={18} />
              </button>
              Page
              <input
                className="w-14 rounded border border-main-border px-1 text-center"
                value={pageIndex + 1}
                onChange={(event) => goTo(Number(event.target.value) - 1)}
              />
              of {pageCount}
              <button type="button" className="rounded p-1 hover:bg-surface-2" onClick={() => goTo(pageIndex + 1)}>
                <ChevronRight size={18} />
              </button>
            </nav>
            <div className="min-h-0 flex-1 overflow-auto p-6">
              <PageCanvas
                pdf={state.pdf}
                pageIndex={pageIndex}
                page={state.script.pages[pageIndex]}
                layout={state.script.layout}
                hiddenKinds={hiddenKinds}
                selected={selected}
                onSelect={setSelected}
              />
            </div>
          </main>

          <aside className="flex min-h-0 flex-col border-l border-main-border bg-surface-1">
            <div className="flex border-b border-secondary-border text-sm">
              {TABS.map(([name, label]) => (
                <button
                  key={name}
                  type="button"
                  className={cn('flex-1 py-2', tab === name ? 'border-b-2 border-main-text font-semibold' : 'text-secondary-text')}
                  onClick={() => setTab(name)}
                >
                  {name === 'scenes'
                    ? `${label} (${state.script.scenes.length})`
                    : name === 'chunks'
                      ? `${label} (${state.script.chunks.filter((chunk) => chunk.chunkType === 'passage').length})`
                      : label}
                </button>
              ))}
            </div>
            {tab === 'lines' ? (
              <>
                <KindFilter script={state.script} hiddenKinds={hiddenKinds} onToggle={toggleKind} />
                <LineList
                  lines={state.script.pages[pageIndex].lines}
                  hiddenKinds={hiddenKinds}
                  selected={selected}
                  onSelect={setSelected}
                />
              </>
            ) : tab === 'types' ? (
              <KindBrowser script={state.script} onOpen={openLine} />
            ) : tab === 'scenes' ? (
              <SceneList scenes={state.script.scenes} pageIndex={pageIndex} onOpen={openScene} />
            ) : (
              <ChunkList chunks={state.script.chunks} scenes={state.script.scenes} onOpenScene={openScene} />
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
