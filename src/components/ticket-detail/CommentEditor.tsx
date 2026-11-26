import { useState } from "react";

export function CommentEditor({
  initialValue = "",
  onSubmit,
  onCancel,
  submitLabel = "Comment",
  isSaving,
  autoFocus,
}: {
  initialValue?: string;
  onSubmit: (body: string) => void;
  onCancel?: () => void;
  submitLabel?: string;
  isSaving?: boolean;
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <textarea
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Add a comment (markdown supported)…"
        rows={3}
        className="w-full resize-none rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[var(--radius-control)] bg-primary-soft px-3 py-1.5 text-[13px] font-semibold text-primary-ink hover:brightness-95"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSaving || !value.trim()}
          className="rounded-[var(--radius-control)] bg-primary px-3 py-1.5 text-[13px] font-semibold text-white hover:brightness-95 disabled:opacity-50"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
