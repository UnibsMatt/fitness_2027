import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { ChartFrame, chartTheme } from "@/components/charts/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ExerciseHistory } from "@/types/api";
import { formatNumber, intlLocale } from "@/i18n";
import { formatDate } from "@/utils/format";
import { historyPoints, type HistoryMetric } from "../chart-data";
import { progressText } from "../messages";

const t = progressText.chart;
const dayOf = (time: number) => new Date(time).toLocaleDateString(intlLocale, { day: "numeric", month: "short" });

/** Best set per session. Weight and reps never share a chart: they are different scales. */
export function ExerciseChart({ history }: { history: ExerciseHistory }) {
  const { exercise, sessions } = history;
  const hasWeight = sessions.some((session) => session.best_weight_kg !== null);
  const [choice, setChoice] = useState<HistoryMetric>("weight");
  const metric = hasWeight ? choice : "amount";
  // A cardio block is logged in seconds and read in minutes.
  const minutes = exercise.unit === "seconds" && sessions.some((session) => session.best_amount >= 120);
  const amountUnit = minutes ? "minutes" : exercise.unit;
  const amountOf = (value: number) => (minutes ? Number((value / 60).toFixed(2)) : value);
  const unit = metric === "weight" ? "kg" : minutes ? "min" : progressText.units[exercise.unit];
  const amountLabel = t[amountUnit];
  const logged = historyPoints(sessions, metric);
  const points =
    metric === "weight"
      ? logged
      : logged.map((point) => ({ ...point, value: point.value === null ? null : amountOf(point.value) }));

  return (
    <ChartFrame
      title={exercise.name}
      description={metric === "weight" ? t.weightHistory : t[`${amountUnit}History`]}
      table={{
        columns: [t.day, t.week, t.weightColumn, amountLabel],
        rows: sessions.map((session) => [
          formatDate(session.date, "short"),
          session.week_number,
          session.best_weight_kg ?? t.noWeight,
          amountOf(session.best_amount),
        ]),
      }}
    >
      {hasWeight && (
        <Tabs value={metric} onValueChange={(next) => setChoice(next === "amount" ? "amount" : "weight")}>
          <TabsList aria-label={t.measure} className="mb-3 w-fit">
            <TabsTrigger value="weight">{t.weight}</TabsTrigger>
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
              formatter={(value) => [`${formatNumber(Number(value))} ${unit}`, t.bestSet]}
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
