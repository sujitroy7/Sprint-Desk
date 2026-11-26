import { BarChart3, CalendarDays, ListChecks, Settings, Timer } from "lucide-react";
import { NavLink } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/tickets", label: "Tickets", icon: ListChecks },
  { to: "/daily", label: "Daily Report", icon: BarChart3 },
  { to: "/weekly", label: "Weekly", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  return (
    <aside className="flex h-full w-16 max-[1000px]:w-16 min-[1001px]:w-[232px] shrink-0 flex-col bg-sidebar px-3 py-6">
      <div className="mb-8 flex items-center gap-2.5 px-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Timer size={18} />
        </div>
        <span className="min-[1001px]:inline hidden text-lg font-bold tracking-[-0.01em] text-text">Sprint Desk</span>
      </div>

      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? "bg-surface text-primary-ink shadow-[var(--shadow-nav-active)]"
                  : "text-muted hover:text-text"
              }`
            }
          >
            <Icon size={18} strokeWidth={2} className="shrink-0" />
            <span className="min-[1001px]:inline hidden">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto min-[1001px]:block hidden px-2 text-[12.5px] leading-snug text-muted">
        Saved on this computer.
        <br />
        No account, no sync.
      </div>
    </aside>
  );
}
