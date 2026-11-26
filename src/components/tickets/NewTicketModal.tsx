import { useState } from "react";

import { useCreateTicket } from "../../hooks/useTickets";
import { useToast } from "../common/Toast";
import { errorMessage } from "../../lib/types";

export function NewTicketModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [externalKey, setExternalKey] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const createTicket = useCreateTicket();
  const { showToast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    createTicket.mutate(
      {
        title,
        external_key: externalKey.trim() || null,
        url: url.trim() || null,
        description: description.trim() || null,
      },
      {
        onSuccess: () => {
          showToast("Ticket created");
          onClose();
        },
        onError: (err) => showToast(errorMessage(err), { tone: "error" }),
      },
    );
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
        className="w-full max-w-lg rounded-[20px] bg-surface p-6 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-lg font-semibold text-text">New ticket</h2>

        <label className="mt-4 block text-sm font-medium text-text">
          Title
          <input
            autoFocus
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
          />
        </label>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-text">
            External key
            <input
              value={externalKey}
              onChange={(e) => setExternalKey(e.target.value)}
              placeholder="PROJ-123"
              className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
            />
          </label>
          <label className="block text-sm font-medium text-text">
            URL
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://"
              className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
            />
          </label>
        </div>

        <label className="mt-3 block text-sm font-medium text-text">
          Description (markdown)
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            className="mt-1 w-full resize-none rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
          />
        </label>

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
            disabled={createTicket.isPending || !title.trim()}
            className="rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:brightness-95 disabled:opacity-50"
          >
            Create ticket
          </button>
        </div>
      </form>
    </div>
  );
}
