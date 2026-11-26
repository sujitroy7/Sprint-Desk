import { ALL_STATUS_VALUES, statusMeta } from "../../lib/statusOrder";
import { useSetTicketStatus } from "../../hooks/useTickets";
import { useToast } from "../common/Toast";
import { errorMessage } from "../../lib/types";

export function StatusDropdown({ ticketId, status }: { ticketId: number; status: string }) {
  const setStatus = useSetTicketStatus();
  const { showToast } = useToast();
  const meta = statusMeta(status);

  return (
    <div
      className="relative inline-flex h-7 items-center rounded-[var(--radius-pill)]"
      style={{ background: `var(${meta.bgVar})`, color: `var(${meta.textVar})` }}
      onClick={(e) => e.stopPropagation()}
    >
      <span className="pointer-events-none px-3 text-[12.5px] font-semibold whitespace-nowrap">{status}</span>
      <select
        aria-label="Change status"
        value={status}
        disabled={setStatus.isPending}
        onChange={(e) => {
          const newStatus = e.target.value;
          setStatus.mutate(
            { ticketId, newStatus },
            { onError: (err) => showToast(errorMessage(err), { tone: "error" }) },
          );
        }}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
      >
        {ALL_STATUS_VALUES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
