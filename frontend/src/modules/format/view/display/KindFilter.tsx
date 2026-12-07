import type { LineKind } from '@backend/modules/screenplay-parsing/model/line-kind.type.ts';
import type { ParsedScript } from '@backend/modules/screenplay-api/model/parsed-script.type.ts';

import { cn } from '../../../../utils/cn.ts';
import { Tooltip } from '../../../../view/display/Tooltip.tsx';
import { KIND_STYLES } from '../../model/constants.ts';
import { KindHelp } from './KindHelp.tsx';

type Props = {
  script: ParsedScript;
  hiddenKinds: Set<LineKind>;
  onToggle: (kind: LineKind) => void;
};

/** One chip per line type, with how many lines of that type the whole script has. Clicking hides or shows them. */
export function KindFilter({ script, hiddenKinds, onToggle }: Props) {
  const counts = new Map<LineKind, number>();
  for (const page of script.pages) {
    for (const line of page.lines) if (line.kind) counts.set(line.kind, (counts.get(line.kind) ?? 0) + 1);
  }

  return (
    <div className="flex flex-wrap gap-1.5 border-b border-secondary-border p-3">
      {(Object.keys(KIND_STYLES) as LineKind[])
        .filter((kind) => counts.has(kind))
        .map((kind) => (
          <Tooltip key={kind} content={<KindHelp kind={kind} />} side="bottom">
          <button
            type="button"
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs',
              hiddenKinds.has(kind) && 'opacity-40',
            )}
            style={{ borderColor: KIND_STYLES[kind].color }}
            onClick={() => onToggle(kind)}
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: KIND_STYLES[kind].color }} />
            {KIND_STYLES[kind].label}
            <span className="text-secondary-text">{counts.get(kind)}</span>
          </button>
          </Tooltip>
        ))}
    </div>
  );
}
