import type { ScriptRow } from '../model/script-row.type.ts';

/** Columns are the union of every row's keys, so rows that skipped the format metrics leave theirs empty. */
export function toCsv(rows: ScriptRow[]): string {
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const lines = rows.map((row) => columns.map((c) => cell(row[c])).join(','));
  return [columns.join(','), ...lines].join('\n') + '\n';
}

function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
