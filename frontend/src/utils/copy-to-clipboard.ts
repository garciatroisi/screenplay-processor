/**
 * Copy `text` to the clipboard. Prefers the async Clipboard API (only available
 * in secure contexts) and falls back to a hidden-textarea + execCommand for
 * non-secure contexts / older browsers.
 *
 * Never throws — `navigator.clipboard` is `undefined` over plain HTTP, so
 * calling `.writeText` directly would throw synchronously. Resolves to whether
 * the copy succeeded so callers can gate their "copied" feedback on it.
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission/secure-context failure — fall through to the legacy path.
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};
