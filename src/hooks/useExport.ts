import { save } from "@tauri-apps/plugin-dialog";
import { useMutation } from "@tanstack/react-query";

import { api } from "../lib/tauri";

export function useExportJson() {
  return useMutation({
    mutationFn: async () => {
      const path = await save({
        defaultPath: "sprint-desk-export.json",
        filters: [{ name: "JSON", extensions: ["json"] }],
      });
      if (!path) return null;
      await api.exportJson(path);
      return path;
    },
  });
}

export function useExportDailyCsv() {
  return useMutation({
    mutationFn: async (date: string) => {
      const path = await save({
        defaultPath: `daily-report-${date}.csv`,
        filters: [{ name: "CSV", extensions: ["csv"] }],
      });
      if (!path) return null;
      await api.exportDailyCsv(date, path);
      return path;
    },
  });
}

export function useExportWeeklyCsv() {
  return useMutation({
    mutationFn: async (weekStart: string) => {
      const path = await save({
        defaultPath: `weekly-report-${weekStart}.csv`,
        filters: [{ name: "CSV", extensions: ["csv"] }],
      });
      if (!path) return null;
      await api.exportWeeklyCsv(weekStart, path);
      return path;
    },
  });
}

export function useBackupDatabase() {
  return useMutation({
    mutationFn: async () => {
      const path = await save({
        defaultPath: `sprint-desk-backup-${Date.now()}.sqlite`,
        filters: [{ name: "SQLite database", extensions: ["sqlite"] }],
      });
      if (!path) return null;
      await api.backupDatabase(path);
      return path;
    },
  });
}
