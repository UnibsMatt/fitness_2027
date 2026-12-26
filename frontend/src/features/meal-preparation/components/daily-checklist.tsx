import { DoneCheck } from "@/features/nutrition/components/done-check";
import { useMealPlan } from "@/features/nutrition/hooks";
import type { PrepPlan } from "@/types/api";
import { formatDate, SLOT_LABELS, todayIso } from "@/utils/format";

type DailyMeal = PrepPlan["daily"][number]["meals"][number];

const STATUS: Record<DailyMeal["status"], string> = {
  ready: "Ready, just serve",
  finish: "Finish on the day",
  fresh: "Make it fresh",
};

/** What is left to do each day. Ticking a meal here is the same as marking it done on the plan. */
export function DailyChecklist({ daily, week }: { daily: PrepPlan["daily"]; week: string }) {
  const plan = useMealPlan(week);
  const today = todayIso();
  const planned = plan.data?.days.flatMap((day) => day.meals) ?? [];
  if (daily.length === 0) return null;
  return (
    <section aria-labelledby="daily-title">
      <h2 id="daily-title" className="text-2xl">
        Through the week
      </h2>
      <div className="mt-3">
        {daily.map((day, index) => (
          <details
            key={day.date}
            open={day.date === today || (index === 0 && !daily.some((entry) => entry.date === today))}
            className="border-b border-border"
          >
            <summary className="min-h-14 py-3.5 text-lg font-semibold">
              {formatDate(day.date, "long")}
              {day.date === today && ", today"}
            </summary>
            <ul className="divide-y divide-border pb-3">
              {day.meals.map((entry) => {
                const meal = planned.find((item) => item.date === day.date && item.slot === entry.slot);
                return (
                  <li key={entry.slot} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-lg leading-snug font-medium">{entry.title}</p>
                      <p className="text-muted-foreground">
                        {SLOT_LABELS[entry.slot]}. {STATUS[entry.status]}
                      </p>
                      {entry.note && <p>{entry.note}</p>}
                    </div>
                    {meal?.recipe && <DoneCheck meal={meal} />}
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </div>
    </section>
  );
}
