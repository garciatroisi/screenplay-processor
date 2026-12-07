/**
 * The nine cut points that split `values` into ten groups, computed like Python's
 * `statistics.quantiles(values, n=10)`, the method behind the deciles in the Notion report.
 */
export function deciles(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const m = sorted.length + 1;
  return Array.from({ length: 9 }, (_, k) => {
    const i = k + 1;
    const j = Math.min(Math.max(Math.floor((i * m) / 10), 1), sorted.length - 1);
    const delta = i * m - j * 10;
    return (sorted[j - 1] * (10 - delta) + sorted[j] * delta) / 10;
  });
}
