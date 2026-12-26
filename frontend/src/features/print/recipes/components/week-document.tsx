import { addDays, formatDate } from "@/utils/format";
import type { RecipesPrintWeek } from "@/types/api";

import { PrintDay, PrintWeek } from "../../print-page";
import { dayAndMonth } from "../dates";
import { bookText } from "../messages";
import { weekEntries } from "../week-entries";
import { MealBlock } from "./meal-block";
import { Overview } from "./overview";

const text = bookText.week;

export function WeekDocument({ week }: { week: RecipesPrintWeek }) {
  const { week_start: start, servings, notes } = week.plan;
  const days = weekEntries(week);
  return (
    <PrintWeek
      title={text.title(dayAndMonth(start))}
      detail={
        <>
          <p>
            {text.range(formatDate(start), formatDate(addDays(start, 6)))}. {text.servings(servings)}
          </p>
          <p>{servings > 1 ? text.amountsMany(servings) : text.amountsOne}</p>
        </>
      }
    >
      {notes.length > 0 && (
        <ul className="mb-5 grid gap-1 text-sm">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      <Overview days={days} />
      {days.map(({ day, entries }) => (
        <PrintDay key={day.date} title={formatDate(day.date, "long")} detail={day.is_training_day ? text.training : undefined}>
          {entries.map((entry) => (
            <MealBlock key={entry.meal.id} entry={entry} />
          ))}
        </PrintDay>
      ))}
    </PrintWeek>
  );
}
