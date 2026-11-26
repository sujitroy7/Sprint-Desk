import { statusMeta } from "../../lib/statusOrder";
import { formatClockTime, formatDateLong, toLocalDateString } from "../../lib/format";
import type { StatusHistoryEntry } from "../../lib/types";

export function StatusTimeline({ history }: { history: StatusHistoryEntry[] }) {
  if (history.length === 0) {
    return <p className="text-sm text-muted">No status changes yet.</p>;
  }

  return (
    <div className="flex flex-col">
      {history.map((entry, i) => {
        const meta = statusMeta(entry.to_status);
        const date = new Date(entry.changed_at);
        return (
          <div key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i !== history.length - 1 && (
              <span className="absolute top-3 left-[5px] h-full w-px bg-border" aria-hidden />
            )}
            <span
              className="relative mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: `var(${meta.textVar})` }}
              aria-hidden
            />
            <div className="min-w-0">
              <div className="text-sm text-text">
                {entry.from_status ? (
                  <>
                    <span className="text-muted">{entry.from_status}</span> → <span className="font-semibold">{entry.to_status}</span>
                  </>
                ) : (
                  <span className="font-semibold">{entry.to_status}</span>
                )}
              </div>
              <div className="text-[12.5px] text-muted">
                {formatDateLong(toLocalDateString(date))} · {formatClockTime(entry.changed_at)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
