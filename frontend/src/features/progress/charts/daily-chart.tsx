import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartFrame, chartTheme } from "@/components/charts/chart";
import { formatNumber } from "@/i18n";
import { formatDate } from "@/utils/format";
import { fillDays, isIsolated, type DayPoint } from "../chart-data";
import { progressText } from "../messages";

const t = progressText.chart;

interface DailyChartProps {
  title: string;
  description?: string;
  unit: string; // "h", "kg", "of 5"
  points: DayPoint[];
  from?: string;
  domain?: [number, number];
  ticks?: number[];
  color?: string;
}

/** One daily measure. Days without a log stay empty: the line never runs through them. */
export function DailyChart(props: DailyChartProps) {
  const { title, description, unit, points, from, domain, ticks, color = "var(--phase)" } = props;
  const days = fillDays(points, from);
  const logged = days.filter((day) => day.value !== null);
  return (
    <ChartFrame
      title={title}
      description={description}
      table={{ columns: [t.day, unit], rows: days.map((day) => [formatDate(day.date, "short"), day.value]) }}
    >
      {logged.length === 0 ? (
        <p className="grid h-48 place-items-center text-center text-muted-foreground">{t.nothingLogged}</p>
      ) : (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={days} margin={{ top: 8, right: 12, bottom: 0, left: -20 }} accessibilityLayer>
              <CartesianGrid {...chartTheme.grid} />
              <XAxis
                {...chartTheme.axis}
                dataKey="date"
                minTickGap={36}
                tickFormatter={(date: string) => formatDate(date, "short")}
              />
              <YAxis
                {...chartTheme.axis}
                axisLine={false}
                domain={domain ?? [(low: number) => Math.floor(low - 1), (high: number) => Math.ceil(high + 1)]}
                ticks={ticks}
                allowDecimals={false}
              />
              <Tooltip
                {...chartTheme.tooltip}
                labelFormatter={(date) => formatDate(String(date), "long")}
                formatter={(value) => [`${formatNumber(Number(value))} ${unit}`, title]}
              />
              <Line
                dataKey="value"
                name={title}
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                connectNulls={false}
                isAnimationActive={false}
                activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
                dot={({ cx, cy, index, key }) =>
                  isIsolated(days, index) ? <circle key={key} cx={cx} cy={cy} r={4} fill={color} /> : <g key={key} />
                }
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartFrame>
  );
}
