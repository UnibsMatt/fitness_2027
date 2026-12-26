import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { addDays, formatDate, mondayOf, todayIso } from "@/utils/format";

import { nutritionText } from "../messages";

interface WeekNavProps {
  week: string;
  onChange: (week: string) => void;
}

export function WeekNav({ week, onChange }: WeekNavProps) {
  const text = nutritionText.weekNav;
  const thisWeek = mondayOf(todayIso());
  const names: Record<string, string> = {
    [addDays(thisWeek, -7)]: text.last,
    [thisWeek]: text.current,
    [addDays(thisWeek, 7)]: text.next,
  };
  const range = text.range(formatDate(week, "short"), formatDate(addDays(week, 6), "short"));
  return (
    <nav aria-label={text.label} className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label={text.previousButton} onClick={() => onChange(addDays(week, -7))}>
        <ChevronLeft aria-hidden />
      </Button>
      <p className="min-w-36 text-center leading-tight" aria-live="polite">
        <span className="block font-semibold">{names[week] ?? text.week}</span>
        <span className="block text-sm text-muted-foreground">{range}</span>
      </p>
      <Button variant="ghost" size="icon" aria-label={text.nextButton} onClick={() => onChange(addDays(week, 7))}>
        <ChevronRight aria-hidden />
      </Button>
      {week !== thisWeek && (
        <Button variant="ghost" onClick={() => onChange(thisWeek)}>
          {text.today}
        </Button>
      )}
    </nav>
  );
}
