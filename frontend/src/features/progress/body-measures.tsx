import type { ProgressOverview } from "@/types/api";
import { DailyChart } from "./charts/daily-chart";
import { progressText } from "./messages";

const t = progressText.body;

/** Optional and neutral: no goal, no direction, no judgement. Only rendered when the policy allows it. */
export function BodyMeasures({ body }: { body: ProgressOverview["body"] }) {
  if (body.length === 0) return null;
  return (
    <section aria-labelledby="body-measures" className="space-y-4">
      <div>
        <h2 id="body-measures" className="text-2xl">
          {t.title}
        </h2>
        <p className="mt-1 text-muted-foreground">{t.note}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <DailyChart
          title={t.weight}
          unit="kg"
          color="var(--muted-foreground)"
          points={body.map((day) => ({ date: day.date, value: day.weight_kg }))}
        />
        <DailyChart
          title={t.waist}
          unit="cm"
          color="var(--muted-foreground)"
          points={body.map((day) => ({ date: day.date, value: day.waist_cm }))}
        />
      </div>
    </section>
  );
}
