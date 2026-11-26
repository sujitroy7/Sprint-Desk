import { CommentEditor } from "./CommentEditor";
import { CommentItem } from "./CommentItem";
import { useToast } from "../common/Toast";
import { useCommentsQuery, useCreateComment, useDeleteComment, useUpdateComment } from "../../hooks/useComments";
import { errorMessage } from "../../lib/types";

export function CommentList({ ticketId }: { ticketId: number }) {
  const { data: comments = [] } = useCommentsQuery(ticketId);
  const createComment = useCreateComment(ticketId);
  const updateComment = useUpdateComment(ticketId);
  const deleteComment = useDeleteComment(ticketId);
  const { showToast } = useToast();

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-text">Comments</h3>

      {comments.length === 0 && <p className="text-sm text-muted">No comments yet.</p>}

      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          isSaving={updateComment.isPending}
          onUpdate={(body) =>
            updateComment.mutate(
              { commentId: comment.id, body },
              { onError: (err) => showToast(errorMessage(err), { tone: "error" }) },
            )
          }
          onDelete={() =>
            deleteComment.mutate(comment.id, { onError: (err) => showToast(errorMessage(err), { tone: "error" }) })
          }
        />
      ))}

      <CommentEditor
        isSaving={createComment.isPending}
        onSubmit={(body) =>
          createComment.mutate(body, {
            onError: (err) => showToast(errorMessage(err), { tone: "error" }),
          })
        }
      />
    </div>
  );
}
