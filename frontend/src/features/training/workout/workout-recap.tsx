import { Link } from "react-router";

import { Page } from "@/components/layout/page";
import { ProgressDisc } from "@/components/plates";
import { Button } from "@/components/ui/button";
import type { Workout } from "@/types/api";
import { formatDate, formatMinutes } from "@/utils/format";
import { PainAdvice } from "./pain-advice";
import { setText } from "./set-logic";

export function WorkoutRecap({ workout }: { workout: Workout }) {
  const { log } = workout;
  return (
    <Page title={workout.title} description={`Completed, ${formatDate(workout.scheduled_on, "long")}`}>
      <div data-phase={workout.phase} className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center gap-6">
          <ProgressDisc
            value={workout.set_count ? workout.completed_sets / workout.set_count : 0}
            label={`${workout.completed_sets} of ${workout.set_count} sets logged`}
            size={112}
          >
            <span className="text-xl tabular-nums">
              {workout.completed_sets}/{workout.set_count}
            </span>
          </ProgressDisc>
          {log && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-muted-foreground">Time</dt>
              <dd>{formatMinutes(log.duration_minutes)}</dd>
              <dt className="text-muted-foreground">Effort</dt>
              <dd>{log.effort} of 5</dd>
              <dt className="text-muted-foreground">Energy</dt>
              <dd>{log.energy} of 5</dd>
            </dl>
          )}
        </div>
        {log?.had_pain && <PainAdvice />}
        {log?.notes && <blockquote className="rounded-card border bg-card p-4 whitespace-pre-line">{log.notes}</blockquote>}
        <section aria-labelledby="recap-sets">
          <h2 id="recap-sets" className="mb-2 text-lg">
            What you did
          </h2>
          <ul className="divide-y rounded-card border bg-card">
            {workout.exercises.map((entry) => (
              <li key={entry.id} className="px-4 py-3">
                <p className="font-semibold">{entry.exercise.name}</p>
                <p className="text-muted-foreground tabular-nums">
                  {entry.sets.length > 0
                    ? entry.sets.map((set) => setText(set, entry.exercise.unit)).join(", ")
                    : "Left out this time"}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/training">Back to the calendar</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/progress">See progress</Link>
          </Button>
        </div>
      </div>
    </Page>
  );
}
