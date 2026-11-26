import { useNow } from "../../context/useNow";
import { formatHMS } from "../../lib/format";

export function ElapsedTime({ startedAt, className = "" }: { startedAt: number; className?: string }) {
  const now = useNow();
  return <span className={`tabular-nums ${className}`}>{formatHMS(now - startedAt)}</span>;
}
