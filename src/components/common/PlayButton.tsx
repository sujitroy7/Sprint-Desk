import { Pause, Play } from "lucide-react";

export function PlayButton({
  isRunning,
  onClick,
  label,
  disabled,
}: {
  isRunning: boolean;
  onClick: (e: React.MouseEvent) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50 ${
        isRunning
          ? "bg-running-accent text-white hover:brightness-95"
          : "bg-primary-soft text-primary-ink hover:brightness-95"
      }`}
    >
      {isRunning ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
    </button>
  );
}
