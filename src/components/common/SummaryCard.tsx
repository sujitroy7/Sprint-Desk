export type SummaryTint = "violet" | "mint" | "peach";

const TINT_VARS: Record<SummaryTint, { bg: string; label: string }> = {
  violet: { bg: "--color-tint-violet-bg", label: "--color-tint-violet-label" },
  mint: { bg: "--color-tint-mint-bg", label: "--color-tint-mint-label" },
  peach: { bg: "--color-tint-peach-bg", label: "--color-tint-peach-label" },
};

export function SummaryCard({ label, value, tint }: { label: string; value: string; tint: SummaryTint }) {
  const vars = TINT_VARS[tint];
  return (
    <div
      className="flex-1 rounded-[var(--radius-card)] px-6 py-5 shadow-[var(--shadow-row)]"
      style={{ background: `var(${vars.bg})` }}
    >
      <div className="text-[13px] font-semibold" style={{ color: `var(${vars.label})` }}>
        {label}
      </div>
      <div className="mt-1 text-[32px] font-bold tabular-nums text-text">{value}</div>
    </div>
  );
}
