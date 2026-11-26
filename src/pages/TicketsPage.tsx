import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { TicketFilters, type StatusFilterMode } from "../components/tickets/TicketFilters";
import { TicketList } from "../components/tickets/TicketList";
import { useTicketsQuery } from "../hooks/useTickets";
import { useDailyReportQuery } from "../hooks/useReports";
import { useActiveTimerQuery } from "../hooks/useTimer";
import { useUiState } from "../context/UiStateContext";
import { todayLocalDateString } from "../lib/format";

// While a timer is running, the Today/Total snapshots would otherwise sit frozen
// until the next mutation (pause, switch, edit) invalidates them - poll gently so
// a long session doesn't look stuck at its starting value.
const LIVE_REFETCH_INTERVAL_MS = 30_000;

export function TicketsPage() {
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<StatusFilterMode>("active");
  const { openNewTicketModal } = useUiState();

  const { data: activeTimer } = useActiveTimerQuery();
  const refetchInterval = activeTimer ? LIVE_REFETCH_INTERVAL_MS : false;

  const { data: tickets = [], isLoading } = useTicketsQuery({ includeReleased: true }, { refetchInterval });
  const { data: dailyReport } = useDailyReportQuery(todayLocalDateString(), { refetchInterval });

  const todayTotals = useMemo(() => {
    const map: Record<number, number> = {};
    for (const row of dailyReport?.rows ?? []) map[row.ticket_id] = row.day_total_ms;
    return map;
  }, [dailyReport]);

  const activeCount = useMemo(() => tickets.filter((t) => t.status !== "Released").length, [tickets]);

  const filtered = useMemo(() => {
    let list = tickets;
    if (mode === "active") list = list.filter((t) => t.status !== "Released");
    else if (mode === "released") list = list.filter((t) => t.status === "Released");

    const needle = search.trim().toLowerCase();
    if (needle) {
      list = list.filter(
        (t) => t.title.toLowerCase().includes(needle) || (t.external_key ?? "").toLowerCase().includes(needle),
      );
    }
    return list;
  }, [tickets, mode, search]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-text">Tickets</h1>
        <button
          type="button"
          onClick={openNewTicketModal}
          className="flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:brightness-95"
        >
          <Plus size={16} />
          New ticket
        </button>
      </div>

      <TicketFilters search={search} onSearchChange={setSearch} mode={mode} onModeChange={setMode} activeCount={activeCount} />

      {isLoading ? (
        <div className="py-16 text-center text-sm text-muted">Loading…</div>
      ) : (
        <TicketList tickets={filtered} todayTotals={todayTotals} />
      )}
    </div>
  );
}
