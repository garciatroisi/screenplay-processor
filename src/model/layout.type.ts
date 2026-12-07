/** Where a script puts each element, learned from the script itself. Columns are left edges in PDF points. */
export type Layout = {
  action: number;
  character: number | null;
  dialogue: number | null;
  parenthetical: number | null;
  /** The most common distance between two lines, in points. */
  lineHeight: number;
};
