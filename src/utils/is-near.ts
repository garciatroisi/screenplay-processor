import { COLUMN_TOLERANCE_PT } from '../model/constants.ts';

export function isNear(value: number, column: number | null): boolean {
  return column !== null && Math.abs(value - column) <= COLUMN_TOLERANCE_PT;
}
