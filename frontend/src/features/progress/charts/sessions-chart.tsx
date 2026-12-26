import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartFrame, chartTheme, phaseColor } from "@/components/charts/chart";
import type { ProgressOverview } from "@/types/api";
import { PhaseLegend } from "./phase-legend";

/** Workouts per week, in the colour of their month, on top of what was planned. */
export function SessionsChart({ weeks }: { weeks: ProgressOverview["weeks"] }) {
  const data = weeks.map((week) => ({ ...week, open: Math.max(week.planned - week.completed, 0) }));
  return (
    <ChartFrame
      title="Workouts per week"
      description="Coloured is done, grey is the rest of the plan."
      table={{
        columns: ["Week", "Done", "Planned"],
        rows: weeks.map((week) => [week.number, week.completed, week.planned]),
      }}
    >
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: -28 }} accessibilityLayer>
            <CartesianGrid {...chartTheme.grid} />
            <XAxis {...chartTheme.axis} dataKey="number" interval="preserveStartEnd" minTickGap={8} />
            <YAxis {...chartTheme.axis} allowDecimals={false} axisLine={false} />
            <Tooltip {...chartTheme.tooltip} labelFormatter={(week) => `Week ${String(week)}`} />
            <Bar
              dataKey="completed"
              name="Done"
              stackId="week"
              maxBarSize={24}
              isAnimationActive={false}
              shape={({ payload, ...bar }) => (
                <Rectangle {...bar} fill={phaseColor(payload.phase)} stroke="var(--card)" strokeWidth={1} />
              )}
            />
            <Bar
              dataKey="open"
              name="Not done yet"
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
