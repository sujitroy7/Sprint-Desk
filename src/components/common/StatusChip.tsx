import { statusMeta } from "../../lib/statusOrder";

export function StatusChip({ status, className = "" }: { status: string; className?: string }) {
  const meta = statusMeta(status);
  return (
    <span
      className={`inline-flex h-7 items-center rounded-[var(--radius-pill)] px-3 text-[12.5px] font-semibold whitespace-nowrap ${className}`}
      style={{ background: `var(${meta.bgVar})`, color: `var(${meta.textVar})` }}
    >
      {status}
    </span>
  );
}
