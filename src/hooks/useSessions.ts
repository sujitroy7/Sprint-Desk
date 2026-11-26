import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/tauri";
import { qk } from "../lib/queryKeys";

export function useSessionsQuery(ticketId: number | undefined, options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: qk.sessions(ticketId ?? -1),
    queryFn: () => api.listSessionsForTicket(ticketId as number),
    enabled: ticketId != null,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export function useDayBreakdownQuery(ticketId: number | undefined, options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: qk.dayBreakdown(ticketId ?? -1),
    queryFn: () => api.getTicketDayBreakdown(ticketId as number),
    enabled: ticketId != null,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

function invalidateAfterSessionChange(queryClient: ReturnType<typeof useQueryClient>, ticketId: number) {
  queryClient.invalidateQueries({ queryKey: qk.sessions(ticketId) });
  queryClient.invalidateQueries({ queryKey: qk.ticket(ticketId) });
  queryClient.invalidateQueries({ queryKey: qk.dayBreakdown(ticketId) });
  queryClient.invalidateQueries({ queryKey: ["tickets"] });
  queryClient.invalidateQueries({ queryKey: ["dailyReport"] });
  queryClient.invalidateQueries({ queryKey: ["weeklyReport"] });
  queryClient.invalidateQueries({ queryKey: qk.activeTimer });
}

export function useCreateManualSession(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ startedAt, endedAt, note }: { startedAt: number; endedAt: number; note?: string | null }) =>
      api.createManualSession(ticketId, startedAt, endedAt, note ?? null),
    onSuccess: () => invalidateAfterSessionChange(queryClient, ticketId),
  });
}

export function useUpdateSession(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      entryId,
      startedAt,
      endedAt,
    }: {
      entryId: number;
      startedAt: number;
      endedAt: number | null;
    }) => api.updateSession(entryId, startedAt, endedAt),
    onSuccess: () => invalidateAfterSessionChange(queryClient, ticketId),
  });
}

export function useDeleteSession(ticketId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entryId: number) => api.deleteSession(entryId),
    onSuccess: () => invalidateAfterSessionChange(queryClient, ticketId),
  });
}
