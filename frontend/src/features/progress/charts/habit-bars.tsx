import { ChartFrame } from "@/components/charts/chart";
import type { ProgressOverview } from "@/types/api";
import { percent } from "../chart-data";
import { progressText } from "../messages";

export function HabitBars({ habits }: { habits: ProgressOverview["habits"] }) {
  return (
    <ChartFrame
      title={progressText.chart.habits}
      description={progressText.chart.habitsNote}
      table={{ columns: [progressText.chart.habit, progressText.chart.rate], rows: habits.map((habit) => [habit.label, percent(habit.rate)]) }}
    >
      <dl className="space-y-4">
        {habits.map((habit) => (
          <div key={habit.key}>
            <div className="flex justify-between gap-4">
              <dt>{habit.label}</dt>
              <dd className="font-semibold tabular-nums">{percent(habit.rate)}</dd>
            </div>
            <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-raised">
              <div className="h-full rounded-full bg-phase" style={{ width: `${Math.min(habit.rate, 1) * 100}%` }} />
            </div>
          </div>
        ))}
      </dl>
    </ChartFrame>
  );
}
