import { useQuery } from "@tanstack/react-query";

import { api } from "../lib/tauri";
import { qk } from "../lib/queryKeys";

export function useDailyReportQuery(date: string, options?: { refetchInterval?: number | false }) {
  return useQuery({
    queryKey: qk.dailyReport(date),
    queryFn: () => api.getDailyReport(date),
    refetchInterval: options?.refetchInterval ?? false,
  });
}

export function useWeeklyReportQuery(weekStart: string) {
  return useQuery({
    queryKey: qk.weeklyReport(weekStart),
    queryFn: () => api.getWeeklyReport(weekStart),
  });
}
