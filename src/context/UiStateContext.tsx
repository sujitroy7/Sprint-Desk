import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

const LAST_ACTIVE_TICKET_KEY = "sprint-desk:last-active-ticket-id";

interface UiStateValue {
  isNewTicketModalOpen: boolean;
  openNewTicketModal: () => void;
  closeNewTicketModal: () => void;
  lastActiveTicketId: number | null;
  setLastActiveTicketId: (id: number | null) => void;
  focusSearchSignal: number;
  focusSearch: () => void;
}

const UiStateContext = createContext<UiStateValue | null>(null);

export function UiStateProvider({ children }: { children: ReactNode }) {
  const [isNewTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [lastActiveTicketId, setLastActiveTicketIdState] = useState<number | null>(() => {
    const stored = localStorage.getItem(LAST_ACTIVE_TICKET_KEY);
    return stored ? Number(stored) : null;
  });
  const [focusSearchSignal, setFocusSearchSignal] = useState(0);

  const setLastActiveTicketId = useCallback((id: number | null) => {
    setLastActiveTicketIdState(id);
    if (id === null) {
      localStorage.removeItem(LAST_ACTIVE_TICKET_KEY);
    } else {
      localStorage.setItem(LAST_ACTIVE_TICKET_KEY, String(id));
    }
  }, []);

  const openNewTicketModal = useCallback(() => setNewTicketModalOpen(true), []);
  const closeNewTicketModal = useCallback(() => setNewTicketModalOpen(false), []);
  const focusSearch = useCallback(() => setFocusSearchSignal((n) => n + 1), []);

  return (
    <UiStateContext.Provider
      value={{
        isNewTicketModalOpen,
        openNewTicketModal,
        closeNewTicketModal,
        lastActiveTicketId,
        setLastActiveTicketId,
        focusSearchSignal,
        focusSearch,
      }}
    >
      {children}
    </UiStateContext.Provider>
  );
}

export function useUiState(): UiStateValue {
  const ctx = useContext(UiStateContext);
  if (!ctx) throw new Error("useUiState must be used within UiStateProvider");
  return ctx;
}

export function useSyncLastActiveTicketId(activeTicketId: number | null | undefined) {
  const { setLastActiveTicketId } = useUiState();
  useEffect(() => {
    if (activeTicketId != null) setLastActiveTicketId(activeTicketId);
  }, [activeTicketId, setLastActiveTicketId]);
}
