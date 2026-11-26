import { useNavigate } from "react-router-dom";

import { PlayButton } from "../common/PlayButton";
import { StatusDropdown } from "./StatusDropdown";
import { useToast } from "../common/Toast";
import { usePauseTimer, useStartTimer } from "../../hooks/useTimer";
import { useSetTicketStatus } from "../../hooks/useTickets";
import { formatDuration } from "../../lib/format";
import { errorMessage } from "../../lib/types";
import type { TicketListItem } from "../../lib/types";

export function TicketRow({ ticket, todayMs }: { ticket: TicketListItem; todayMs: number }) {
  const navigate = useNavigate();
  const startTimer = useStartTimer();
  const pauseTimer = usePauseTimer();
  const setStatus = useSetTicketStatus();
  const { showToast } = useToast();

  const handlePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (ticket.is_running) {
      pauseTimer.mutate();
      return;
    }
    const wasCreated = ticket.status === "Created";
    startTimer.mutate(ticket.id, {
      onSuccess: (result) => {
        if (wasCreated && result.previous_status) {
          showToast(`"${ticket.title}" moved to Working`, {
            action: {
              label: "Undo",
              onClick: () => {
                setStatus.mutate(
                  { ticketId: ticket.id, newStatus: result.previous_status as string },
                  { onError: (err) => showToast(errorMessage(err), { tone: "error" }) },
                );
              },
            },
          });
        }
      },
      onError: (err) => showToast(errorMessage(err), { tone: "error" }),
    });
  };

  const meta = [
    ticket.external_key,
    ticket.comment_count === 0 ? "no comments yet" : `${ticket.comment_count} comment${ticket.comment_count === 1 ? "" : "s"}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/tickets/${ticket.id}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter") navigate(`/tickets/${ticket.id}`);
      }}
      className={`grid cursor-pointer grid-cols-[44px_1fr_auto_80px_80px] items-center gap-4 rounded-[var(--radius-card)] border px-4 py-2.5 shadow-[var(--shadow-row)] transition-colors duration-150 ${
        ticket.is_running
          ? "border-running-border bg-running-row"
          : "border-transparent bg-surface hover:border-[#D9D2EE]"
      }`}
    >
      <PlayButton isRunning={ticket.is_running} onClick={handlePlayPause} label={ticket.is_running ? "Pause timer" : "Start timer"} />

      <div className="min-w-0">
        <div className="truncate text-[15px] font-semibold text-text">{ticket.title}</div>
        <div className="truncate text-[12.5px] text-muted">{meta}</div>
      </div>

      <StatusDropdown ticketId={ticket.id} status={ticket.status} />

      <div
        className={`text-right text-sm tabular-nums ${
          ticket.is_running ? "font-bold text-running-ink" : "text-text"
        }`}
      >
        {todayMs > 0 ? formatDuration(todayMs) : "–"}
      </div>

      <div className="text-right text-sm tabular-nums text-text">{formatDuration(ticket.lifetime_total_ms)}</div>
    </div>
  );
}
