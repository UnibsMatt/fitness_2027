import { Badge } from "@/components/ui/badge";
import { completionPercent, type CalendarWeek } from "./calendar-logic";
import { trainingText } from "../messages";

const t = trainingText.calendar;

/** "Week 4 · Lighter week ... 2 of 3 done, 67%" */
export function WeekLabel({ week }: { week: CalendarWeek }) {
  const percent = completionPercent(week);
  return (
    <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold">{t.weekName(week.number)}</span>
      {week.isDeload && <Badge variant="outline">{t.deload}</Badge>}
      <span className="ml-auto text-sm text-muted-foreground tabular-nums">
        {percent === null ? t.noWorkouts : t.weekDone(week.completed, week.planned, percent)}
      </span>
    </span>
  );
}
