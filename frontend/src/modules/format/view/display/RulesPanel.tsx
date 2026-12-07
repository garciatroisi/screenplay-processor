import { Check, X } from 'lucide-react';

import { IDENTITY_FIELDS, RATIO_FIELDS, RULE_HOLDS_RATIO } from '@backend/modules/format-study/model/constants.ts';
import type { Cell } from '@backend/modules/format-study/model/script-row.type.ts';
import type { ParsedScript } from '@backend/modules/screenplay-api/model/parsed-script.type.ts';

import { Tooltip } from '../../../../view/display/Tooltip.tsx';
import { COLUMNS, KIND_STYLES, RULE_GROUPS } from '../../model/constants.ts';
import { KindHelp } from './KindHelp.tsx';

/** The script's own measurements: where its columns are, and which format rules it follows. */
export function RulesPanel({ script }: { script: ParsedScript }) {
  const { row } = script;
  const grouped = new Set(RULE_GROUPS.flatMap(([, keys]) => keys));
  const ungrouped = Object.keys(row).filter((key) => !IDENTITY_FIELDS.has(key) && !key.endsWith('_in') && !grouped.has(key));
  const groups = [...RULE_GROUPS, ['Other', ungrouped] as [string, string[]]]
    .map(([label, keys]) => [label, keys.filter((key) => key in row)] as const)
    .filter(([, keys]) => keys.length);

  return (
    <aside className="min-h-0 overflow-auto border-r border-stone-300 bg-white p-4 text-sm">
      <h2 className="mb-2 font-semibold">Columns</h2>
      {script.layout ? (
        <dl className="mb-5 grid grid-cols-[1fr_auto] gap-y-1">
          {COLUMNS.map(([column, kind]) => (
            <div key={column} className="contents">
              <dt>
                <Tooltip content={<KindHelp kind={kind} />} side="right">
                  <span style={{ color: KIND_STYLES[kind].color }}>{KIND_STYLES[kind].label}</span>
                </Tooltip>
              </dt>
              <dd className="font-mono">{formatInches(row[`${column}_in`])}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mb-5 text-stone-500">Not measured: the script needs OCR.</p>
      )}

      <h2 className="mb-2 font-semibold">Rules</h2>
      {groups.map(([label, keys]) => (
        <section key={label} className="mb-4">
          <h3 className="mb-1 text-xs font-semibold tracking-wide text-stone-500 uppercase">{label}</h3>
          <dl className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-1">
            {keys.map((key) => (
              <div key={key} className="contents">
                <dt className="truncate text-stone-700" title={key}>
                  {key}
                </dt>
                <dd className="text-right font-mono">{formatValue(key, row[key])}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </aside>
  );
}

function formatInches(value: Cell | undefined) {
  return typeof value === 'number' ? `${value.toFixed(2)}"` : '—';
}

function formatValue(key: string, value: Cell) {
  if (value === null) return <span className="text-stone-400">—</span>;
  if (typeof value === 'boolean') {
    return value ? <Check className="ml-auto text-green-700" size={16} /> : <X className="ml-auto text-red-700" size={16} />;
  }
  if (typeof value === 'number' && RATIO_FIELDS.has(key)) {
    return <span className={value >= RULE_HOLDS_RATIO ? 'text-green-700' : 'text-amber-700'}>{Math.round(value * 100)}%</span>;
  }
  return String(value);
}
