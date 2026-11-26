export interface TicketFilter {
  status?: string;
  search?: string;
  includeReleased: boolean;
}

export const qk = {
  tickets: (filter: TicketFilter) => ["tickets", filter] as const,
  ticket: (id: number) => ["ticket", id] as const,
  statusHistory: (id: number) => ["statusHistory", id] as const,
  comments: (id: number) => ["comments", id] as const,
  sessions: (id: number) => ["sessions", id] as const,
  dayBreakdown: (id: number) => ["dayBreakdown", id] as const,
  activeTimer: ["activeTimer"] as const,
  dailyReport: (date: string) => ["dailyReport", date] as const,
  weeklyReport: (weekStart: string) => ["weeklyReport", weekStart] as const,
};
