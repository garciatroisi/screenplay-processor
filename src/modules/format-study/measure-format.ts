import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { parseScreenplay } from '../screenplay-parsing/utils/parse-screenplay.ts';
import type { ScriptRow } from './model/script-row.type.ts';
import { formatSummary } from './utils/format-summary.ts';
import { identityRow, measureScreenplay } from './utils/measure-screenplay.ts';
import { summarize } from './utils/summarize.ts';
import { toCsv } from './utils/to-csv.ts';

const [pdfDir, outDir = 'metrics-ts'] = process.argv.slice(2);
if (!pdfDir) {
  console.error('usage: yarn measure <pdf-dir> [out-dir]');
  process.exit(1);
}

const names = (await readdir(pdfDir)).filter((n) => /\.pdf$/i.test(n)).sort();
const rows: ScriptRow[] = [];
for (const name of names) {
  const file = name.replace(/\.pdf$/i, '');
  const data = new Uint8Array(await readFile(join(pdfDir, name)));
  // One broken file shouldn't end a 300-file run; it gets a row that says why it has no numbers.
  const row = await parseScreenplay(data).then(
    (screenplay) => measureScreenplay(file, screenplay),
    (error: unknown): ScriptRow => ({ ...identityRow(file, 'unknown'), needs_ocr: null, error: String(error) }),
  );
  rows.push(row);
  process.stderr.write('.');
}
process.stderr.write('\n');

await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, 'per_script.csv'), toCsv(rows));
const summary = summarize(rows);
await writeFile(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(formatSummary(summary));
