import { ChartFrame, phaseColor } from "@/components/charts/chart";
import { groupBy } from "@/features/training/group-by";
import type { ChallengeWeek, ProgressOverview } from "@/types/api";
import { PHASE_NAMES } from "@/utils/format";
import { percent } from "../chart-data";

type Week = ProgressOverview["weeks"][number];
const ratio = (week: Week) => (week.planned ? week.completed / week.planned : 0);

interface ConsistencyPlatesProps {
  weeks: Week[];
  statuses: Map<number, ChallengeWeek["status"]>;
}

/** Twenty small plates: each ring fills with the share of that week's workouts. */
export function ConsistencyPlates({ weeks, statuses }: ConsistencyPlatesProps) {
  const finished = weeks.filter((week) => statuses.get(week.number) === "done");
  const planned = finished.reduce((sum, week) => sum + week.planned, 0);
  const completed = finished.reduce((sum, week) => sum + week.completed, 0);
  const groups = groupBy(weeks, (week) => week.phase);
  return (
    <ChartFrame
      title="Consistency"
      description={
        planned > 0
          ? `${completed} of ${planned} workouts done in the weeks you've finished. Each ring is one week.`
          : "Each ring fills with the share of that week's workouts."
      }
      table={{
        columns: ["Week", "Month", "Done", "Planned", "Share"],
        rows: weeks.map((week) => [
          week.number,
          PHASE_NAMES[week.phase] ?? week.phase,
          week.completed,
          week.planned,
          week.planned ? percent(ratio(week)) : "No workouts",
        ]),
      }}
    >
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
        {[...groups].map(([phase, items]) => (
          <section key={phase} aria-label={`Month ${phase}, ${PHASE_NAMES[phase]}`}>
            <h4 className="mb-2 text-sm text-muted-foreground">
              Month {phase}, {PHASE_NAMES[phase]}
            </h4>
            <ol className="grid grid-cols-4 gap-2">
              {items.map((week) => (
                <WeekPlate key={week.number} week={week} upcoming={statuses.get(week.number) === "upcoming"} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </ChartFrame>
  );
}

function WeekPlate({ week, upcoming }: { week: Week; upcoming: boolean }) {
  return (
    <li className="flex flex-col items-center text-sm tabular-nums">
      <span className="sr-only">
        Week {week.number}: {upcoming ? `${week.planned} planned` : `${week.completed} of ${week.planned} done`}
      </span>
      <span aria-hidden className="relative grid size-11 place-items-center">
        <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
          <circle cx="22" cy="22" r="18" fill="none" stroke="var(--border)" strokeWidth={upcoming ? 1 : 5} />
          {week.completed > 0 && (
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke={phaseColor(week.phase)}
              strokeWidth="5"
              pathLength={100}
              strokeDasharray={`${Math.min(ratio(week), 1) * 100} 100`}
            />
          )}
        </svg>
        <span className={upcoming ? "text-muted-foreground" : "font-semibold"}>{week.number}</span>
      </span>
      <span aria-hidden className="text-muted-foreground">
        {upcoming ? "\u00a0" : `${week.completed}/${week.planned}`}
      </span>
    </li>
  );
}
