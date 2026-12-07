import { Check, Copy } from 'lucide-react';
import React, { useState } from 'react';

import { cn } from '../../utils/cn.ts';
import { copyToClipboard } from '../../utils/copy-to-clipboard.ts';

type CopyButtonProps = {
  /** Text written to the clipboard on click. */
  value: string;
  /** Shown next to the icon; without it the button is icon-only. */
  label?: string;
  className?: string;
};

/**
 * A small icon button that copies `value` to the clipboard and briefly flips to
 * a check. Copied from liquid-studio (view/display/CopyButton.tsx), without i18n and with an optional label.
 */
export const CopyButton: React.FC<CopyButtonProps> = ({ value, label, className }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void copyToClipboard(value).then((ok) => {
      if (!ok) return;
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Copied' : 'Copy'}
      title={copied ? 'Copied' : 'Copy'}
      className={cn(
        'flex shrink-0 items-center gap-1 rounded-full p-0.5 text-muted-text transition-colors hover:text-main-text',
        className,
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {label && <span className="text-xs">{copied ? 'Copied' : label}</span>}
    </button>
  );
};
