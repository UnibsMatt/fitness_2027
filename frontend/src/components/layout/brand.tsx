import { cn } from "@/utils/cn";

/** Five concentric plate rings around the bar hole, plus the name. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("display flex items-center gap-2.5 text-xl", className)}>
      <svg viewBox="0 0 48 48" className="size-8" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((phase) => (
          <circle key={phase} cx="24" cy="24" r={24.5 - phase * 3.5} fill="none" stroke={`var(--plate-${phase})`} strokeWidth="2.75" />
        ))}
      </svg>
      Fiveplate
    </span>
  );
}
