export type TicketStatus =
  | "Created"
  | "Working"
  | "Development Done"
  | "PR Raised"
  | "Merged"
  | "Testing"
  | "Prod PR Raised"
  | "Released";

export interface Ticket {
  id: number;
  external_key: string | null;
  url: string | null;
  title: string;
  description: string | null;
  status: string;
  created_at: number;
  updated_at: number;
}

export interface TicketListItem extends Ticket {
  lifetime_total_ms: number;
  is_running: boolean;
  session_count: number;
  comment_count: number;
}

export interface TicketDetail {
  ticket: Ticket;
  lifetime_total_ms: number;
  is_running: boolean;
}

export interface StatusHistoryEntry {
  id: number;
  ticket_id: number;
  from_status: string | null;
  to_status: string;
  changed_at: number;
}

export interface Comment {
  id: number;
  ticket_id: number;
  body: string;
  created_at: number;
  updated_at: number;
}

export interface TimeEntry {
  id: number;
  ticket_id: number;
  started_at: number;
  ended_at: number | null;
  note: string | null;
}

export interface ActiveTimer {
  entry: TimeEntry;
  ticket_id: number;
  ticket_title: string;
  ticket_external_key: string | null;
}

export interface StartTimerResult {
  timer: ActiveTimer;
  previous_status: string | null;
}

export interface NewTicketInput {
  external_key: string | null;
  url: string | null;
  title: string;
  description: string | null;
}

export type UpdateTicketInput = NewTicketInput;

export interface DayBreakdownRow {
  day: string;
  total_ms: number;
}

export interface SessionView {
  id: number;
  started_at: number;
  ended_at: number | null;
  duration_ms: number;
}

export interface DailyReportRow {
  ticket_id: number;
  external_key: string | null;
  title: string;
  status: string;
  day_total_ms: number;
  lifetime_total_ms: number;
  session_count: number;
  sessions: SessionView[];
}

export interface DailyReport {
  date: string;
  day_total_ms: number;
  rows: DailyReportRow[];
}

export interface DayTotal {
  date: string;
  total_ms: number;
}

export interface WeeklyTicketTotal {
  ticket_id: number;
  external_key: string | null;
  title: string;
  total_ms: number;
}

export interface WeeklyReport {
  week_start: string;
  days: DayTotal[];
  tickets: WeeklyTicketTotal[];
}

export interface AppError {
  kind:
    | "overlapping_session"
    | "another_session_running"
    | "not_found"
    | "invalid_input"
    | "db_error";
  message: string;
}

export function isAppError(e: unknown): e is AppError {
  return typeof e === "object" && e !== null && "kind" in e && "message" in e;
}

export function errorMessage(e: unknown): string {
  if (isAppError(e)) return e.message;
  if (e instanceof Error) return e.message;
  return String(e);
}
