import { formatNumber } from "@/i18n";
import type { Exercise, Workout, WorkoutExercise, WorkoutSet } from "@/types/api";
import type { SetInput } from "../api";
import { trainingText } from "../messages";

const t = trainingText.amount;
/** Timed work this long, such as a cardio block, is read in minutes. */
const LONG_SECONDS = 120;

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

const isLong = (amount: number, unit: Exercise["unit"]) => unit === "seconds" && amount >= LONG_SECONDS;

export const inMinutes = ({ exercise, target_min }: WorkoutExercise) => isLong(target_min, exercise.unit);

/** "31 min", "30 min 30 s" */
function durationText(seconds: number): string {
  const rest = seconds % 60;
  const minutes = `${Math.floor(seconds / 60)} min`;
  return rest ? `${minutes} ${rest} s` : minutes;
}

/** "12 reps", "45 seconds", "31 min" */
export function amountText(amount: number, unit: Exercise["unit"]): string {
  if (isLong(amount, unit)) return durationText(amount);
  return unit === "seconds" ? t.seconds(amount) : t.reps(amount);
}

/** "8-12 reps", "30 seconds", "31 min" */
export function targetText(entry: WorkoutExercise): string {
  const minutes = inMinutes(entry);
  const [low, high] = [entry.target_min, entry.target_max].map((value) => formatNumber(minutes ? value / 60 : value));
  const range = low === high ? `${low}` : `${low}\u2013${high}`;
  if (minutes) return `${range} min`;
  return entry.exercise.unit === "seconds" ? t.targetSeconds(range) : t.targetReps(range);
}

/** "10 × 20 kg", "12 reps", "30 s", "31 min" */
export function setText({ amount, weight_kg }: Pick<WorkoutSet, "amount" | "weight_kg">, unit: Exercise["unit"]): string {
  const timed = unit === "seconds";
  const count = isLong(amount, unit) ? durationText(amount) : timed ? `${amount} s` : formatNumber(amount);
  if (weight_kg !== null) return `${count} × ${formatNumber(weight_kg)} kg`;
  return timed ? count : t.reps(amount);
}

/** Minutes since the start, or the plan's estimate if the workout was left open for hours. */
export function sessionMinutes(workout: Workout, now: number): number {
  const minutes = workout.started_at ? Math.round((now - Date.parse(workout.started_at)) / 60_000) : NaN;
  return minutes >= 1 && minutes <= 240 ? minutes : Math.max(1, workout.estimated_minutes);
}
