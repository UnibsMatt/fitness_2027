import type { ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import type { Dashboard, WorkoutSummary } from "@/types/api";
import { formatDate, formatMinutes } from "@/utils/format";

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
        <Link to="/training">See the calendar</Link>
      </Button>
    );
  }
  return (
    <Link to={`/training/workouts/${workout.id}`} className="group block rounded-control bg-raised p-4">
      <span className="block text-sm text-muted-foreground">Next workout, {formatDate(workout.scheduled_on, "long")}</span>
      <span className="mt-1 block text-lg font-semibold group-hover:underline">{workout.title}</span>
      <span className="block text-sm text-muted-foreground">
        {workout.exercise_count} exercises, about {formatMinutes(workout.estimated_minutes)}
      </span>
    </Link>
  );
}

/** Days with nothing to train: no challenge, not started yet, or rest. */
export function NoWorkoutPanel({ challenge, next }: { challenge: Dashboard["challenge"]; next: WorkoutSummary | null }) {
  if (!challenge) {
    return (
      <Panel title="Twenty weeks, one plate at a time" body="Start the challenge and your workouts show up here, day by day.">
        <Button asChild size="lg" className="w-full sm:w-fit">
          <Link to="/challenge">Set up my challenge</Link>
        </Button>
      </Panel>
    );
  }
  const start = challenge.weeks[0]?.starts_on;
  if (challenge.current_week === 0 && start) {
    return (
      <Panel title={`You start on ${formatDate(start, "long")}`} body="Until then, plan your meals and get your kit ready.">
        <NextWorkout workout={next} />
      </Panel>
    );
  }
  return (
    <Panel title="Rest day" body="Rest is part of the plan. Your body gets stronger today: walk, sleep well and eat your five meals.">
      <NextWorkout workout={next} />
    </Panel>
  );
}
