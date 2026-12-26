import type { ReactNode } from "react";

interface ProgressDiscProps {
  value: number; // 0-1
  label: string; // read by screen readers in place of the drawing
  size?: number;
  children?: ReactNode;
}

/** A weight plate whose outer ring fills up. The middle holds a short value. */
export function ProgressDisc({ value, label, size = 96, children }: ProgressDiscProps) {
  const filled = Math.min(1, Math.max(0, value)) * 100;
  return (
    <div role="img" aria-label={label} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="45" fill="none" stroke="var(--raised)" strokeWidth="9" />
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke="var(--phase)"
          strokeWidth="9"
          pathLength={100}
          strokeDasharray={`${filled} 100`}
          className="transition-[stroke-dasharray] duration-200 ease-out"
        />
        <circle cx="50" cy="50" r="36" fill="none" stroke="var(--border)" />
      </svg>
      <div className="display absolute inset-0 flex flex-col items-center justify-center text-center tabular-nums">{children}</div>
    </div>
  );
}
