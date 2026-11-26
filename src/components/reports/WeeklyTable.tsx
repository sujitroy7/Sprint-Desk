import { useNavigate } from "react-router-dom";

import { formatDuration } from "../../lib/format";
import type { WeeklyReport } from "../../lib/types";

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function WeeklyTable({ report }: { report: WeeklyReport }) {
  const navigate = useNavigate();
  const weekTotal = report.days.reduce((sum, d) => sum + d.total_ms, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
        <h3 className="mb-4 text-sm font-semibold text-text">Per-day totals</h3>
        <div className="grid grid-cols-7 gap-3">
          {report.days.map((d, i) => (
            <div key={d.date} className="rounded-[var(--radius-control)] bg-sidebar/60 px-3 py-4 text-center">
              <div className="text-[12px] font-semibold tracking-[0.04em] text-muted uppercase">{DAY_LABELS[i]}</div>
              <div className="mt-1 text-sm font-bold tabular-nums text-text">{formatDuration(d.total_ms)}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex justify-end text-sm font-semibold text-text">
          Week total: <span className="ml-2 tabular-nums">{formatDuration(weekTotal)}</span>
        </div>
      </div>

      <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
        <h3 className="mb-3 text-sm font-semibold text-text">Per-ticket totals</h3>
        {report.tickets.length === 0 ? (
          <p className="text-sm text-muted">No time tracked this week.</p>
        ) : (
          <div className="flex flex-col">
            {report.tickets.map((t) => (
              <button
                key={t.ticket_id}
                type="button"
                onClick={() => navigate(`/tickets/${t.ticket_id}`)}
                className="flex items-center justify-between rounded-[var(--radius-control)] px-3 py-2.5 text-left hover:bg-sidebar/40"
              >
                <span className="text-sm text-text">
                  {t.external_key && <span className="text-muted">{t.external_key} · </span>}
                  {t.title}
                </span>
                <span className="text-sm font-semibold tabular-nums text-text">{formatDuration(t.total_ms)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
