import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { addDaysToDateString, formatDateLong, isToday, todayLocalDateString } from "../../lib/format";

export function DatePicker({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Previous day"
        onClick={() => onChange(addDaysToDateString(date, -1))}
        className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-text hover:border-[#D9D2EE] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <ChevronLeft size={18} />
      </button>

      <div className="relative flex h-11 items-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface px-4 text-sm font-semibold text-text">
        <CalendarDays size={16} className="text-primary-ink" />
        {formatDateLong(date)}
        <input
          type="date"
          aria-label="Pick a date"
          value={date}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      <button
        type="button"
        aria-label="Next day"
        onClick={() => onChange(addDaysToDateString(date, 1))}
        className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] border border-border bg-surface text-text hover:border-[#D9D2EE] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <ChevronRight size={18} />
      </button>

      {!isToday(date) && (
        <button
          type="button"
          onClick={() => onChange(todayLocalDateString())}
          className="flex h-11 items-center rounded-[var(--radius-control)] bg-primary-soft px-4 text-sm font-semibold text-primary-ink hover:brightness-95"
        >
          Today
        </button>
      )}
    </div>
  );
}
