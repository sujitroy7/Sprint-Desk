import { useEffect } from "react";

import { useUiState } from "../context/UiStateContext";
import { useActiveTimerQuery, usePauseTimer, useStartTimer } from "./useTimer";

export function useKeyboardShortcuts() {
  const { openNewTicketModal, focusSearch, lastActiveTicketId } = useUiState();
  const { data: activeTimer } = useActiveTimerQuery();
  const startTimer = useStartTimer();
  const pauseTimer = usePauseTimer();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target && (["INPUT", "TEXTAREA"].includes(target.tagName) || target.isContentEditable);
      if (typing) return;

      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        openNewTicketModal();
      } else if (e.key === "/") {
        e.preventDefault();
        focusSearch();
      } else if (e.code === "Space") {
        e.preventDefault();
        if (activeTimer) {
          pauseTimer.mutate();
        } else if (lastActiveTicketId != null) {
          startTimer.mutate(lastActiveTicketId);
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTimer, lastActiveTicketId]);
}
