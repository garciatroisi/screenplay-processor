import { roundTo } from '../../screenplay-parsing/utils/round-to.ts';
import { IDENTITY_FIELDS, MIN_GROUP_SIZE, RATIO_FIELDS, RULE_HOLDS_RATIO } from '../model/constants.ts';
import type { Cell, ScriptRow } from '../model/script-row.type.ts';
import type { GroupSummary, MetricSummary, Summary } from '../model/summary.type.ts';
import { deciles } from './deciles.ts';
import { median } from './median.ts';

export function summarize(rows: ScriptRow[]): Summary {
  const groups: Record<string, ScriptRow[]> = { all: rows };
  for (const field of ['kind', 'tool']) {
    for (const value of [...new Set(rows.map((r) => String(r[field])))].sort()) {
      groups[`${field}:${value}`] = rows.filter((r) => String(r[field]) === value);
    }
  }
  return Object.fromEntries(
    Object.entries(groups)
      .filter(([, group]) => group.length >= MIN_GROUP_SIZE)
      .map(([name, group]) => [name, summarizeGroup(group)]),
  );
}

function summarizeGroup(rows: ScriptRow[]): GroupSummary {
  const measured = rows.filter((r) => r.needs_ocr === false);
  const keys = [...new Set(measured.flatMap((r) => Object.keys(r)))].filter((k) => !IDENTITY_FIELDS.has(k));
  const metrics: Record<string, MetricSummary> = {};

  for (const key of keys) {
    const values = measured.map((r) => r[key]).filter((v): v is Exclude<Cell, null> => v !== null && v !== undefined);
    if (!values.length) continue;
    if (values.every((v) => typeof v === 'boolean')) {
      metrics[key] = { n: values.length, pct_true: roundTo((100 * values.filter(Boolean).length) / values.length, 1) };
      continue;
    }
    const numbers = values as number[];
    const cuts = numbers.length >= 2 ? deciles(numbers) : Array(9).fill(numbers[0]);
    const stats: MetricSummary = { n: numbers.length, median: median(numbers), p10: cuts[0], p90: cuts[8] };
    if (RATIO_FIELDS.has(key)) {
      stats.pct_holds = roundTo((100 * numbers.filter((v) => v >= RULE_HOLDS_RATIO).length) / numbers.length, 1);
    } else {
      stats.top = topValues(numbers);
    }
    metrics[key] = stats;
  }

  return {
    scripts: rows.length,
    needs_ocr: rows.filter((r) => r.needs_ocr === true).length,
    errors: rows.filter((r) => r.error !== undefined).length,
    measured: measured.length,
    metrics,
  };
}

function topValues(values: number[]): [Cell, number][] {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3);
}
