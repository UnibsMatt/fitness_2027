import { Link } from "react-router";

import { Page } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PrintLink } from "@/features/print/print-link";
import type { Workout } from "@/types/api";
import { formatDate, formatMinutes, todayIso } from "@/utils/format";
import { useStartWorkout } from "../hooks";
import { Notices } from "./notices";
import { targetText } from "./set-logic";
import { trainingText } from "../messages";

const t = trainingText.workout;

/** Before the start: what is coming and what to know first. */
export function WorkoutIntro({ workout }: { workout: Workout }) {
  const start = useStartWorkout(workout.id);
  const missed = workout.status === "missed";
  const later = !missed && workout.scheduled_on > todayIso(); // the server only starts workouts from their day on
  return (
    <Page
      title={workout.title}
      description={t.about(formatDate(workout.scheduled_on, "long"), formatMinutes(workout.estimated_minutes))}
      actions={<PrintLink to={`/print/training?week=${workout.week_number}&weeks=1`} />}
    >
      <div data-phase={workout.phase} className="max-w-xl space-y-5">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">
            {t.monthWeek(workout.phase, workout.week_number)}
          </Badge>
          {workout.is_deload && <Badge variant="outline">{t.deload}</Badge>}
          {missed && <Badge variant="outline">{t.notDone}</Badge>}
        </div>
        <Notices notices={workout.notices} />
        {missed && <p>{t.missed}</p>}
        {later ? (
          <p className="text-muted-foreground">
            {t.later(formatDate(workout.scheduled_on, "long"))}
          </p>
        ) : (
          <Button
            className="h-14 w-full text-lg"
            variant={missed ? "outline" : "default"}
            disabled={start.isPending}
            onClick={() => start.mutate()}
          >
            {start.isPending ? t.starting : missed ? t.anyway : t.start}
          </Button>
        )}
        <ol className="divide-y rounded-card border bg-card">
          {workout.exercises.map((entry) => (
            <li key={entry.id}>
              <Link
                to={`/training/exercises/${entry.exercise.id}`}
                className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 hover:bg-raised"
              >
                <span className="font-semibold">{entry.exercise.name}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {entry.target_sets} × {targetText(entry)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </Page>
  );
}
