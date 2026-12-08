/** Same as liquid-os `getTrailingText`: the end of a text, at least `minChars` long, not starting mid-word. */
export function getTrailingText(text: string, minChars: number): string {
  if (text.length <= minChars) return text;
  const cut = text.length - minChars;
  return text.slice(text.lastIndexOf(' ', cut - 1) + 1);
}
