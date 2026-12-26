import type { ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import type { Dashboard, WorkoutSummary } from "@/types/api";
import { formatDate, formatMinutes } from "@/utils/format";
import { heroText as t } from "../messages";

function Panel({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end lg:gap-14">
      <div>
        <h2 className="text-4xl sm:text-5xl">{title}</h2>
        <p className="mt-3 max-w-[55ch] text-lg text-muted-foreground">{body}</p>
      </div>
      {children}
    </div>
  );
}

function NextWorkout({ workout }: { workout: WorkoutSummary | null }) {
  if (!workout) {
    return (
      <Button asChild variant="outline" className="w-fit">
        <Link to="/training">{t.calendar}</Link>
      </Button>
    );
  }
  return (
    <Link to={`/training/workouts/${workout.id}`} className="group block rounded-control bg-raised p-4">
      <span className="block text-sm text-muted-foreground">{t.nextWorkout(formatDate(workout.scheduled_on, "long"))}</span>
      <span className="mt-1 block text-lg font-semibold group-hover:underline">{workout.title}</span>
      <span className="block text-sm text-muted-foreground">
        {t.workoutSize(workout.exercise_count, formatMinutes(workout.estimated_minutes))}
      </span>
    </Link>
  );
}

/** Days with nothing to train: no challenge, not started yet, or rest. */
export function NoWorkoutPanel({ challenge, next }: { challenge: Dashboard["challenge"]; next: WorkoutSummary | null }) {
  if (!challenge) {
    return (
      <Panel title={t.noChallengeTitle} body={t.noChallengeBody}>
        <Button asChild size="lg" className="w-full sm:w-fit">
          <Link to="/challenge">{t.setUp}</Link>
        </Button>
      </Panel>
    );
  }
  const start = challenge.weeks[0]?.starts_on;
  if (challenge.current_week === 0 && start) {
    return (
      <Panel title={t.startsOn(formatDate(start, "long"))} body={t.startsOnBody}>
        <NextWorkout workout={next} />
      </Panel>
    );
  }
  return (
    <Panel title={t.restTitle} body={t.restBody}>
      <NextWorkout workout={next} />
    </Panel>
  );
}
