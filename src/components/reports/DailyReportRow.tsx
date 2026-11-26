import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { ShareBar } from "../common/ShareBar";
import { StatusChip } from "../common/StatusChip";
import { useNow } from "../../context/useNow";
import { formatClockTime, formatDuration } from "../../lib/format";
import type { DailyReportRow as DailyReportRowType } from "../../lib/types";

function SessionDuration({ startedAt, endedAt, snapshotMs }: { startedAt: number; endedAt: number | null; snapshotMs: number }) {
  const now = useNow();
  const ms = endedAt == null ? now - startedAt : snapshotMs;
  return <span className="tabular-nums">{formatDuration(ms)}</span>;
}

export function DailyReportRow({ row, dayTotalMs }: { row: DailyReportRowType; dayTotalMs: number }) {
  const [expanded, setExpanded] = useState(false);
  const navigate = useNavigate();
  const percent = dayTotalMs > 0 ? (row.day_total_ms / dayTotalMs) * 100 : 0;

  return (
    <div className="border-b border-divider last:border-b-0">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="grid w-full grid-cols-[18px_2fr_1fr_1fr_90px_90px_70px] items-center gap-4 px-4 py-3 text-left hover:bg-sidebar/40"
      >
        {expanded ? <ChevronDown size={14} className="text-muted" /> : <ChevronRight size={14} className="text-muted" />}
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold text-text">{row.title}</div>
          {row.external_key && <div className="truncate text-[12.5px] text-muted">{row.external_key}</div>}
        </div>
        <div>
          <StatusChip status={row.status} />
        </div>
        <ShareBar percent={percent} />
        <div className="text-right text-sm font-bold tabular-nums text-text">{formatDuration(row.day_total_ms)}</div>
        <div className="text-right text-sm tabular-nums text-text">{formatDuration(row.lifetime_total_ms)}</div>
        <div className="text-right text-sm tabular-nums text-muted">{row.session_count}</div>
      </button>

      {expanded && (
        <div className="mx-4 mb-3 rounded-[var(--radius-control)] bg-primary-soft/40 px-4 py-3">
          <div className="mb-1.5 text-[11px] font-semibold tracking-[0.04em] text-muted uppercase">Sessions</div>
          <div className="flex flex-col gap-1">
            {row.sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between text-sm tabular-nums text-text">
                <span>
                  {formatClockTime(s.started_at)} – {s.ended_at != null ? formatClockTime(s.ended_at) : "now"}
                </span>
                <SessionDuration startedAt={s.started_at} endedAt={s.ended_at} snapshotMs={s.duration_ms} />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/tickets/${row.ticket_id}`);
            }}
            className="mt-2 text-[13px] font-semibold text-primary-ink hover:underline"
          >
            Open ticket →
          </button>
        </div>
      )}
    </div>
  );
}
