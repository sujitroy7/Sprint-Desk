import { TicketRow } from "./TicketRow";
import { EmptyState } from "../common/EmptyState";
import { statusRank } from "../../lib/statusOrder";
import { useUiState } from "../../context/UiStateContext";
import type { TicketListItem } from "../../lib/types";

export function TicketList({
  tickets,
  todayTotals,
}: {
  tickets: TicketListItem[];
  todayTotals: Record<number, number>;
}) {
  const { openNewTicketModal } = useUiState();

  if (tickets.length === 0) {
    return <EmptyState message="No tickets yet. Create your first one." actionLabel="New ticket" onAction={openNewTicketModal} />;
  }

  const sorted = [...tickets].sort((a, b) => {
    if (a.is_running !== b.is_running) return a.is_running ? -1 : 1;
    const rankDiff = statusRank(a.status) - statusRank(b.status);
    if (rankDiff !== 0) return rankDiff;
    return b.created_at - a.created_at;
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-[44px_1fr_auto_80px_80px] gap-4 px-4 text-[12px] font-semibold tracking-[0.04em] text-muted uppercase">
        <span />
        <span>Ticket</span>
        <span>Status</span>
        <span className="text-right">Today</span>
        <span className="text-right">Total</span>
      </div>
      {sorted.map((ticket) => (
        <TicketRow key={ticket.id} ticket={ticket} todayMs={todayTotals[ticket.id] ?? 0} />
      ))}
    </div>
  );
}
