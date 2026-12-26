import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { RestTimer } from "@/features/training/rest-timer";
import { nextOpenIndex, targetText } from "@/features/training/workout/set-logic";
import type { Workout } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatMinutes } from "@/utils/format";

const ACTION = {
  planned: "Start workout",
  missed: "Start workout",
  started: "Continue workout",
  completed: "See what you did",
} as const;

function lead(workout: Workout): string {
  if (workout.status === "completed") return "Done for today. Eat, drink and rest: that is when it pays off.";
  if (workout.status === "started") return `${workout.completed_sets} of ${workout.set_count} sets logged.`;
  return `${workout.exercise_count} exercises, ${workout.set_count} sets, about ${formatMinutes(workout.estimated_minutes)}.`;
}

/** Today's session: what it is, the button that opens it, and what is inside. */
export function WorkoutPanel({ workout }: { workout: Workout }) {
  const done = workout.status === "completed";
  const next = nextOpenIndex(workout.exercises);
  const rest = next === null ? undefined : workout.exercises[next]?.rest_seconds;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
      <div className="grid content-start gap-5">
        <div>
          <h2 className="text-4xl sm:text-5xl">{workout.title}</h2>
          <p className="mt-3 text-lg text-muted-foreground">{lead(workout)}</p>
        </div>
        {workout.notices.length > 0 && (
          <ul className="grid gap-2 rounded-control bg-raised p-4">
            {workout.notices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        )}
        <Button asChild size="lg" variant={done ? "outline" : "default"} className="w-full sm:w-fit">
          <Link to={`/training/workouts/${workout.id}`}>{ACTION[workout.status]}</Link>
        </Button>
        {!done && rest !== undefined && rest > 0 && <RestTimer seconds={rest} />}
      </div>
      <ol aria-label="Exercises" className="divide-y divide-border">
        {workout.exercises.map((entry) => {
          const finished = entry.sets.length >= entry.target_sets;
          return (
            <li key={entry.id} className="flex items-baseline justify-between gap-4 py-3">
              <span className={cn("font-medium", finished && "text-muted-foreground")}>
                {entry.exercise.name}
                {finished && <span className="ml-2 text-sm">Done</span>}
              </span>
              <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                {entry.target_sets} × {targetText(entry)}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
