import type { MetricSummary, Summary } from '../model/summary.type.ts';

const WIDTH = 18;

export function formatSummary(summary: Summary): string {
  const groups = Object.keys(summary);
  const row = (label: string, cells: string[]) => label.padEnd(28) + cells.map((c) => c.padEnd(WIDTH)).join('');
  const lines = [row('group', groups)];
  for (const label of ['scripts', 'needs_ocr', 'errors', 'measured'] as const) {
    lines.push(row(label, groups.map((g) => String(summary[g][label]))));
  }
  for (const key of Object.keys(summary.all.metrics)) {
    lines.push(row(key, groups.map((g) => formatCell(summary[g].metrics[key]))));
  }
  return lines.join('\n');
}

function formatCell(stats: MetricSummary | undefined): string {
  if (!stats) return '-';
  if (stats.pct_true !== undefined) return `${stats.pct_true}% n=${stats.n}`;
  if (stats.pct_holds !== undefined) return `${stats.pct_holds}%≥.95 m=${round(stats.median)}`;
  return `med=${round(stats.median)}`;
}

function round(value: number | undefined): string {
  return value === undefined ? '-' : String(Math.round(value * 100) / 100);
}
