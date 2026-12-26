import { formatNumber } from "@/i18n";
import type { ReviewMetrics } from "@/types/api";
import { percent } from "../chart-data";
import { progressText } from "../messages";

const t = progressText.numbers;
const outOfFive = (value: number | null) => (value === null ? null : progressText.report.score(value));

/** The week as a short list of facts. Things nobody logged are left out rather than shown as zero. */
export function WeekNumbers({ metrics }: { metrics: ReviewMetrics }) {
  const facts: [string, string | null][] = [
    [t.done, t.outOf(metrics.completed, metrics.planned)],
    [t.missed, metrics.missed > 0 ? String(metrics.missed) : null],
    [t.sets, percent(metrics.set_completion)],
    [t.volume, metrics.volume_kg > 0 ? `${formatNumber(metrics.volume_kg, 0)} kg` : null],
    [t.effort, outOfFive(metrics.avg_effort)],
    [t.energy, outOfFive(metrics.avg_energy)],
    [t.recovery, outOfFive(metrics.avg_recovery)],
    [t.sleep, metrics.avg_sleep === null ? null : t.hours(metrics.avg_sleep)],
    [t.meals, percent(metrics.meal_adherence)],
  ];
  return (
    <dl className="divide-y rounded-card border bg-card px-4">
      {facts.map(([label, value]) =>
        value === null ? null : (
          <div key={label} className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ),
      )}
    </dl>
  );
}
