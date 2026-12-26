import { Link } from "react-router";

import { Page } from "@/components/layout/page";
import { ProgressDisc } from "@/components/plates";
import { Button } from "@/components/ui/button";
import type { Workout } from "@/types/api";
import { formatDate, formatMinutes } from "@/utils/format";
import { PainAdvice } from "./pain-advice";
import { setText } from "./set-logic";
import { trainingText } from "../messages";

const t = trainingText.recap;

export function WorkoutRecap({ workout }: { workout: Workout }) {
  const { log } = workout;
  return (
    <Page title={workout.title} description={t.completed(formatDate(workout.scheduled_on, "long"))}>
      <div data-phase={workout.phase} className="max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center gap-6">
          <ProgressDisc
            value={workout.set_count ? workout.completed_sets / workout.set_count : 0}
            label={t.logged(workout.completed_sets, workout.set_count)}
            size={112}
          >
            <span className="text-xl tabular-nums">
              {workout.completed_sets}/{workout.set_count}
            </span>
          </ProgressDisc>
          {log && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-muted-foreground">{t.time}</dt>
              <dd>{formatMinutes(log.duration_minutes)}</dd>
              <dt className="text-muted-foreground">{t.effort}</dt>
              <dd>{t.score(log.effort)}</dd>
              <dt className="text-muted-foreground">{t.energy}</dt>
              <dd>{t.score(log.energy)}</dd>
            </dl>
          )}
        </div>
        {log?.had_pain && <PainAdvice />}
        {log?.notes && <blockquote className="rounded-card border bg-card p-4 whitespace-pre-line">{log.notes}</blockquote>}
        <section aria-labelledby="recap-sets">
          <h2 id="recap-sets" className="mb-2 text-lg">
            {t.did}
          </h2>
          <ul className="divide-y rounded-card border bg-card">
            {workout.exercises.map((entry) => (
              <li key={entry.id} className="px-4 py-3">
                <p className="font-semibold">{entry.exercise.name}</p>
                <p className="text-muted-foreground tabular-nums">
                  {entry.sets.length > 0
                    ? entry.sets.map((set) => setText(set, entry.exercise.unit)).join(", ")
                    : t.leftOut}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/training">{t.back}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/progress">{t.progress}</Link>
          </Button>
        </div>
      </div>
    </Page>
  );
}
