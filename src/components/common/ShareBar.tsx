export function ShareBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-28 overflow-hidden rounded-[var(--radius-pill)] bg-primary-soft">
        <div
          className="h-full rounded-[var(--radius-pill)] bg-bar-fill transition-[width] duration-150"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="w-9 shrink-0 text-right text-[13px] tabular-nums text-muted">{Math.round(clamped)}%</span>
    </div>
  );
}
