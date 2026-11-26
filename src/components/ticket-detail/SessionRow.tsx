import { Pencil, Square, Trash2 } from "lucide-react";

import { useNow } from "../../context/useNow";
import { formatClockTime, formatDuration } from "../../lib/format";
import type { TimeEntry } from "../../lib/types";

export function SessionRow({
  entry,
  onEdit,
  onDelete,
  onQuickStop,
}: {
  entry: TimeEntry;
  onEdit: () => void;
  onDelete: () => void;
  onQuickStop: () => void;
}) {
  const now = useNow();
  const isRunning = entry.ended_at == null;
  const duration = (isRunning ? now : entry.ended_at!) - entry.started_at;

  return (
    <div className="group flex items-center justify-between rounded-[var(--radius-control)] px-3 py-2 hover:bg-sidebar/60">
      <div className="text-sm text-text tabular-nums">
        {formatClockTime(entry.started_at)} – {isRunning ? <span className="font-semibold text-running-label">running</span> : formatClockTime(entry.ended_at!)}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold tabular-nums text-text">{formatDuration(duration)}</span>
        <div className="flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          {isRunning ? (
            <button
              type="button"
              aria-label="Stop now"
              onClick={onQuickStop}
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-running-accent hover:bg-running-bar"
            >
              <Square size={15} />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Edit session"
              onClick={onEdit}
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-primary-soft hover:text-primary-ink"
            >
              <Pencil size={15} />
            </button>
          )}
          <button
            type="button"
            aria-label="Delete session"
            onClick={onDelete}
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-[var(--chip-testing-bg)] hover:text-[var(--chip-testing-text)]"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
