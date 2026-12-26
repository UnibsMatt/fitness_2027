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
import { trainingText } from "../messages";

const t = trainingText.calendar;

export function WeekView({ week, today }: { week: CalendarWeek; today: string }) {
  const [moving, setMoving] = useState<WorkoutSummary | null>(null);
  return (
    <section aria-label={t.weekName(week.number)} className="rounded-card border bg-card">
      <div className="border-b p-4">
        <WeekLabel week={week} />
        {week.isDeload && (
          <p className="mt-1 text-sm text-muted-foreground">
            {t.deloadNote}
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
        <p className="text-sm text-muted-foreground first-letter:uppercase">
          {formatDate(day.date, "weekday")} {formatDate(day.date, "short")}
          {day.isToday && <span className="font-semibold text-foreground"> · {t.today}</span>}
        </p>
        {workout ? (
          <Link to={`/training/workouts/${workout.id}`} className="flex min-h-11 flex-col justify-center hover:underline">
            <span className="font-semibold">{workout.title}</span>
            <span className="text-sm text-muted-foreground">
              {DAY_STATE_LABELS[day.state]} · {t.exerciseCount(workout.exercise_count)} · {formatMinutes(workout.estimated_minutes)}
            </span>
          </Link>
        ) : (
          <p className="text-muted-foreground">{t.restRow}</p>
        )}
      </div>
      {workout && onMove && (
        <Button variant="outline" onClick={() => onMove(workout)} aria-label={t.moveNamed(workout.title)}>
          <CalendarClock aria-hidden />
          <span className="max-sm:sr-only">{t.move}</span>
        </Button>
      )}
    </li>
  );
}
