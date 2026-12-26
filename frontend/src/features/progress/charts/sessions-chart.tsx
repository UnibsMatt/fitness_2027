import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartFrame, chartTheme, phaseColor } from "@/components/charts/chart";
import type { ProgressOverview } from "@/types/api";
import { PhaseLegend } from "./phase-legend";
import { progressText } from "../messages";

const t = progressText.chart;

/** Workouts per week, in the colour of their month, on top of what was planned. */
export function SessionsChart({ weeks }: { weeks: ProgressOverview["weeks"] }) {
  const data = weeks.map((week) => ({ ...week, open: Math.max(week.planned - week.completed, 0) }));
  return (
    <ChartFrame
      title={t.perWeek}
      description={t.perWeekNote}
      table={{
        columns: [t.week, t.done, t.planned],
        rows: weeks.map((week) => [week.number, week.completed, week.planned]),
      }}
    >
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: -28 }} accessibilityLayer>
            <CartesianGrid {...chartTheme.grid} />
            <XAxis {...chartTheme.axis} dataKey="number" interval="preserveStartEnd" minTickGap={8} />
            <YAxis {...chartTheme.axis} allowDecimals={false} axisLine={false} />
            <Tooltip {...chartTheme.tooltip} labelFormatter={(week) => t.weekName(String(week))} />
            <Bar
              dataKey="completed"
              name={t.done}
              stackId="week"
              maxBarSize={24}
              isAnimationActive={false}
              shape={({ payload, ...bar }) => (
                <Rectangle {...bar} fill={phaseColor(payload.phase)} stroke="var(--card)" strokeWidth={1} />
              )}
            />
            <Bar
              dataKey="open"
              name={t.notYet}
              stackId="week"
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              fill="var(--border)"
              stroke="var(--card)"
              strokeWidth={1}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <PhaseLegend phases={[...new Set(weeks.map((week) => week.phase))]} />
    </ChartFrame>
  );
}
