import { FileUp } from 'lucide-react';

export function DropTarget() {
  return (
    <div className="m-10 flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-main-border text-secondary-text">
      <FileUp size={36} />
      <p className="text-lg">Drop a screenplay PDF anywhere</p>
      <p className="text-sm">It is parsed on this machine; nothing leaves it.</p>
    </div>
  );
}
