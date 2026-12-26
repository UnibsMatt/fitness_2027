import type { ExerciseHistory } from "@/types/api";
import { addDays } from "@/utils/format";

export interface DayPoint {
  date: string;
  value: number | null;
}

/** One entry per calendar day, null where nothing was logged, so a chart leaves a gap instead of drawing a line. */
export function fillDays(points: DayPoint[], from?: string): DayPoint[] {
  const logged = points.filter((point) => point.value !== null).toSorted((a, b) => a.date.localeCompare(b.date));
  const first = from ?? logged[0]?.date;
  const last = logged.at(-1)?.date;
  if (!first || !last) return [];
  const byDate = new Map(logged.map((point) => [point.date, point.value]));
  const days: DayPoint[] = [];
  for (let date = first; date <= last; date = addDays(date, 1)) days.push({ date, value: byDate.get(date) ?? null });
  return days;
}

/** A point with no neighbours has no line to show it, so it needs a dot. */
export const isIsolated = (points: { value: number | null }[], index: number) =>
  points[index]?.value != null && points[index - 1]?.value == null && points[index + 1]?.value == null;

export type HistoryMetric = "weight" | "amount";
export interface HistoryPoint {
  time: number;
  date: string;
  value: number | null;
}

const LONGEST_GAP_MS = 15 * 24 * 60 * 60 * 1000;
const toTime = (date: string) => new Date(`${date}T12:00:00`).getTime();

/** Sessions on a real time axis. Breaks of more than two weeks interrupt the line. */
export function historyPoints(sessions: ExerciseHistory["sessions"], metric: HistoryMetric): HistoryPoint[] {
  const points = sessions
    .map((session) => ({
      time: toTime(session.date),
      date: session.date,
      value: metric === "weight" ? session.best_weight_kg : session.best_amount,
    }))
    .toSorted((a, b) => a.time - b.time);
  return points.flatMap((point, index) => {
    const before = points[index - 1];
    if (!before || point.time - before.time <= LONGEST_GAP_MS) return [point];
    return [{ time: (point.time + before.time) / 2, date: "", value: null }, point];
  });
}

export const percent = (ratio: number | null) => (ratio === null ? null : `${Math.round(ratio * 100)}%`);
