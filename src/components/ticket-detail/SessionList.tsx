import { Plus } from "lucide-react";
import { useState } from "react";

import { SessionEditor } from "./SessionEditor";
import { SessionRow } from "./SessionRow";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { useToast } from "../common/Toast";
import { useCreateManualSession, useDeleteSession, useSessionsQuery, useUpdateSession } from "../../hooks/useSessions";
import { errorMessage } from "../../lib/types";
import type { TimeEntry } from "../../lib/types";

export function SessionList({ ticketId }: { ticketId: number }) {
  const { data: sessions = [] } = useSessionsQuery(ticketId);
  const createSession = useCreateManualSession(ticketId);
  const updateSession = useUpdateSession(ticketId);
  const deleteSession = useDeleteSession(ticketId);
  const { showToast } = useToast();

  const [editorEntry, setEditorEntry] = useState<TimeEntry | null | "new">(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | undefined>();

  const closeEditor = () => {
    setEditorEntry(null);
    setFormError(undefined);
  };

  const handleSave = (startedAt: number, endedAt: number | null) => {
    if (editorEntry === "new") {
      if (endedAt == null) return;
      createSession.mutate(
        { startedAt, endedAt },
        {
          onSuccess: closeEditor,
          onError: (err) => setFormError(errorMessage(err)),
        },
      );
    } else if (editorEntry) {
      updateSession.mutate(
        { entryId: editorEntry.id, startedAt, endedAt },
        {
          onSuccess: closeEditor,
          onError: (err) => setFormError(errorMessage(err)),
        },
      );
    }
  };

  const sorted = [...sessions].sort((a, b) => b.started_at - a.started_at);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text">Sessions</h3>
        <button
          type="button"
          onClick={() => setEditorEntry("new")}
          className="flex h-8 items-center gap-1 rounded-[var(--radius-control)] bg-primary-soft px-3 text-[13px] font-semibold text-primary-ink hover:brightness-95"
        >
          <Plus size={14} />
          Add session
        </button>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-muted">No sessions yet.</p>
      ) : (
        sorted.map((entry) => (
          <SessionRow
            key={entry.id}
            entry={entry}
            onEdit={() => setEditorEntry(entry)}
            onDelete={() => setPendingDeleteId(entry.id)}
            onQuickStop={() =>
              updateSession.mutate(
                { entryId: entry.id, startedAt: entry.started_at, endedAt: Date.now() },
                { onError: (err) => showToast(errorMessage(err), { tone: "error" }) },
              )
            }
          />
        ))
      )}

      {editorEntry !== null && (
        <SessionEditor
          entry={editorEntry === "new" ? null : editorEntry}
          onSave={handleSave}
          onClose={closeEditor}
          isSaving={createSession.isPending || updateSession.isPending}
          errorMessage={formError}
        />
      )}

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="Delete session?"
        description="This removes the time entry permanently. This cannot be undone."
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId != null) {
            deleteSession.mutate(pendingDeleteId, {
              onError: (err) => showToast(errorMessage(err), { tone: "error" }),
            });
          }
          setPendingDeleteId(null);
        }}
      />
    </div>
  );
}
