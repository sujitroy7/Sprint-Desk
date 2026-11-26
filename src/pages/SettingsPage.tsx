import { DatabaseBackup, FileJson } from "lucide-react";

import { useToast } from "../components/common/Toast";
import { useBackupDatabase, useExportJson } from "../hooks/useExport";
import { errorMessage } from "../lib/types";

export function SettingsPage() {
  const exportJson = useExportJson();
  const backupDb = useBackupDatabase();
  const { showToast } = useToast();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[28px] font-bold tracking-[-0.02em] text-text">Settings</h1>

      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
        <h2 className="text-sm font-semibold text-text">Data</h2>
        <p className="text-sm text-muted">
          Sprint Desk stores everything locally on this computer. Export a full copy of your data, or back up the
          database file directly.
        </p>

        <div className="mt-2 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={exportJson.isPending}
            onClick={() =>
              exportJson.mutate(undefined, {
                onSuccess: (path) => path && showToast(`Exported to ${path}`),
                onError: (err) => showToast(errorMessage(err), { tone: "error" }),
              })
            }
            className="flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-primary-soft px-4 text-sm font-semibold text-primary-ink hover:brightness-95 disabled:opacity-50"
          >
            <FileJson size={16} />
            Export all data (JSON)
          </button>

          <button
            type="button"
            disabled={backupDb.isPending}
            onClick={() =>
              backupDb.mutate(undefined, {
                onSuccess: (path) => path && showToast(`Backed up to ${path}`),
                onError: (err) => showToast(errorMessage(err), { tone: "error" }),
              })
            }
            className="flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-primary-soft px-4 text-sm font-semibold text-primary-ink hover:brightness-95 disabled:opacity-50"
          >
            <DatabaseBackup size={16} />
            Backup database
          </button>
        </div>
      </div>

      <div className="rounded-[var(--radius-card)] bg-surface p-6 shadow-[var(--shadow-row)]">
        <h2 className="text-sm font-semibold text-text">Keyboard shortcuts</h2>
        <dl className="mt-3 flex flex-col gap-2 text-sm">
          <ShortcutRow keys="N" description="New ticket" />
          <ShortcutRow keys="Space" description="Pause, or resume the last active ticket" />
          <ShortcutRow keys="/" description="Focus the ticket search box" />
        </dl>
      </div>
    </div>
  );
}

function ShortcutRow({ keys, description }: { keys: string; description: string }) {
  return (
    <div className="flex items-center gap-3">
      <kbd className="rounded-[var(--radius-control)] border border-border bg-sidebar px-2 py-1 text-[12.5px] font-semibold text-text">
        {keys}
      </kbd>
      <span className="text-muted">{description}</span>
    </div>
  );
}
