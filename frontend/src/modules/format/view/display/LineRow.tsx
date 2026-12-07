import type { ReactNode, Ref } from 'react';

import { cn } from '../../../../utils/cn.ts';
import { CopyButton } from '../../../../view/display/CopyButton.tsx';

type Props = {
  text: string;
  leading: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
  rowRef?: Ref<HTMLDivElement>;
  onOpen: () => void;
};

/**
 * One line of the script in a list. A row rather than a button, so its text can be selected and
 * copied; clicking still opens the line, unless the click ended a text selection.
 */
export function LineRow({ text, leading, trailing, selected, rowRef, onOpen }: Props) {
  const open = () => {
    if (window.getSelection()?.toString()) return;
    onOpen();
  };

  return (
    <div
      ref={rowRef}
      role="button"
      tabIndex={0}
      className={cn('group flex w-full cursor-pointer items-baseline gap-2 px-3 py-1 hover:bg-surface-2', selected && 'bg-surface-3')}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen();
      }}
    >
      {leading}
      <span className="min-w-0 flex-1 truncate font-mono text-xs select-text" title={text}>
        {text}
      </span>
      {trailing}
      <span className="self-center opacity-0 group-hover:opacity-100 focus-within:opacity-100" onClick={(event) => event.stopPropagation()}>
        <CopyButton value={text} />
      </span>
    </div>
  );
}
