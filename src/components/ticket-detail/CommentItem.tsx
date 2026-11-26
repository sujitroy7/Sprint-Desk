import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";

import { CommentEditor } from "./CommentEditor";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { Markdown } from "../common/Markdown";
import { formatClockTime, formatDateLong, toLocalDateString } from "../../lib/format";
import type { Comment } from "../../lib/types";

export function CommentItem({
  comment,
  onUpdate,
  onDelete,
  isSaving,
}: {
  comment: Comment;
  onUpdate: (body: string) => void;
  onDelete: () => void;
  isSaving?: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const date = new Date(comment.created_at);

  if (isEditing) {
    return (
      <CommentEditor
        initialValue={comment.body}
        submitLabel="Save"
        isSaving={isSaving}
        onCancel={() => setIsEditing(false)}
        onSubmit={(body) => {
          onUpdate(body);
          setIsEditing(false);
        }}
      />
    );
  }

  return (
    <div className="group rounded-[var(--radius-control)] bg-sidebar/60 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[12.5px] text-muted">
          {formatDateLong(toLocalDateString(date))} · {formatClockTime(comment.created_at)}
          {comment.updated_at !== comment.created_at && " (edited)"}
        </span>
        <div className="flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
          <button
            type="button"
            aria-label="Edit comment"
            onClick={() => setIsEditing(true)}
            className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-primary-soft hover:text-primary-ink"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            aria-label="Delete comment"
            onClick={() => setConfirmDelete(true)}
            className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-[var(--chip-testing-bg)] hover:text-[var(--chip-testing-text)]"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <div className="mt-1.5">
        <Markdown text={comment.body} />
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete comment?"
        description="This cannot be undone."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          onDelete();
          setConfirmDelete(false);
        }}
      />
    </div>
  );
}
