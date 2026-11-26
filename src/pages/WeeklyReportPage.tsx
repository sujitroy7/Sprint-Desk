import { useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";

import { WeeklyTable } from "../components/reports/WeeklyTable";
import { useToast } from "../components/common/Toast";
import { useWeeklyReportQuery } from "../hooks/useReports";
import { useExportWeeklyCsv } from "../hooks/useExport";
import { addDaysToDateString, formatDateLong, mondayOfWeekContaining, todayLocalDateString } from "../lib/format";
import { errorMessage } from "../lib/types";

export function WeeklyReportPage() {
  const [weekStart, setWeekStart] = useState(mondayOfWeekContaining(todayLocalDateString()));
  const { data: report, isLoading } = useWeeklyReportQuery(weekStart);
  const exportCsv = useExportWeeklyCsv();
  const { showToast } = useToast();

  const weekEnd = addDaysToDateString(weekStart, 6);

  const handleExport = () => {
    exportCsv.mutate(weekStart, {
      onSuccess: (path) => path && showToast(`Exported to ${path}`),
      onError: (err) => showToast(errorMessage(err), { tone: "error" }),
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-[-0.02em] text-text">Weekly Summary</h1>
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => setWeekStart(addDaysToDateString(weekStart, -7))}
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-text hover:border-[#D9D2EE]"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="flex h-11 items-center rounded-[var(--radius-control)] border border-border bg-surface px-4 text-sm font-semibold text-text">
            {formatDateLong(weekStart)} – {formatDateLong(weekEnd)}
          </div>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => setWeekStart(addDaysToDateString(weekStart, 7))}
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-text hover:border-[#D9D2EE]"
          >
            <ChevronRight size={18} />
          </button>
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
      ) : (
        <WeeklyTable report={report} />
      )}
    </div>
  );
}
