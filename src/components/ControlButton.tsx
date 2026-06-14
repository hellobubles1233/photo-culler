import { useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";
import { LucideIcon } from "lucide-react";

type ControlButtonProps = {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  onPressStart?: () => void;
  onPressEnd?: () => void;
  iconClassName?: string;
  iconSize?: number;
  buttonClassName?: string;
  buttonChromeClassName?: string;
  showLabel?: boolean;
  title?: string;
  disabled?: boolean;
};

export function ControlButton({
  icon: Icon,
  label,
  onClick,
  onPressStart,
  onPressEnd,
  iconClassName,
  iconSize = 28,
  buttonClassName,
  buttonChromeClassName,
  showLabel = true,
  title,
  disabled = false
}: ControlButtonProps) {
  const suppressClickRef = useRef(false);
  const pointerPressActiveRef = useRef(false);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (!onPressStart || disabled || event.button !== 0) {
      return;
    }

    pointerPressActiveRef.current = true;
    suppressClickRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    onPressStart();
  };

  const handlePointerEnd = () => {
    if (!pointerPressActiveRef.current) {
      return;
    }

    pointerPressActiveRef.current = false;

    if (!onPressEnd) {
      return;
    }

    onPressEnd();
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      event.preventDefault();
      return;
    }

    onClick();
  };

  return (
    <button
      type="button"
      className={`flex items-center justify-center text-zinc-400 disabled:cursor-not-allowed disabled:opacity-40 ${
        showLabel ? "flex-col gap-1 text-xs" : ""
      } ${buttonClassName ?? ""}`}
      onClick={handleClick}
      onPointerCancel={handlePointerEnd}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerEnd}
      onPointerUp={handlePointerEnd}
      aria-label={showLabel ? undefined : label}
      title={title ?? label}
      disabled={disabled}
    >
      <span
        className={`flex h-14 w-14 items-center justify-center rounded-full bg-zinc-800 transition-colors hover:bg-zinc-700 ${buttonChromeClassName ?? ""}`}
      >
        <Icon className={iconClassName} size={iconSize} />
      </span>
      {showLabel ? <span>{label}</span> : null}
    </button>
  );
}
