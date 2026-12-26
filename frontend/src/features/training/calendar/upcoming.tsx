import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import type { WorkoutSummary } from "@/types/api";
import { formatDate, formatMinutes } from "@/utils/format";
import { DAY_STATE_LABELS, upcomingWorkouts, type CalendarWeek } from "./calendar-logic";
import { DayDisc } from "./day-disc";

/** What today asks for, then the next few sessions. */
export function Upcoming({ weeks, today }: { weeks: CalendarWeek[]; today: string }) {
  const todayEntry = weeks.flatMap((week) => week.days).find((day) => day.isToday);
  const next = upcomingWorkouts(weeks, today, 3);
  return (
    <aside className="space-y-4">
      {todayEntry && (
        <section aria-labelledby="today-heading" className="rounded-[14px] border bg-card p-4">
          <h2 id="today-heading" className="font-semibold">
            Today
          </h2>
          <div className="mt-2 flex items-center gap-3">
            <DayDisc state={todayEntry.state} />
            <p>
              {todayEntry.workout?.title ?? "Rest day"}
              <span className="block text-sm text-muted-foreground">
                {todayEntry.workout ? DAY_STATE_LABELS[todayEntry.state] : "Your body adapts while you rest."}
              </span>
            </p>
          </div>
          {todayEntry.workout && (
            <Button asChild className="mt-3 h-11 w-full">
              <Link to={`/training/workouts/${todayEntry.workout.id}`}>{actionLabel(todayEntry.workout)}</Link>
            </Button>
          )}
        </section>
      )}
      <section aria-labelledby="upcoming-heading" className="rounded-[14px] border bg-card p-4">
        <h2 id="upcoming-heading" className="font-semibold">
          Coming up
        </h2>
        {next.length === 0 ? (
          <p className="mt-2 text-muted-foreground">Nothing more is planned in this challenge.</p>
        ) : (
          <ul className="mt-1 divide-y">
            {next.map((workout) => (
              <li key={workout.id}>
                <Link to={`/training/workouts/${workout.id}`} className="flex min-h-14 flex-col justify-center hover:underline">
                  <span>{workout.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatDate(workout.scheduled_on, "weekday")} {formatDate(workout.scheduled_on, "short")} ·{" "}
                    {formatMinutes(workout.estimated_minutes)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
}

function actionLabel(workout: WorkoutSummary) {
  if (workout.status === "completed") return "See what you did";
  return workout.status === "started" ? "Continue" : "Open workout";
}
