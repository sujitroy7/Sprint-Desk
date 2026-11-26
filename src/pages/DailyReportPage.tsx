import { useState } from "react";
import { Download } from "lucide-react";

import { DailyReportRow } from "../components/reports/DailyReportRow";
import { DatePicker } from "../components/reports/DatePicker";
import { SummaryCard } from "../components/common/SummaryCard";
import { EmptyState } from "../components/common/EmptyState";
import { useToast } from "../components/common/Toast";
import { useDailyReportQuery } from "../hooks/useReports";
import { useActiveTimerQuery } from "../hooks/useTimer";
import { useExportDailyCsv } from "../hooks/useExport";
import { formatDateLong, formatDuration, isToday, todayLocalDateString } from "../lib/format";
import { errorMessage } from "../lib/types";

export function DailyReportPage() {
  const [date, setDate] = useState(todayLocalDateString());
  const { data: activeTimer } = useActiveTimerQuery();
  const refetchInterval = activeTimer && isToday(date) ? 30_000 : false;
  const { data: report, isLoading } = useDailyReportQuery(date, { refetchInterval });
  const exportCsv = useExportDailyCsv();
  const { showToast } = useToast();

  const handleExport = () => {
    exportCsv.mutate(date, {
      onSuccess: (path) => path && showToast(`Exported to ${path}`),
      onError: (err) => showToast(errorMessage(err), { tone: "error" }),
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-text">Daily Report</h1>
        <div className="flex items-center gap-3">
          <DatePicker date={date} onChange={setDate} />
          <button
            type="button"
            onClick={handleExport}
            aria-label="Export CSV"
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-text hover:border-[#D9D2EE]"
          >
            <Download size={16} />
          </button>
        </div>
      </div>

      {isLoading || !report ? (
        <div className="py-16 text-center text-sm text-muted">Loading…</div>
      ) : report.rows.length === 0 ? (
        <EmptyState message={`Nothing tracked on ${formatDateLong(date)}.`} />
      ) : (
        <>
          <div className="flex gap-4">
            <SummaryCard label="Total tracked" value={formatDuration(report.day_total_ms)} tint="violet" />
            <SummaryCard label="Tickets worked on" value={String(report.rows.length)} tint="mint" />
            <SummaryCard
              label="Sessions"
              value={String(report.rows.reduce((sum, r) => sum + r.session_count, 0))}
              tint="peach"
            />
          </div>

          <div className="rounded-[var(--radius-card)] bg-surface shadow-[var(--shadow-row)]">
            <div className="grid grid-cols-[18px_2fr_1fr_1fr_90px_90px_70px] gap-4 border-b border-divider px-4 py-3 text-[12px] font-semibold tracking-[0.04em] text-muted uppercase">
              <span />
              <span>Ticket</span>
              <span>Status</span>
              <span>Share of day</span>
              <span className="text-right">Today</span>
              <span className="text-right">Lifetime</span>
              <span className="text-right">Sessions</span>
            </div>
            {report.rows.map((row) => (
              <DailyReportRow key={row.ticket_id} row={row} dayTotalMs={report.day_total_ms} />
            ))}
            <div className="flex items-center justify-between px-4 py-3 text-sm font-semibold text-text">
              <span>Total for {formatDateLong(date)}</span>
              <span className="tabular-nums text-primary-ink">{formatDuration(report.day_total_ms)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
