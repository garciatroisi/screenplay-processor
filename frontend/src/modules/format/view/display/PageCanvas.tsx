import { useEffect, useRef, useState } from 'react';
import type { getDocumentProxy } from 'unpdf';

import type { Layout } from '@backend/modules/screenplay-parsing/model/layout.type.ts';
import type { LineKind } from '@backend/modules/screenplay-parsing/model/line-kind.type.ts';
import type { ParsedPage } from '@backend/modules/screenplay-api/model/parsed-script.type.ts';

import { cn } from '../../../../utils/cn.ts';
import { BOX_ASCENT, BOX_DESCENT, COLUMNS, KIND_STYLES, PAGE_SCALE } from '../../model/constants.ts';

type PdfDocument = Awaited<ReturnType<typeof getDocumentProxy>>;

/** 12pt single spacing, for a script the parser never laid out (it needs OCR). */
const DEFAULT_LINE_HEIGHT = 12;

type Props = {
  pdf: PdfDocument;
  pageIndex: number;
  page: ParsedPage;
  layout: Layout | null;
  hiddenKinds: Set<LineKind>;
  selected: number | null;
  onSelect: (index: number) => void;
};

/** The printed page with a box over every line and a guide down every learned column. Positions are PDF points. */
export function PageCanvas({ pdf, pageIndex, page, layout, hiddenKinds, selected, onSelect }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const lineHeight = layout?.lineHeight ?? DEFAULT_LINE_HEIGHT;

  useEffect(() => {
    let cancelled = false;
    let cancel = () => {};
    setRenderError(null);

    void (async () => {
      const pdfPage = await pdf.getPage(pageIndex + 1);
      const target = canvas.current;
      if (cancelled || !target) return;
      // Drawn at device resolution and shown at PAGE_SCALE, so text stays sharp on high-density screens.
      const viewport = pdfPage.getViewport({ scale: PAGE_SCALE * window.devicePixelRatio });
      target.width = viewport.width;
      target.height = viewport.height;
      const task = pdfPage.render({ canvas: target, viewport });
      cancel = () => task.cancel();
      await task.promise;
    })().catch((error: unknown) => {
      if (!cancelled) setRenderError(String(error));
    });

    return () => {
      cancelled = true;
      cancel();
    };
  }, [pdf, pageIndex]);

  return (
    <div
      data-theme="light"
      className="relative mx-auto bg-white shadow-md"
      style={{ width: page.width * PAGE_SCALE, height: page.height * PAGE_SCALE }}
    >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      {renderError && <p className="absolute inset-x-0 top-4 text-center text-sm text-error">{renderError}</p>}

      {layout &&
        COLUMNS.map(([column, kind]) => {
          const x = layout[column];
          return x === null ? null : (
            <div
              key={column}
              className="pointer-events-none absolute inset-y-0 border-l border-dashed opacity-60"
              style={{ left: x * PAGE_SCALE, borderColor: KIND_STYLES[kind].color }}
            />
          );
        })}

      {page.lines.map((line, i) => {
        if (line.kind === null || hiddenKinds.has(line.kind)) return null;
        const { color } = KIND_STYLES[line.kind];
        return (
          <button
            key={i}
            type="button"
            title={`${KIND_STYLES[line.kind].label}: ${line.text}`}
            className={cn('absolute rounded-sm border', selected === i && 'ring-2 ring-offset-1')}
            style={{
              left: line.x * PAGE_SCALE,
              top: (line.top - BOX_ASCENT * lineHeight) * PAGE_SCALE,
              width: (line.right - line.x) * PAGE_SCALE,
              height: (BOX_ASCENT + BOX_DESCENT) * lineHeight * PAGE_SCALE,
              borderColor: color,
              backgroundColor: `color-mix(in oklab, ${color} 13%, transparent)`,
              ['--tw-ring-color' as string]: color,
            }}
            onClick={() => onSelect(i)}
          />
        );
      })}
    </div>
  );
}
