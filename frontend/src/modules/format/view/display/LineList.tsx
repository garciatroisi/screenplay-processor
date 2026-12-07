import { useEffect, useRef } from 'react';

import type { LineKind } from '@backend/modules/screenplay-parsing/model/line-kind.type.ts';
import type { ParsedLine } from '@backend/modules/screenplay-api/model/parsed-script.type.ts';

import { Tooltip } from '../../../../view/display/Tooltip.tsx';
import { KIND_STYLES } from '../../model/constants.ts';
import { KindHelp } from './KindHelp.tsx';
import { LineRow } from './LineRow.tsx';

type Props = {
  lines: ParsedLine[];
  hiddenKinds: Set<LineKind>;
  selected: number | null;
  onSelect: (index: number) => void;
};

/** The current page's lines in reading order, each with the type the parser gave it. */
export function LineList({ lines, hiddenKinds, selected, onSelect }: Props) {
  const selectedRow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    selectedRow.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  return (
    <ol className="min-h-0 flex-1 overflow-auto py-1 text-sm">
      {lines.map((line, i) =>
        line.kind !== null && hiddenKinds.has(line.kind) ? null : (
          <li key={i}>
            <LineRow
              text={line.text}
              selected={selected === i}
              rowRef={selected === i ? selectedRow : undefined}
              onOpen={() => onSelect(i)}
              leading={
                <Tooltip content={line.kind && <KindHelp kind={line.kind} />} disabled={!line.kind} side="left" className="w-24 shrink-0">
                  <span className="text-xs font-medium" style={{ color: line.kind ? KIND_STYLES[line.kind].color : undefined }}>
                    {line.kind ? KIND_STYLES[line.kind].label : '—'}
                  </span>
                </Tooltip>
              }
            />
          </li>
        ),
      )}
    </ol>
  );
}
