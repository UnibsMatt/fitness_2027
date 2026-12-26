import type { ChallengeWeek, TrainingPrintWeek, WorkoutExercise } from "@/types/api";
import { addDays } from "@/utils/format";

export const TOTAL_WEEKS = 20;
export const SPANS = [1, 4, 20] as const;
export type Span = (typeof SPANS)[number];

export const clampWeek = (week: number) => Math.min(Math.max(week, 1), TOTAL_WEEKS);

/** The first week to print: the chosen one, the start of its month (phase), or week 1 for everything. */
export function firstWeek(week: number, span: Span, weeks: ChallengeWeek[]): number {
  if (span === 1) return week;
  if (span === TOTAL_WEEKS) return 1;
  const phase = weeks.find((item) => item.number === week)?.phase;
  return weeks.find((item) => item.phase === phase)?.number ?? week;
}

export function daysOfWeek({ week, workouts }: TrainingPrintWeek) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(week.starts_on, index);
    return { date, workouts: workouts.filter((workout) => workout.scheduled_on === date) };
  });
}

/** The entries that carry technique notes: the first time each exercise appears in the week. */
export function firstAppearances({ workouts }: TrainingPrintWeek): Set<WorkoutExercise> {
  const seen = new Set<string>();
  const first = new Set<WorkoutExercise>();
  for (const workout of [...workouts].sort((a, b) => a.scheduled_on.localeCompare(b.scheduled_on))) {
    for (const entry of workout.exercises) {
      if (!seen.has(entry.exercise.id)) first.add(entry);
      seen.add(entry.exercise.id);
    }
  }
  return first;
}
