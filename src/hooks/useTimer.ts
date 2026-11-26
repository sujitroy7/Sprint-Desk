import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/tauri";
import { qk } from "../lib/queryKeys";

export function useActiveTimerQuery() {
  return useQuery({
    queryKey: qk.activeTimer,
    queryFn: () => api.getActiveTimer(),
  });
}

function invalidateAfterTimerChange(
  queryClient: ReturnType<typeof useQueryClient>,
  ticketIds: number[],
) {
  queryClient.invalidateQueries({ queryKey: qk.activeTimer });
  queryClient.invalidateQueries({ queryKey: ["tickets"] });
  for (const id of ticketIds) {
    queryClient.invalidateQueries({ queryKey: qk.ticket(id) });
    queryClient.invalidateQueries({ queryKey: qk.statusHistory(id) });
    queryClient.invalidateQueries({ queryKey: qk.sessions(id) });
    queryClient.invalidateQueries({ queryKey: qk.dayBreakdown(id) });
  }
  queryClient.invalidateQueries({ queryKey: ["dailyReport"] });
  queryClient.invalidateQueries({ queryKey: ["weeklyReport"] });
}

export function useStartTimer() {
  const queryClient = useQueryClient();
  const previousTicketId = queryClient.getQueryData<{ ticket_id: number } | null>(qk.activeTimer)?.ticket_id;

  return useMutation({
    mutationFn: (ticketId: number) => api.startTimer(ticketId),
    onSuccess: (result, ticketId) => {
      const ids = previousTicketId && previousTicketId !== ticketId ? [previousTicketId, ticketId] : [ticketId];
      invalidateAfterTimerChange(queryClient, ids);
      void result;
    },
  });
}

export function usePauseTimer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.pauseTimer(),
    onSuccess: () => {
      const active = queryClient.getQueryData<{ ticket_id: number } | null>(qk.activeTimer);
      invalidateAfterTimerChange(queryClient, active ? [active.ticket_id] : []);
    },
  });
}
