import { useMemo, useState } from 'react';

import type { LineKind } from '@backend/modules/screenplay-parsing/model/line-kind.type.ts';
import type { ParsedScript } from '@backend/modules/screenplay-api/model/parsed-script.type.ts';

import { cn } from '../../../../utils/cn.ts';
import { CopyButton } from '../../../../view/display/CopyButton.tsx';
import { Tooltip } from '../../../../view/display/Tooltip.tsx';
import { KIND_STYLES } from '../../model/constants.ts';
import { KindHelp } from './KindHelp.tsx';
import { LineRow } from './LineRow.tsx';

type Props = {
  script: ParsedScript;
  onOpen: (page: number, line: number) => void;
};

type Entry = { text: string; page: number; line: number; count: number; pages: number[] };

/**
 * Every line of one type across the whole script, to read them side by side. Starts on "Other":
 * the lines the parser couldn't place. Grouping folds repeats, so 300 `GITTES` lines read as one name.
 */
export function KindBrowser({ script, onOpen }: Props) {
  const [kind, setKind] = useState<LineKind>('other');
  const [grouped, setGrouped] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<LineKind, number>();
    for (const page of script.pages) for (const line of page.lines) if (line.kind) map.set(line.kind, (map.get(line.kind) ?? 0) + 1);
    return map;
  }, [script]);

  const entries = useMemo(() => collect(script, kind, grouped), [script, kind, grouped]);
  const total = counts.get(kind) ?? 0;
  const pageCount = new Set(entries.flatMap((e) => e.pages)).size;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap gap-1.5 border-b border-secondary-border p-3">
        {(Object.keys(KIND_STYLES) as LineKind[])
          .filter((k) => counts.has(k))
          .map((k) => (
            <Tooltip key={k} content={<KindHelp kind={k} />} side="bottom">
              <button
                type="button"
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs',
                  k === kind ? 'text-surface-0' : 'bg-surface-1',
                )}
                style={{ borderColor: KIND_STYLES[k].color, backgroundColor: k === kind ? KIND_STYLES[k].color : undefined }}
                onClick={() => setKind(k)}
              >
                {KIND_STYLES[k].label}
                <span className={k === kind ? 'text-surface-0/80' : 'text-secondary-text'}>{counts.get(k)}</span>
              </button>
            </Tooltip>
          ))}
      </div>

      <div className="flex items-center justify-between border-b border-secondary-border px-3 py-2 text-xs text-secondary-text">
        <span>
          {grouped ? `${entries.length} distinct of ${total} lines` : `${total} lines`} on {pageCount}{' '}
          {pageCount === 1 ? 'page' : 'pages'}
        </span>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={grouped} onChange={(event) => setGrouped(event.target.checked)} />
            Group identical lines
          </label>
          <CopyButton value={toClipboardText(entries, grouped)} label="Copy all" />
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="p-4 text-sm text-secondary-text">No lines of this type.</p>
      ) : (
        <ol className="min-h-0 flex-1 overflow-auto py-1 text-sm">
          {entries.map((entry) => (
            <li key={`${entry.page}-${entry.line}`}>
              <LineRow
                text={entry.text}
                onOpen={() => onOpen(entry.page, entry.line)}
                leading={<span className="w-12 shrink-0 text-xs text-secondary-text">p. {entry.page + 1}</span>}
                trailing={
                  grouped && (
                    <span className="shrink-0 text-xs text-secondary-text" title={`Pages ${formatPages(entry.pages)}`}>
                      ×{entry.count}
                    </span>
                  )
                }
              />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Lines of one type in reading order; grouped, one entry per distinct text at its first appearance, most frequent first. */
function collect(script: ParsedScript, kind: LineKind, grouped: boolean): Entry[] {
  const entries: Entry[] = [];
  const byText = new Map<string, Entry>();
  script.pages.forEach((page, pageIndex) =>
    page.lines.forEach((line, lineIndex) => {
      if (line.kind !== kind) return;
      const existing = grouped ? byText.get(line.text) : undefined;
      if (existing) {
        existing.count++;
        if (existing.pages.at(-1) !== pageIndex) existing.pages.push(pageIndex);
        return;
      }
      const entry = { text: line.text, page: pageIndex, line: lineIndex, count: 1, pages: [pageIndex] };
      entries.push(entry);
      if (grouped) byText.set(line.text, entry);
    }),
  );
  return grouped ? entries.sort((a, b) => b.count - a.count) : entries;
}

/** One line per entry, tab-separated so it pastes into a spreadsheet as columns: page, text, and the count when grouped. */
function toClipboardText(entries: Entry[], grouped: boolean): string {
  return entries.map((e) => [`p. ${e.page + 1}`, e.text, ...(grouped ? [`×${e.count}`] : [])].join('\t')).join('\n');
}

function formatPages(pages: number[]): string {
  const shown = pages.slice(0, 20).map((p) => p + 1).join(', ');
  return pages.length > 20 ? `${shown}… (${pages.length})` : shown;
}
