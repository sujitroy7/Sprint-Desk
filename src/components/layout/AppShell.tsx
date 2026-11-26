import { Outlet } from "react-router-dom";

import { Sidebar } from "./Sidebar";
import { TimerBar } from "./TimerBar";
import { NewTicketModal } from "../tickets/NewTicketModal";
import { useUiState, useSyncLastActiveTicketId } from "../../context/UiStateContext";
import { useActiveTimerQuery } from "../../hooks/useTimer";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";

export function AppShell() {
  const { isNewTicketModalOpen, closeNewTicketModal } = useUiState();
  const { data: activeTimer } = useActiveTimerQuery();
  useSyncLastActiveTicketId(activeTimer?.ticket_id ?? null);
  useKeyboardShortcuts();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg text-text">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-5 overflow-y-auto px-9 py-8">
        <TimerBar />
        <Outlet />
      </main>
      {isNewTicketModalOpen && <NewTicketModal onClose={closeNewTicketModal} />}
    </div>
  );
}
