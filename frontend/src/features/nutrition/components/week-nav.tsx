import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { addDays, formatDate, mondayOf, todayIso } from "@/utils/format";

interface WeekNavProps {
  week: string;
  onChange: (week: string) => void;
}

export function WeekNav({ week, onChange }: WeekNavProps) {
  const thisWeek = mondayOf(todayIso());
  const names: Record<string, string> = {
    [addDays(thisWeek, -7)]: "Last week",
    [thisWeek]: "This week",
    [addDays(thisWeek, 7)]: "Next week",
  };
  const range = `${formatDate(week, "short")} to ${formatDate(addDays(week, 6), "short")}`;
  return (
    <nav aria-label="Week" className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className="size-11" aria-label="Previous week" onClick={() => onChange(addDays(week, -7))}>
        <ChevronLeft aria-hidden />
      </Button>
      <p className="min-w-36 text-center leading-tight" aria-live="polite">
        <span className="block font-semibold">{names[week] ?? "Week"}</span>
        <span className="block text-sm text-muted-foreground">{range}</span>
      </p>
      <Button variant="ghost" size="icon" className="size-11" aria-label="Next week" onClick={() => onChange(addDays(week, 7))}>
        <ChevronRight aria-hidden />
      </Button>
      {week !== thisWeek && (
        <Button variant="ghost" className="h-11" onClick={() => onChange(thisWeek)}>
          Today
        </Button>
      )}
    </nav>
  );
}
