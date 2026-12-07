import type { LineKind } from '@backend/modules/screenplay-parsing/model/line-kind.type.ts';

import { KIND_STYLES } from '../../model/constants.ts';

/** What a line type means in a screenplay, with an example: the body of a tooltip. */
export function KindHelp({ kind }: { kind: LineKind }) {
  const { label, color, description, example } = KIND_STYLES[kind];
  return (
    <div className="space-y-1.5">
      <p className="font-semibold" style={{ color }}>
        {label}
      </p>
      <p>{description}</p>
      <p className="font-mono text-xs text-secondary-text">{example}</p>
    </div>
  );
}
