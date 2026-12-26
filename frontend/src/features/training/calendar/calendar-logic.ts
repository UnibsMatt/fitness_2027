import type { Challenge, ChallengeWeek, WorkoutSummary } from "@/types/api";
import { addDays } from "@/utils/format";

export type DayState = "rest" | "completed" | "not_done" | "in_progress" | "today" | "planned";

export interface CalendarDay {
  date: string;
  isToday: boolean;
  state: DayState;
  workout: WorkoutSummary | null;
}
export interface CalendarWeek {
  number: number;
  phase: number;
  isDeload: boolean;
  startsOn: string;
  endsOn: string;
  days: CalendarDay[];
  planned: number;
  completed: number;
}

export const DAY_STATE_LABELS: Record<DayState, string> = {
  rest: "Rest day",
  completed: "Completed",
  not_done: "Not done",
  in_progress: "In progress",
  today: "Today's workout",
  planned: "Planned",
};

function dayState(workout: WorkoutSummary | null, today: string): DayState {
  if (!workout) return "rest";
  if (workout.status === "completed") return "completed";
  if (workout.status === "started") return "in_progress";
  if (workout.status === "missed" || workout.scheduled_on < today) return "not_done";
  return workout.scheduled_on === today ? "today" : "planned";
}

function buildWeek(week: ChallengeWeek, byDate: Map<string, WorkoutSummary>, today: string): CalendarWeek {
  const days = Array.from({ length: 7 }, (_, index): CalendarDay => {
    const date = addDays(week.starts_on, index);
    const workout = byDate.get(date) ?? null;
    return { date, workout, isToday: date === today, state: dayState(workout, today) };
  });
  const workouts = days.filter((day) => day.workout);
  return {
    number: week.number,
    phase: week.phase,
    isDeload: week.is_deload,
    startsOn: week.starts_on,
    endsOn: week.ends_on,
    days,
    planned: workouts.length,
    completed: workouts.filter((day) => day.state === "completed").length,
  };
}

export function buildWeeks(challenge: Challenge, workouts: WorkoutSummary[], today: string): CalendarWeek[] {
  const byDate = new Map(workouts.map((workout) => [workout.scheduled_on, workout]));
  return challenge.weeks.map((week) => buildWeek(week, byDate, today));
}

/** Whole percent, or null when nothing was planned. */
export const completionPercent = ({ planned, completed }: { planned: number; completed: number }) =>
  planned === 0 ? null : Math.round((completed / planned) * 100);

/** The week that holds today, or the nearest end of the challenge. */
export function currentWeekNumber(weeks: CalendarWeek[], today: string): number {
  const current = weeks.find((week) => today >= week.startsOn && today <= week.endsOn);
  if (current) return current.number;
  const first = weeks[0];
  return first && today < first.startsOn ? first.number : (weeks.at(-1)?.number ?? 1);
}

export function upcomingWorkouts(weeks: CalendarWeek[], today: string, count: number): WorkoutSummary[] {
  return weeks
    .flatMap((week) => week.days)
    .filter((day) => day.date > today && day.state === "planned")
    .slice(0, count)
    .flatMap((day) => day.workout ?? []);
}

/** Free days of the same week, from today on. Completed and started workouts stay where they are. */
export function moveOptions(week: CalendarWeek, workout: WorkoutSummary, today: string): string[] {
  if (workout.status === "completed" || workout.status === "started") return [];
  return week.days.filter((day) => !day.workout && day.date >= today).map((day) => day.date);
}
