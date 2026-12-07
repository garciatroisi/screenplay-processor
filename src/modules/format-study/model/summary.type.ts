import type { Cell } from './script-row.type.ts';

export type MetricSummary = {
  n: number;
  pct_true?: number;
  median?: number;
  p10?: number;
  p90?: number;
  pct_holds?: number;
  top?: [Cell, number][];
};

export type GroupSummary = {
  scripts: number;
  needs_ocr: number;
  errors: number;
  measured: number;
  metrics: Record<string, MetricSummary>;
};

export type Summary = Record<string, GroupSummary>;
