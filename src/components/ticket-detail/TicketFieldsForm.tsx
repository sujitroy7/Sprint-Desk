import { useState } from "react";
import { Pencil } from "lucide-react";

import { Markdown } from "../common/Markdown";
import { useUpdateTicket } from "../../hooks/useTickets";
import { useToast } from "../common/Toast";
import { errorMessage } from "../../lib/types";
import type { Ticket } from "../../lib/types";

export function TicketFieldsForm({ ticket }: { ticket: Ticket }) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(ticket.title);
  const [externalKey, setExternalKey] = useState(ticket.external_key ?? "");
  const [url, setUrl] = useState(ticket.url ?? "");
  const [description, setDescription] = useState(ticket.description ?? "");
  const updateTicket = useUpdateTicket();
  const { showToast } = useToast();

  const startEditing = () => {
    setTitle(ticket.title);
    setExternalKey(ticket.external_key ?? "");
    setUrl(ticket.url ?? "");
    setDescription(ticket.description ?? "");
    setIsEditing(true);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    updateTicket.mutate(
      {
        ticketId: ticket.id,
        input: {
          title,
          external_key: externalKey.trim() || null,
          url: url.trim() || null,
          description: description.trim() || null,
        },
      },
      {
        onSuccess: () => setIsEditing(false),
        onError: (err) => showToast(errorMessage(err), { tone: "error" }),
      },
    );
  };

  if (!isEditing) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[28px] font-bold tracking-[-0.02em] text-text">{ticket.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted">
              {ticket.external_key && <span>{ticket.external_key}</span>}
              {ticket.url && (
                <a href={ticket.url} target="_blank" rel="noreferrer" className="text-primary-ink underline">
                  Open in tracker
                </a>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={startEditing}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-surface px-3 text-[13px] font-semibold text-text hover:border-[#D9D2EE]"
          >
            <Pencil size={14} />
            Edit
          </button>
        </div>
        {ticket.description ? (
          <Markdown text={ticket.description} />
        ) : (
          <p className="text-sm text-muted">No description.</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="block text-sm font-medium text-text">
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium text-text">
          External key
          <input
            value={externalKey}
            onChange={(e) => setExternalKey(e.target.value)}
            className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
          />
        </label>
        <label className="block text-sm font-medium text-text">
          URL
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="mt-1 h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
          />
        </label>
      </div>
      <label className="block text-sm font-medium text-text">
        Description (markdown)
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={6}
          className="mt-1 w-full resize-none rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none"
        />
      </label>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          className="rounded-[var(--radius-control)] bg-primary-soft px-4 py-2 text-sm font-semibold text-primary-ink hover:brightness-95"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={updateTicket.isPending || !title.trim()}
          onClick={handleSave}
          className="rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-50"
        >
          Save
        </button>
      </div>
    </div>
  );
}
