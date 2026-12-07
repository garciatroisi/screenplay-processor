/** A text layer can exist and still be unreadable (broken font encodings), so both size and words count. */
export function textQuality(text: string, pages: number): { charsPerPage: number; wordlike: number } {
  const tokens = text.split(/\s+/).filter(Boolean);
  const wordlike = tokens.filter(isWordlike).length;
  return { charsPerPage: text.trim().length / Math.max(pages, 1), wordlike: tokens.length ? wordlike / tokens.length : 0 };
}

function isWordlike(token: string): boolean {
  const core = token.replace(/^["'()[\]{}.,!?;:\-–—*“”‘’]+|["'()[\]{}.,!?;:\-–—*“”‘’]+$/g, '');
  if (/^\d+$/.test(core)) return true;
  return /^[\p{L}]+$/u.test(core.replace(/['’-]/g, '')) && /[aeiouyAEIOUY]/.test(core);
}
