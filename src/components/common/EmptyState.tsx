export function EmptyState({
  message,
  actionLabel,
  onAction,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border py-16 text-center">
      <p className="text-sm text-muted">{message}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="rounded-[var(--radius-control)] bg-primary-soft px-4 py-2 text-sm font-semibold text-primary-ink transition-colors duration-150 hover:brightness-95"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
