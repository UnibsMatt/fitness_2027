import type { Exercise, Workout, WorkoutExercise, WorkoutSet } from "@/types/api";
import type { SetInput } from "../api";

function changeSets(workout: Workout, exerciseId: string, change: (sets: WorkoutSet[]) => WorkoutSet[]): Workout {
  const exercises = workout.exercises.map((entry) =>
    entry.id === exerciseId ? { ...entry, sets: change(entry.sets) } : entry,
  );
  return { ...workout, exercises, completed_sets: exercises.reduce((sum, entry) => sum + entry.sets.length, 0) };
}

export function withSet(workout: Workout, { exerciseId, setNumber, amount, weight_kg }: SetInput): Workout {
  return changeSets(workout, exerciseId, (sets) =>
    [...sets.filter((set) => set.set_number !== setNumber), { set_number: setNumber, amount, weight_kg }].sort(
      (a, b) => a.set_number - b.set_number,
    ),
  );
}

export function withoutSet(workout: Workout, input: { exerciseId: string; setNumber: number }): Workout {
  return changeSets(workout, input.exerciseId, (sets) => sets.filter((set) => set.set_number !== input.setNumber));
}

/** The first set still open, or null when all are logged. A deleted set leaves a gap that is filled first. */
export function nextSetNumber({ sets, target_sets }: WorkoutExercise): number | null {
  const logged = new Set(sets.map((set) => set.set_number));
  for (let number = 1; number <= target_sets; number++) if (!logged.has(number)) return number;
  return null;
}

/** The exercise to show: the first unfinished one from `from` onwards, then any earlier one. */
export function nextOpenIndex(exercises: WorkoutExercise[], from = 0): number | null {
  const order = [...exercises.keys()].slice(from).concat([...exercises.keys()].slice(0, from));
  return order.find((index) => nextSetNumber(exercises[index]!) !== null) ?? null;
}

/** Prefill from this session, then last time, then the plan. Never above what the plan asks for. */
export function startingValues(entry: WorkoutExercise, setNumber: number): { amount: number; weight_kg: number | null } {
  const latest = entry.sets.at(-1);
  const before = entry.previous?.sets.find((set) => set.set_number === setNumber) ?? entry.previous?.sets.at(-1);
  const amount = latest?.amount ?? before?.amount ?? entry.target_min;
  return {
    amount: Math.min(Math.max(amount, entry.target_min), entry.target_max),
    weight_kg: usesWeight(entry.exercise)
      ? (latest?.weight_kg ?? entry.suggested_weight_kg ?? before?.weight_kg ?? null)
      : null,
  };
}

export const usesWeight = (exercise: Exercise) => exercise.load_kind !== "bodyweight";

export const weightStep = (exercise: Exercise) =>
  exercise.load_kind === "barbell" || exercise.load_kind === "machine" ? 2.5 : 1;

export const amountStep = (exercise: Exercise) => (exercise.unit === "seconds" ? 5 : 1);

/** "8-12 reps", "30 seconds", "5-8 minutes" */
export function targetText({ target_min, target_max, exercise }: WorkoutExercise): string {
  const inMinutes = exercise.unit === "seconds" && target_min >= 120;
  const [low, high] = inMinutes ? [target_min / 60, target_max / 60] : [target_min, target_max];
  const range = low === high ? `${low}` : `${low}\u2013${high}`;
  return `${range} ${inMinutes ? "minutes" : exercise.unit}`;
}

/** "10 × 20 kg", "12 reps", "30 s" */
export function setText({ amount, weight_kg }: WorkoutSet, unit: Exercise["unit"]): string {
  const count = unit === "seconds" ? `${amount} s` : `${amount}`;
  if (weight_kg !== null) return `${count} × ${weight_kg} kg`;
  return unit === "seconds" ? count : `${count} reps`;
}

/** Minutes since the start, or the plan's estimate if the workout was left open for hours. */
export function sessionMinutes(workout: Workout, now: number): number {
  const minutes = workout.started_at ? Math.round((now - Date.parse(workout.started_at)) / 60_000) : NaN;
  return minutes >= 1 && minutes <= 240 ? minutes : Math.max(1, workout.estimated_minutes);
}
