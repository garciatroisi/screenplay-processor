import type { Scene } from '@backend/modules/screenplay-parsing/model/scene.type.ts';

import { cn } from '../../../../utils/cn.ts';

type Props = {
  scenes: Scene[];
  pageIndex: number;
  onOpen: (scene: Scene) => void;
};

/** Every scene with its place, time, pages, and who speaks in it. Scenes on the current page are marked. */
export function SceneList({ scenes, pageIndex, onOpen }: Props) {
  if (!scenes.length) {
    return <p className="p-4 text-sm text-secondary-text">No scene headings found.</p>;
  }

  return (
    <ol className="min-h-0 flex-1 overflow-auto text-sm">
      {scenes.map((scene) => (
        <li key={scene.index}>
          <button
            type="button"
            className={cn(
              'w-full border-b border-secondary-border px-3 py-2 text-left hover:bg-surface-2',
              scene.start.page <= pageIndex && pageIndex <= scene.lastPage && 'bg-highlight-bg',
            )}
            onClick={() => onOpen(scene)}
          >
            <div className="flex items-baseline gap-2">
              <span className="w-8 shrink-0 text-xs text-secondary-text">{scene.number ?? scene.index}</span>
              {scene.intExt && <span className="rounded bg-surface-3 px-1 text-[10px] font-semibold">{scene.intExt}</span>}
              <span className="truncate font-medium">{scene.location}</span>
              <span className="ml-auto shrink-0 text-xs text-secondary-text">{scene.time ?? '—'}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2 pl-10 text-xs text-secondary-text">
              <span className="shrink-0">
                p. {scene.start.page + 1}
                {scene.lastPage > scene.start.page && `–${scene.lastPage + 1}`}
              </span>
              <span className="truncate">{scene.cast.join(', ') || 'no dialogue'}</span>
            </div>
          </button>
        </li>
      ))}
    </ol>
  );
}
