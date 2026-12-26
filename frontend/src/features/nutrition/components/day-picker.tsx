import type { MealPlanDay } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate, todayIso } from "@/utils/format";

import { nutritionText } from "../messages";
import { TrainingMark } from "./training-mark";

interface DayPickerProps {
  days: MealPlanDay[];
  selected: string;
  onSelect: (date: string) => void;
}

export function DayPicker({ days, selected, onSelect }: DayPickerProps) {
  const today = todayIso();
  return (
    <div role="group" aria-label={nutritionText.dayPicker.label} className="grid grid-cols-7 gap-0.5">
      {days.map((day) => {
        const active = day.date === selected;
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={active}
            aria-current={day.date === today ? "date" : undefined}
            aria-label={
              day.is_training_day
                ? nutritionText.dayPicker.trainingDay(formatDate(day.date, "long"))
                : formatDate(day.date, "long")
            }
            onClick={() => onSelect(day.date)}
            className="flex min-h-20 flex-col items-center gap-1 rounded-control pt-1 text-sm"
          >
            <span className="text-muted-foreground">{formatDate(day.date, "weekday").slice(0, 3)}</span>
            <span
              className={cn(
                "grid size-10 place-items-center rounded-full border-2 border-border font-semibold tabular-nums transition-colors",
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
