import { formatDateLong, formatDuration } from "../../lib/format";
import type { DayBreakdownRow } from "../../lib/types";

export function DayBreakdownTable({ rows }: { rows: DayBreakdownRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted">No time tracked yet.</p>;
  }

  return (
    <div className="flex flex-col gap-1">
      {[...rows].reverse().map((row) => (
        <div key={row.day} className="flex items-center justify-between rounded-[var(--radius-control)] px-3 py-2 odd:bg-sidebar/60">
          <span className="text-sm text-text">{formatDateLong(row.day)}</span>
          <span className="text-sm font-semibold tabular-nums text-text">{formatDuration(row.total_ms)}</span>
        </div>
      ))}
    </div>
  );
}
