import { Pause } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ElapsedTime } from "../common/ElapsedTime";
import { useActiveTimerQuery, usePauseTimer } from "../../hooks/useTimer";

export function TimerBar() {
  const { data: activeTimer } = useActiveTimerQuery();
  const pauseTimer = usePauseTimer();
  const navigate = useNavigate();

  if (!activeTimer) {
    return (
      <div className="flex h-[76px] items-center rounded-[var(--radius-card)] bg-sidebar px-6 text-sm text-muted shadow-[var(--shadow-row)]">
        Nothing running. Press Play on a ticket to start.
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/tickets/${activeTimer.ticket_id}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter") navigate(`/tickets/${activeTimer.ticket_id}`);
      }}
      className="flex h-[76px] cursor-pointer items-center justify-between rounded-[var(--radius-card)] border border-running-border bg-running-bar px-6 shadow-[var(--shadow-row)] transition-colors duration-150"
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-running-accent opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-running-accent" />
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-semibold tracking-[0.04em] text-running-label uppercase">Working now</div>
          <div className="truncate text-[15px] font-semibold text-text">
            {activeTimer.ticket_external_key && (
              <span className="text-muted">{activeTimer.ticket_external_key} · </span>
            )}
            {activeTimer.ticket_title}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-5">
        <ElapsedTime startedAt={activeTimer.entry.started_at} className="text-[34px] font-bold text-running-ink" />
        <button
          type="button"
          aria-label="Pause timer"
          onClick={(e) => {
            e.stopPropagation();
            pauseTimer.mutate();
          }}
          className="flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-running-accent px-4 text-sm font-semibold text-white transition-colors duration-150 hover:brightness-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <Pause size={16} fill="currentColor" />
          Pause
        </button>
      </div>
    </div>
  );
}
