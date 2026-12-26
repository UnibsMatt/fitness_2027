import { formatClock } from "../clock";
import { useNow } from "./use-now";

const LONGEST_SESSION_MS = 4 * 60 * 60 * 1000;

/** Time since the workout began. Says nothing useful after hours, so it stops pretending. */
export function SessionClock({ startedAt }: { startedAt: string | null }) {
  const now = useNow();
  if (!startedAt) return null;
  const elapsed = now - Date.parse(startedAt);
  if (!(elapsed < LONGEST_SESSION_MS)) return <span className="text-sm text-muted-foreground">Started earlier</span>;
  return (
    <span role="timer" aria-label="Session time" className="font-semibold tabular-nums">
      {formatClock(elapsed / 1000)}
    </span>
  );
}
