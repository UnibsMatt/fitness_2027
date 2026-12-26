import { CalendarClock } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import type { WorkoutSummary } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate, formatMinutes } from "@/utils/format";
import { DAY_STATE_LABELS, moveOptions, type CalendarDay, type CalendarWeek } from "./calendar-logic";
import { DayDisc } from "./day-disc";
import { RescheduleDialog } from "./reschedule-dialog";
import { WeekLabel } from "./week-label";

export function WeekView({ week, today }: { week: CalendarWeek; today: string }) {
  const [moving, setMoving] = useState<WorkoutSummary | null>(null);
  return (
    <section aria-label={`Week ${week.number}`} className="rounded-[14px] border bg-card">
      <div className="border-b p-4">
        <WeekLabel week={week} />
        {week.isDeload && (
          <p className="mt-1 text-sm text-muted-foreground">
            A deload is a planned lighter week. Fewer sets, more recovery.
          </p>
        )}
      </div>
      <ol className="divide-y">
        {week.days.map((day) => (
          <DayRow
            key={day.date}
            day={day}
            onMove={day.workout && moveOptions(week, day.workout, today).length > 0 ? setMoving : undefined}
          />
        ))}
      </ol>
      {moving && (
        <RescheduleDialog
          workout={moving}
          days={moveOptions(week, moving, today)}
          onClose={() => setMoving(null)}
        />
      )}
    </section>
  );
}

function DayRow({ day, onMove }: { day: CalendarDay; onMove?: (workout: WorkoutSummary) => void }) {
  const { workout } = day;
  return (
    <li className={cn("flex items-center gap-3 p-3 sm:px-4", day.isToday && "bg-raised")}>
      <DayDisc state={day.state} />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">
          {formatDate(day.date, "weekday")} {formatDate(day.date, "short")}
          {day.isToday && <span className="font-semibold text-foreground"> · Today</span>}
        </p>
        {workout ? (
          <Link to={`/training/workouts/${workout.id}`} className="flex min-h-11 flex-col justify-center hover:underline">
            <span className="font-semibold">{workout.title}</span>
            <span className="text-sm text-muted-foreground">
              {DAY_STATE_LABELS[day.state]} · {workout.exercise_count} exercises · {formatMinutes(workout.estimated_minutes)}
            </span>
          </Link>
        ) : (
          <p className="text-muted-foreground">Rest, part of the plan</p>
        )}
      </div>
      {workout && onMove && (
        <Button variant="outline" className="h-11" onClick={() => onMove(workout)} aria-label={`Move ${workout.title}`}>
          <CalendarClock aria-hidden />
          <span className="max-sm:sr-only">Move</span>
        </Button>
      )}
    </li>
  );
}
