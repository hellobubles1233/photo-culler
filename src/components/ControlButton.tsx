import { LucideIcon } from "lucide-react";

type ControlButtonProps = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  iconClassName?: string;
  disabled?: boolean;
};

export function ControlButton({
  icon: Icon,
  label,
  onClick,
  iconClassName,
  disabled = false
}: ControlButtonProps) {
  return (
    <button
      type="button"
      className="flex flex-col items-center gap-1 text-xs text-zinc-400 disabled:cursor-not-allowed disabled:opacity-40"
      onClick={onClick}
      disabled={disabled}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-800 transition-colors hover:bg-zinc-700">
        <Icon className={iconClassName} size={28} />
      </span>
      <span>{label}</span>
    </button>
  );
}
