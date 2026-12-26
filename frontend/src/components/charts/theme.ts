/** Props to spread on Recharts parts: <XAxis {...chartTheme.axis} />, <CartesianGrid {...chartTheme.grid} />, <Tooltip {...chartTheme.tooltip} />. */
export const chartTheme = {
  axis: {
    stroke: "var(--border)",
    tick: { fill: "var(--muted-foreground)", fontSize: 13 },
    tickLine: false,
    axisLine: { stroke: "var(--border)" },
  },
  grid: { stroke: "var(--border)", vertical: false },
  tooltip: {
    cursor: { fill: "var(--raised)", stroke: "var(--border)" },
    contentStyle: {
      background: "var(--raised)",
      border: "1px solid var(--border)",
      borderRadius: 10,
      color: "var(--foreground)",
      fontSize: 14,
    },
    labelStyle: { color: "var(--foreground)", fontWeight: 600 },
    itemStyle: { color: "var(--foreground)" },
  },
};

/** The plate colour of a month (1-5). */
export function phaseColor(phase: number): string {
  return `var(--plate-${phase})`;
}
