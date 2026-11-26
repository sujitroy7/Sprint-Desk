import { Search } from "lucide-react";
import { useEffect, useRef } from "react";

import { useUiState } from "../../context/UiStateContext";

export type StatusFilterMode = "active" | "all" | "released";

export function TicketFilters({
  search,
  onSearchChange,
  mode,
  onModeChange,
  activeCount,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  mode: StatusFilterMode;
  onModeChange: (mode: StatusFilterMode) => void;
  activeCount: number;
}) {
  const { focusSearchSignal } = useUiState();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearchSignal > 0) inputRef.current?.focus();
  }, [focusSearchSignal]);

  const pillClass = (selected: boolean) =>
    `flex h-11 items-center rounded-[var(--radius-pill)] px-4 text-sm font-semibold transition-colors duration-150 ${
      selected ? "bg-primary text-white" : "border border-border bg-surface text-text hover:border-[#D9D2EE]"
    }`;

  return (
    <div className="flex items-center gap-3">
      <div className="relative flex-1 max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          id="ticket-search-input"
          ref={inputRef}
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search title or key"
          className="h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface pl-10 pr-3 text-sm text-text placeholder:text-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
        />
      </div>

      <button type="button" className={pillClass(mode === "active")} onClick={() => onModeChange("active")}>
        Active · {activeCount}
      </button>
      <button type="button" className={pillClass(mode === "all")} onClick={() => onModeChange("all")}>
        All
      </button>
      <button type="button" className={pillClass(mode === "released")} onClick={() => onModeChange("released")}>
        Released
      </button>
    </div>
  );
}
