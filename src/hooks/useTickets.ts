import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "../lib/tauri";
import { qk, type TicketFilter } from "../lib/queryKeys";
import type { NewTicketInput, UpdateTicketInput } from "../lib/types";

export function useTicketsQuery(filter: TicketFilter, options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: qk.tickets(filter),
    queryFn: () => api.listTickets(filter.status, filter.search, filter.includeReleased),
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export function useTicketDetailQuery(ticketId: number | undefined, options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: qk.ticket(ticketId ?? -1),
    queryFn: () => api.getTicket(ticketId as number),
    enabled: ticketId != null,
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export function useStatusHistoryQuery(ticketId: number | undefined) {
  return useQuery({
    queryKey: qk.statusHistory(ticketId ?? -1),
    queryFn: () => api.listStatusHistory(ticketId as number),
    enabled: ticketId != null,
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewTicketInput) => api.createTicket(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });
}

export function useUpdateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, input }: { ticketId: number; input: UpdateTicketInput }) =>
      api.updateTicket(ticketId, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: qk.ticket(variables.ticketId) });
    },
  });
}

export function useDeleteTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ticketId: number) => api.deleteTicket(ticketId),
    onSuccess: (_data, ticketId) => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.removeQueries({ queryKey: qk.ticket(ticketId) });
      queryClient.invalidateQueries({ queryKey: qk.activeTimer });
    },
  });
}

export function useSetTicketStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ticketId, newStatus }: { ticketId: number; newStatus: string }) =>
      api.setTicketStatus(ticketId, newStatus),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
      queryClient.invalidateQueries({ queryKey: qk.ticket(variables.ticketId) });
      queryClient.invalidateQueries({ queryKey: qk.statusHistory(variables.ticketId) });
    },
  });
}
