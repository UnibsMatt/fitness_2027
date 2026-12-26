import { recipeLang } from "@/features/recipes/english-only";
import { formatDate, SLOT_LABELS } from "@/utils/format";

import { bookText } from "../messages";
import type { Day, Entry } from "../week-entries";

const text = bookText.week;

function Title({ entry: { meal, recipe } }: { entry: Entry }) {
  if (!meal.recipe) return <>{text.nothingShort}</>;
  if (!recipe) return <strong>{text.missingShort}</strong>;
  return <span lang={recipeLang(meal.recipe.source)}>{meal.recipe.title}</span>;
}

const dayName = (date: string) => `${formatDate(date, "weekday")} ${formatDate(date)}`;

/** Seven days by five meals: a table on paper and wide screens, a list on a phone. */
export function Overview({ days }: { days: Day[] }) {
  return (
    <div className="mb-8 break-inside-avoid">
      <table className="hidden w-full table-fixed border-collapse text-sm md:table print:table">
        <caption className="mb-2 text-left font-semibold">{text.overview}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[12%] border p-1.5 text-left">
              {text.day}
            </th>
            {days[0]?.entries.map(({ meal }) => (
              <th key={meal.slot} scope="col" className="border p-1.5 text-left wrap-break-word hyphens-auto">
                {SLOT_LABELS[meal.slot]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map(({ day, entries }) => (
            <tr key={day.date} className="break-inside-avoid">
              <th scope="row" className="border p-1.5 text-left align-top first-letter:uppercase">
                {dayName(day.date)}
              </th>
              {entries.map((entry) => (
                <td key={entry.meal.id} className="border p-1.5 align-top wrap-break-word hyphens-auto">
                  <Title entry={entry} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="grid gap-3 md:hidden print:hidden">
        {days.map(({ day, entries }) => (
          <li key={day.date} className="wrap-break-word">
            <p className="font-semibold first-letter:uppercase">{dayName(day.date)}</p>
            <ul>
              {entries.map((entry) => (
                <li key={entry.meal.id}>
                  <span className="text-muted-foreground">{SLOT_LABELS[entry.meal.slot]}: </span>
                  <Title entry={entry} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
