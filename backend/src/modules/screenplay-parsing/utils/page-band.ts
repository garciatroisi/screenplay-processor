import { PAGE_NUMBER_BAND } from '../model/constants.ts';

export function pageBand(top: number, pageHeight: number): 'top' | 'bottom' | null {
  if (top <= PAGE_NUMBER_BAND * pageHeight) return 'top';
  if (top >= (1 - PAGE_NUMBER_BAND) * pageHeight) return 'bottom';
  return null;
}
