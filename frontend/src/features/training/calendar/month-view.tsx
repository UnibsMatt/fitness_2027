import { Link } from "react-router";

import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";
import { DAY_STATE_LABELS, type CalendarDay, type CalendarWeek } from "./calendar-logic";
import { DayDisc, DiscLegend } from "./day-disc";
import { WeekLabel } from "./week-label";
import { trainingText } from "../messages";

const t = trainingText.calendar;
const WEEKDAYS = t.weekdays.split(" ");

interface MonthViewProps {
  weeks: CalendarWeek[];
  onOpenWeek: (week: number) => void;
}

/** A plan month: the weeks of one phase, one row each. */
export function MonthView({ weeks, onOpenWeek }: MonthViewProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-card border bg-card p-2 sm:p-5">
        <div aria-hidden className="grid grid-cols-7 text-center text-sm text-muted-foreground">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        {weeks.map((week) => (
          <section key={week.number} aria-label={t.weekName(week.number)} className="border-t py-2 first-of-type:border-t-0">
            <button
              type="button"
              onClick={() => onOpenWeek(week.number)}
              className="flex min-h-11 w-full items-center rounded-control px-2 text-left hover:bg-raised"
              aria-label={t.openWeek(week.number)}
            >
              <WeekLabel week={week} />
            </button>
            <ol className="grid grid-cols-7">
              {week.days.map((day) => (
                <DayCell key={day.date} day={day} />
              ))}
            </ol>
          </section>
        ))}
      </div>
      <DiscLegend />
    </div>
  );
}

function DayCell({ day }: { day: CalendarDay }) {
  const description = `${formatDate(day.date, "long")}: ${day.workout ? `${day.workout.title}, ` : ""}${DAY_STATE_LABELS[day.state]}`;
  const content = (
    <>
      <span
        aria-hidden
        className={cn(
"grid h-6 min-w-6 place-items-center rounded-full px-1 text-sm tabular-nums",
          day.isToday ? "bg-foreground font-semibold text-background" : "text-muted-foreground",
        )}
      >
        {Number(day.date.slice(8))}
      </span>
      <DayDisc state={day.state} />
      <span className="sr-only">{description}</span>
    </>
  );
  const className = "flex min-h-18 flex-col items-center justify-center gap-1 rounded-control py-1";
  return (
    <li aria-current={day.isToday ? "date" : undefined}>
      {day.workout ? (
        <Link to={`/training/workouts/${day.workout.id}`} title={day.workout.title} className={cn(className, "hover:bg-raised")}>
          {content}
        </Link>
      ) : (
        <div className={className}>{content}</div>
      )}
    </li>
  );
}
