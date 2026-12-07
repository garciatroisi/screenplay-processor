export type Cell = string | number | boolean | null;

/** One script's measurements, one key per CSV column. */
export type ScriptRow = Record<string, Cell>;
