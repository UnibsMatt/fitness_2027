import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartFrame, chartTheme } from "@/components/charts/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ExerciseHistory } from "@/types/api";
import { formatDate } from "@/utils/format";
import { historyPoints, type HistoryMetric } from "../chart-data";

const dayOf = (time: number) => new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Best set per session. Weight and reps never share a chart: they are different scales. */
export function ExerciseChart({ history }: { history: ExerciseHistory }) {
  const { exercise, sessions } = history;
  const hasWeight = sessions.some((session) => session.best_weight_kg !== null);
  const [choice, setChoice] = useState<HistoryMetric>("weight");
  const metric = hasWeight ? choice : "amount";
  const unit = metric === "weight" ? "kg" : exercise.unit;
  const amountLabel = exercise.unit === "seconds" ? "Seconds" : "Reps";
  const points = historyPoints(sessions, metric);

  return (
    <ChartFrame
      title={exercise.name}
      description={`Your ${metric === "weight" ? "heaviest logged weight" : `most ${exercise.unit} in one set`}, session by session.`}
      table={{
        columns: ["Day", "Week", "Weight (kg)", amountLabel],
        rows: sessions.map((session) => [
          formatDate(session.date, "short"),
          session.week_number,
          session.best_weight_kg ?? "No weight",
          session.best_amount,
        ]),
      }}
    >
      {hasWeight && (
        <Tabs value={metric} onValueChange={(next) => setChoice(next === "amount" ? "amount" : "weight")}>
          <TabsList aria-label="Measure" className="mb-3 w-fit">
            <TabsTrigger value="weight">Weight</TabsTrigger>
            <TabsTrigger value="amount">{amountLabel}</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: -16 }} accessibilityLayer>
            <CartesianGrid {...chartTheme.grid} />
            <XAxis
              {...chartTheme.axis}
              dataKey="time"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              padding={{ left: 12, right: 12 }}
              minTickGap={36}
              tickFormatter={dayOf}
            />
            <YAxis
              {...chartTheme.axis}
              axisLine={false}
              domain={[(low: number) => Math.max(0, Math.floor(low - 2)), (high: number) => Math.ceil(high + 2)]}
              allowDecimals={false}
            />
            <Tooltip
              {...chartTheme.tooltip}
              labelFormatter={(time) => dayOf(Number(time))}
              formatter={(value) => [`${String(value)} ${unit}`, "Best set"]}
            />
            <Line
              dataKey="value"
              stroke="var(--phase)"
              strokeWidth={2}
              connectNulls={false}
              isAnimationActive={false}
              dot={{ r: 4, fill: "var(--phase)", stroke: "var(--card)", strokeWidth: 2 }}
              activeDot={{ r: 6, fill: "var(--phase)", stroke: "var(--card)", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartFrame>
  );
}
