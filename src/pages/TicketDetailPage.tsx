import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { CommentList } from "../components/ticket-detail/CommentList";
import { DayBreakdownTable } from "../components/ticket-detail/DayBreakdownTable";
import { SessionList } from "../components/ticket-detail/SessionList";
import { StatusTimeline } from "../components/ticket-detail/StatusTimeline";
import { TicketFieldsForm } from "../components/ticket-detail/TicketFieldsForm";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ElapsedTime } from "../components/common/ElapsedTime";
import { PlayButton } from "../components/common/PlayButton";
import { useToast } from "../components/common/Toast";
import { StatusDropdown } from "../components/tickets/StatusDropdown";
import { useActiveTimerQuery, usePauseTimer, useStartTimer } from "../hooks/useTimer";
import { useDeleteTicket, useStatusHistoryQuery, useTicketDetailQuery } from "../hooks/useTickets";
import { useDayBreakdownQuery, useSessionsQuery } from "../hooks/useSessions";
import { formatDuration, todayLocalDateString } from "../lib/format";
import { errorMessage } from "../lib/types";

export function TicketDetailPage() {
  const params = useParams();
  const ticketId = Number(params.ticketId);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: activeTimer } = useActiveTimerQuery();
  const isTimerRunningForThisTicket = activeTimer?.ticket_id === ticketId;
  const refetchInterval = isTimerRunningForThisTicket ? 30_000 : false;

  const { data: detail, isLoading } = useTicketDetailQuery(ticketId, { refetchInterval });
  const { data: history = [] } = useStatusHistoryQuery(ticketId);
  const { data: dayBreakdown = [] } = useDayBreakdownQuery(ticketId, { refetchInterval });
  const { data: sessions = [] } = useSessionsQuery(ticketId, { refetchInterval });
  const startTimer = useStartTimer();
  const pauseTimer = usePauseTimer();
  const deleteTicket = useDeleteTicket();

  if (isLoading || !detail) {
    return <div className="py-16 text-center text-sm text-muted">Loading…</div>;
  }

  const { ticket, lifetime_total_ms, is_running } = detail;
  const todayMs = dayBreakdown.find((r) => r.day === todayLocalDateString())?.total_ms ?? 0;
  const isTimerRunningHere = is_running && activeTimer?.ticket_id === ticket.id;

  const handlePlayPause = () => {
    if (isTimerRunningHere) {
      pauseTimer.mutate();
    } else {
      startTimer.mutate(ticket.id, { onError: (err) => showToast(errorMessage(err), { tone: "error" }) });
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="flex items-start justify-between gap-4 rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
        <div className="flex items-start gap-4">
          <PlayButton isRunning={isTimerRunningHere} onClick={handlePlayPause} label={isTimerRunningHere ? "Pause timer" : "Start timer"} />
          <div>
            <StatusDropdown ticketId={ticket.id} status={ticket.status} />
            {isTimerRunningHere && (
              <div className="mt-2 text-[13px] font-semibold text-running-label">
                Running for <ElapsedTime startedAt={activeTimer!.entry.started_at} />
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-label="Delete ticket"
          onClick={() => setConfirmDelete(true)}
          className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] border border-border text-muted hover:border-[var(--chip-testing-text)] hover:text-[var(--chip-testing-text)]"
        >
          <Trash2 size={15} />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatBox label="Lifetime total" value={formatDuration(lifetime_total_ms)} />
        <StatBox label="Today" value={formatDuration(todayMs)} />
        <StatBox label="Sessions" value={String(sessions.length)} />
      </div>

      <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
        <TicketFieldsForm ticket={ticket} />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="flex flex-col gap-6">
          <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
            <CommentList ticketId={ticket.id} />
          </div>
          <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
            <SessionList ticketId={ticket.id} />
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
            <h3 className="mb-3 text-sm font-semibold text-text">Per-day breakdown</h3>
            <DayBreakdownTable rows={dayBreakdown} />
          </div>
          <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
            <h3 className="mb-3 text-sm font-semibold text-text">Status timeline</h3>
            <StatusTimeline history={history} />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this ticket?"
        description="This permanently removes the ticket along with its comments, status history and time entries."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          deleteTicket.mutate(ticket.id, {
            onSuccess: () => navigate("/tickets"),
            onError: (err) => showToast(errorMessage(err), { tone: "error" }),
          });
          setConfirmDelete(false);
        }}
      />
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] bg-surface p-5 text-center shadow-[var(--shadow-row)]">
      <div className="text-[12.5px] font-semibold text-muted">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums text-text">{value}</div>
    </div>
  );
}
