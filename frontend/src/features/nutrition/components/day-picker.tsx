import type { MealPlanDay } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate, todayIso } from "@/utils/format";

import { TrainingMark } from "./training-mark";

interface DayPickerProps {
  days: MealPlanDay[];
  selected: string;
  onSelect: (date: string) => void;
}

export function DayPicker({ days, selected, onSelect }: DayPickerProps) {
  const today = todayIso();
  return (
    <div role="group" aria-label="Day" className="grid grid-cols-7 gap-0.5">
      {days.map((day) => {
        const active = day.date === selected;
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={active}
            aria-current={day.date === today ? "date" : undefined}
            aria-label={`${formatDate(day.date, "long")}${day.is_training_day ? ", training day" : ""}`}
            onClick={() => onSelect(day.date)}
            className="flex min-h-20 flex-col items-center gap-1 rounded-[10px] pt-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-muted-foreground">{formatDate(day.date, "weekday").slice(0, 3)}</span>
            <span
              className={cn(
                "grid size-10 place-items-center rounded-full border-2 border-border font-semibold tabular-nums transition-colors motion-reduce:transition-none",
                day.date === today && "border-foreground",
                active && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {Number(day.date.slice(8))}
            </span>
            {day.is_training_day && <TrainingMark className="size-3" />}
          </button>
        );
      })}
    </div>
  );
}
