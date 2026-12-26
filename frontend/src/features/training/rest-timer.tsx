import { Pause, Play, RotateCcw } from "lucide-react";

import { ProgressDisc } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { formatClock } from "./clock";
import { useCountdown, type Countdown } from "./use-countdown";

export interface RestTimerProps {
  seconds: number;
  onDone?: () => void;
  /** Start counting on mount, as after logging a set. */
  autoStart?: boolean;
}

/** Give it a new `key` to begin a fresh rest of the same length. */
export function RestTimer(props: RestTimerProps) {
  return <Timer key={props.seconds} {...props} />;
}

function Timer({ seconds, onDone, autoStart = false }: RestTimerProps) {
  const timer = useCountdown(seconds, autoStart, () => {
    if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]);
    onDone?.();
  });
  const left = Math.ceil(timer.leftMs / 1000);

  return (
    <section aria-label="Rest timer" className="flex items-center gap-4">
      <ProgressDisc value={timer.totalMs ? timer.leftMs / timer.totalMs : 0} label="Rest left" size={84}>
        <span role="timer" aria-live="off" className="text-lg font-semibold tabular-nums">
          {formatClock(left)}
        </span>
      </ProgressDisc>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm text-muted-foreground">{statusText(timer)}</p>
        <div className="flex flex-wrap gap-2">
          {timer.running ? (
            <Button size="icon" className="size-11" onClick={timer.pause} aria-label="Pause rest">
              <Pause aria-hidden />
            </Button>
          ) : (
            <Button size="icon" className="size-11" onClick={timer.start} disabled={timer.done} aria-label="Start rest">
              <Play aria-hidden />
            </Button>
          )}
          <Button variant="outline" className="h-11 px-3" onClick={() => timer.extend(15)} aria-label="Add 15 seconds">
            +15 s
          </Button>
          <Button variant="ghost" size="icon" className="size-11" onClick={timer.reset} aria-label="Reset rest">
            <RotateCcw aria-hidden />
          </Button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement(timer, left)}
      </p>
    </section>
  );
}

function statusText({ done, running, leftMs, totalMs }: Countdown): string {
  if (done) return "Rest is over. Go when you're ready.";
  if (running) return "Resting. Breathe and shake it out.";
  return leftMs < totalMs ? "Rest paused" : "Rest between sets";
}

/** Spoken at the moments that matter, not every second. */
function announcement({ done, running }: Countdown, left: number): string {
  if (done) return "Rest is over";
  if (running && left <= 10) return "10 seconds left";
  return running ? "Rest started" : "";
}
