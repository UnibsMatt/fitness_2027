import type { ReviewMetrics } from "@/types/api";
import { percent } from "../chart-data";

const outOfFive = (value: number | null) => (value === null ? null : `${Number(value.toFixed(1))} of 5`);

/** The week as a short list of facts. Things nobody logged are left out rather than shown as zero. */
export function WeekNumbers({ metrics }: { metrics: ReviewMetrics }) {
  const facts: [string, string | null][] = [
    ["Workouts done", `${metrics.completed} of ${metrics.planned}`],
    ["Not done", metrics.missed > 0 ? String(metrics.missed) : null],
    ["Sets logged", percent(metrics.set_completion)],
    ["Weight moved", metrics.volume_kg > 0 ? `${Math.round(metrics.volume_kg).toLocaleString("en-GB")} kg` : null],
    ["Average effort", outOfFive(metrics.avg_effort)],
    ["Average energy", outOfFive(metrics.avg_energy)],
    ["Average recovery", outOfFive(metrics.avg_recovery)],
    ["Average sleep", metrics.avg_sleep === null ? null : `${Number(metrics.avg_sleep.toFixed(1))} hours`],
    ["Meals followed", percent(metrics.meal_adherence)],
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
