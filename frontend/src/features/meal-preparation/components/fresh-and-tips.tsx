import type { PrepPlan } from "@/types/api";
import { formatDate } from "@/utils/format";

import { prepText } from "../messages";

/** Fresh foods arrive per food; a cook thinks per day. */
function byDay(fresh: PrepPlan["fresh"]): [string, string[]][] {
  const days = new Map<string, string[]>();
  for (const { food, days: dates } of fresh) {
    for (const date of dates) days.set(date, [...(days.get(date) ?? []), food]);
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b));
}

export function FreshAndTips({ plan }: { plan: PrepPlan }) {
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      {plan.fresh.length > 0 && (
        <section aria-labelledby="fresh-title">
          <h2 id="fresh-title" className="text-2xl">
            {prepText.fresh.title}
          </h2>
          <p className="mt-2 text-muted-foreground">{prepText.fresh.body}</p>
          <dl className="mt-3 divide-y divide-border">
            {byDay(plan.fresh).map(([date, foods]) => (
              <div key={date} className="grid grid-cols-[6.5rem_1fr] gap-3 py-3 text-lg">
                <dt className="font-semibold">{formatDate(date, "weekday")}</dt>
                <dd>{foods.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {plan.storage_tips.length > 0 && (
        <section aria-labelledby="tips-title">
          <h2 id="tips-title" className="text-2xl">
            {prepText.fresh.tips}
          </h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-lg leading-snug">
            {plan.storage_tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
