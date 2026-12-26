import { cn } from "@/utils/cn";

/** A small weight plate: the sign for a training day across the food pages. */
export function TrainingMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={cn("size-3.5 shrink-0", className)}>
      <circle cx="8" cy="8" r="5.25" fill="none" stroke="var(--phase)" strokeWidth="4.5" />
    </svg>
  );
}
