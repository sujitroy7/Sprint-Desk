import { invoke } from "@tauri-apps/api/core";

import type {
  ActiveTimer,
  Comment,
  DailyReport,
  DayBreakdownRow,
  NewTicketInput,
  StartTimerResult,
  StatusHistoryEntry,
  Ticket,
  TicketDetail,
  TicketListItem,
  TimeEntry,
  UpdateTicketInput,
  WeeklyReport,
} from "./types";

export const api = {
  listTickets: (status: string | undefined, search: string | undefined, includeReleased: boolean) =>
    invoke<TicketListItem[]>("list_tickets", { status, search, includeReleased }),
  getTicket: (ticketId: number) => invoke<TicketDetail>("get_ticket", { ticketId }),
  createTicket: (input: NewTicketInput) => invoke<Ticket>("create_ticket", { input }),
  updateTicket: (ticketId: number, input: UpdateTicketInput) =>
    invoke<Ticket>("update_ticket", { ticketId, input }),
  deleteTicket: (ticketId: number) => invoke<void>("delete_ticket", { ticketId }),
  setTicketStatus: (ticketId: number, newStatus: string) =>
    invoke<Ticket>("set_ticket_status", { ticketId, newStatus }),
  listStatusHistory: (ticketId: number) => invoke<StatusHistoryEntry[]>("list_status_history", { ticketId }),

  getActiveTimer: () => invoke<ActiveTimer | null>("get_active_timer"),
  startTimer: (ticketId: number) => invoke<StartTimerResult>("start_timer", { ticketId }),
  pauseTimer: () => invoke<void>("pause_timer"),

  listComments: (ticketId: number) => invoke<Comment[]>("list_comments", { ticketId }),
  createComment: (ticketId: number, body: string) => invoke<Comment>("create_comment", { ticketId, body }),
  updateComment: (commentId: number, body: string) => invoke<Comment>("update_comment", { commentId, body }),
  deleteComment: (commentId: number) => invoke<void>("delete_comment", { commentId }),

  listSessionsForTicket: (ticketId: number) => invoke<TimeEntry[]>("list_sessions_for_ticket", { ticketId }),
  createManualSession: (ticketId: number, startedAt: number, endedAt: number, note: string | null) =>
    invoke<TimeEntry>("create_manual_session", { ticketId, startedAt, endedAt, note }),
  updateSession: (entryId: number, startedAt: number, endedAt: number | null) =>
    invoke<TimeEntry>("update_session", { entryId, startedAt, endedAt }),
  deleteSession: (entryId: number) => invoke<void>("delete_session", { entryId }),

  getDailyReport: (date: string) => invoke<DailyReport>("get_daily_report", { date }),
  getWeeklyReport: (weekStartDate: string) => invoke<WeeklyReport>("get_weekly_report", { weekStartDate }),
  getTicketDayBreakdown: (ticketId: number) => invoke<DayBreakdownRow[]>("get_ticket_day_breakdown", { ticketId }),

  exportJson: (targetPath: string) => invoke<void>("export_json", { targetPath }),
  exportDailyCsv: (date: string, targetPath: string) => invoke<void>("export_daily_csv", { date, targetPath }),
  exportWeeklyCsv: (weekStartDate: string, targetPath: string) =>
    invoke<void>("export_weekly_csv", { weekStartDate, targetPath }),
  backupDatabase: (targetPath: string) => invoke<void>("backup_database", { targetPath }),
};
