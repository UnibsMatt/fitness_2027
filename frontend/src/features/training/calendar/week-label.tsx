import { Badge } from "@/components/ui/badge";
import { completionPercent, type CalendarWeek } from "./calendar-logic";

/** "Week 4 · Lighter week ... 2 of 3 done, 67%" */
export function WeekLabel({ week }: { week: CalendarWeek }) {
  const percent = completionPercent(week);
  return (
    <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-semibold">Week {week.number}</span>
      {week.isDeload && <Badge variant="outline">Deload</Badge>}
      <span className="ml-auto text-sm text-muted-foreground tabular-nums">
        {percent === null ? "No workouts" : `${week.completed} of ${week.planned} done, ${percent}%`}
      </span>
    </span>
  );
}
