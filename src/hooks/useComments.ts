import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/tauri";
import { qk } from "../lib/queryKeys";

export function useCommentsQuery(ticketId: number | undefined) {
  return useQuery({
    queryKey: qk.comments(ticketId ?? -1),
    queryFn: () => api.listComments(ticketId as number),
    enabled: ticketId != null,
  });
}

export function useCreateComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.createComment(ticketId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.comments(ticketId) }),
  });
}

export function useUpdateComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, body }: { commentId: number; body: string }) => api.updateComment(commentId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.comments(ticketId) }),
  });
}

export function useDeleteComment(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: number) => api.deleteComment(commentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.comments(ticketId) }),
  });
}
