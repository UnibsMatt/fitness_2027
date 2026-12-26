import type { ChallengeWeek } from "@/types/api";
import { cn } from "@/utils/cn";
import { PHASE_NAMES } from "@/utils/format";
import { platesText } from "./messages";

const PLATE_STATE: Record<ChallengeWeek["status"], string> = {
  done: "border-phase bg-phase",
  current: "border-phase bg-phase/25 outline-2 outline-offset-2 outline-foreground",
  upcoming: "border-input bg-card",
};

const t = platesText;

function summary(weeks: ChallengeWeek[]): string {
  const done = weeks.filter((week) => week.status === "done").length;
  const current = weeks.find((week) => week.status === "current");
  const position = current
    ? t.position(current.number, weeks.length, current.phase, PHASE_NAMES[current.phase], current.is_deload)
    : t.weeks(weeks.length);
  return `${position} ${t.done(done)}`;
}

/** Twenty plates on a barbell sleeve, seen from the side: one per week, smaller in deload weeks. */
export function BarbellProgress({ weeks }: { weeks: ChallengeWeek[] }) {
  const currentPhase = weeks.find((week) => week.status === "current")?.phase;
  return (
    <figure role="img" aria-label={summary(weeks)} className="w-full min-w-0">
      <div className="relative flex h-24 items-center sm:h-32">
        <div className="absolute inset-x-0 h-2 rounded-full bg-input" />
        <div className="relative mr-1 h-9 w-2 shrink-0 rounded-sm bg-input sm:mr-2 sm:h-11 sm:w-3" />
        <div className="relative flex h-full min-w-0 flex-1 items-center gap-[3px] pr-3 sm:gap-1.5 sm:pr-5">
          {weeks.map((week, index) => (
            <div
              key={week.number}
              data-phase={week.phase}
              data-week={week.number}
              data-status={week.status}
              data-deload={week.is_deload || undefined}
              style={{ animationDelay: `${index * 25}ms` }}
              className={cn(
                "min-w-0 flex-1 animate-plate-on rounded-[4px] border-2 sm:rounded-md",
                week.is_deload ? "h-[58%]" : "h-full",
                PLATE_STATE[week.status],
              )}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex pr-3 pl-3 text-xs sm:pr-5 sm:pl-5">
        {[1, 2, 3, 4, 5].map((phase) => (
          <div key={phase} className={cn("min-w-0 flex-1", phase === currentPhase ? "font-semibold" : "text-muted-foreground")}>
            <span className="sm:hidden">{t.monthShort(phase)}</span>
            <span className="hidden sm:inline">{PHASE_NAMES[phase]}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
