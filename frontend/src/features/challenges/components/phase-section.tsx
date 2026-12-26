import { ChevronDown } from "lucide-react";

import type { ChallengeWeek, Phase } from "@/types/api";
import { WeekRow } from "./week-row";
import { challengeText } from "../messages";

const t = challengeText.phase;

/** One month: what it is for, its goals, and its weeks. The month under way starts unfolded. */
export function PhaseSection({ phase, weeks }: { phase: Phase; weeks: ChallengeWeek[] }) {
  const planned = weeks.reduce((sum, week) => sum + week.planned, 0);
  const completed = weeks.reduce((sum, week) => sum + week.completed, 0);
  return (
    <section
      data-phase={phase.number}
      aria-labelledby={`phase-${phase.number}`}
      className="overflow-hidden rounded-card border bg-card"
    >
      <div className="flex gap-4 p-4 sm:p-5">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-phase">
          <span className="size-3 rounded-full bg-card" />
        </span>
        <div className="min-w-0">
          <h3 id={`phase-${phase.number}`} className="text-xl">
            {t.title(phase.number, phase.name)}
          </h3>
          <p className="mt-2 text-muted-foreground">{phase.summary}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {phase.goals.map((goal) => (
              <li key={goal}>{goal}</li>
            ))}
          </ul>
        </div>
      </div>
      <details open={weeks.some((week) => week.status === "current")} className="group border-t">
        <summary className="flex min-h-12 list-none items-center justify-between gap-3 px-4 py-2 hover:bg-raised [&::-webkit-details-marker]:hidden">
          <span>
            {t.weeks(weeks[0]?.number, weeks.at(-1)?.number)}
            <span className="text-muted-foreground tabular-nums">{t.done(completed, planned)}</span>
          </span>
          <ChevronDown aria-hidden className="size-5 shrink-0 transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <ol className="divide-y border-t">
          {weeks.map((week) => (
            <WeekRow key={week.number} week={week} />
          ))}
        </ol>
      </details>
    </section>
  );
}
