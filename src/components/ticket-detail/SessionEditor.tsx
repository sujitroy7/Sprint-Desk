import { useState } from "react";

import { datetimeLocalToMs, msToDatetimeLocal } from "../../lib/format";
import type { TimeEntry } from "../../lib/types";

export function SessionEditor({
  entry,
  onSave,
  onClose,
  isSaving,
  errorMessage,
}: {
  entry: TimeEntry | null; // null = creating a new manual session
  onSave: (startedAt: number, endedAt: number | null) => void;
  onClose: () => void;
  isSaving: boolean;
  errorMessage?: string;
}) {
  const wasOpen = entry != null && entry.ended_at == null;
  const [startedAt, setStartedAt] = useState(() => msToDatetimeLocal(entry?.started_at ?? Date.now() - 30 * 60_000));
  const [endedAt, setEndedAt] = useState(() => msToDatetimeLocal(entry?.ended_at ?? Date.now()));
  const [stillRunning, setStillRunning] = useState(wasOpen);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const start = datetimeLocalToMs(startedAt);
    const end = stillRunning ? null : datetimeLocalToMs(endedAt);
    onSave(start, end);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "var(--backdrop)" }}
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-lg font-semibold text-text">{entry ? "Edit session" : "Add manual session"}</h2>

        <label className="mt-4 block text-sm font-medium text-text">
          Start
          <input
            type="datetime-local"
            required
            value={startedAt}
            onChange={(e) => setStartedAt(e.target.value)}
            className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
          />
        </label>

        {wasOpen && (
          <label className="mt-3 flex items-center gap-2 text-sm text-text">
            <input
              type="checkbox"
              checked={stillRunning}
              onChange={(e) => setStillRunning(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-[var(--color-primary)]"
            />
            Still running
          </label>
        )}

        {!stillRunning && (
          <label className="mt-3 block text-sm font-medium text-text">
            End
            <input
              type="datetime-local"
              required
              value={endedAt}
              onChange={(e) => setEndedAt(e.target.value)}
              className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
            />
          </label>
        )}

        {errorMessage && (
          <p className="mt-3 rounded-[var(--radius-control)] bg-[var(--chip-testing-bg)] px-3 py-2 text-sm text-[var(--chip-testing-text)]">
            {errorMessage}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[var(--radius-control)] bg-primary-soft px-4 py-2 text-sm font-semibold text-primary-ink transition-colors duration-150 hover:brightness-95"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:brightness-95 disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
