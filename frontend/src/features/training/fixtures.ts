import type { Challenge, ChallengeWeek, Exercise, Workout, WorkoutExercise, WorkoutSummary } from "@/types/api";
import { addDays } from "@/utils/format";

/** Sample data for the tests of features/training, progress and challenges. */
export const makeExercise = (changes: Partial<Exercise> = {}): Exercise => ({
  id: "ex-1", key: "goblet_squat", name: "Goblet squat", pattern: "squat", muscles: ["quads"], equipment: ["dumbbells"],
  level: 1, load_kind: "dumbbell", unit: "reps", description: "A squat with a weight at the chest.",
  technique: ["Hold the weight close."], caution: "Keep your heels down.", available: true, ...changes,
});

export const makeEntry = (changes: Partial<WorkoutExercise> = {}): WorkoutExercise => ({
  id: "we-1", position: 1, exercise: makeExercise(), target_sets: 2, target_min: 8, target_max: 12, rest_seconds: 90,
  suggested_weight_kg: 12, suggestion: "Pick a load you could lift 4 more times.", previous: null, sets: [], ...changes,
});

export const makeSummary = (changes: Partial<WorkoutSummary> = {}): WorkoutSummary => ({
  id: "w-1", title: "Full body A", scheduled_on: "2027-01-04", status: "planned", week_number: 1, phase: 1,
  is_deload: false, exercise_count: 2, set_count: 4, completed_sets: 0, estimated_minutes: 45, ...changes,
});

export const makeWorkout = (changes: Partial<Workout> = {}): Workout => ({
  ...makeSummary({ status: "started" }),
  started_at: new Date(Date.now() - 30 * 60_000).toISOString(),
  completed_at: null,
  exercises: [
    makeEntry(),
    makeEntry({
      id: "we-2", position: 2, suggested_weight_kg: null,
      exercise: makeExercise({ id: "ex-2", name: "Reverse lunge", load_kind: "bodyweight" }),
    }),
  ],
  log: null,
  notices: [],
  ...changes,
});

const START = "2027-01-04"; // a Monday

export const makeWeek = (number: number, changes: Partial<ChallengeWeek> = {}): ChallengeWeek => ({
  number, phase: Math.ceil(number / 4), starts_on: addDays(START, (number - 1) * 7), ends_on: addDays(START, number * 7 - 1),
  is_deload: number % 4 === 0, status: number === 1 ? "current" : "upcoming", planned: 3, completed: 0, adaptation: null,
  adaptation_reasons: [], ...changes,
});

export const makeChallenge = (changes: Partial<Challenge> = {}): Challenge => ({
  id: "c-1", status: "active", start_date: START, end_date: addDays(START, 139), current_week: 1, split_name: "Full body",
  days_per_week: 3,
  phases: ["Foundation", "Consistency", "Development", "Progression", "Consolidation"].map((name, index) => ({
    number: index + 1, name, summary: `${name} summary`, goals: [`${name} goal`],
  })),
  weeks: Array.from({ length: 20 }, (_, index) => makeWeek(index + 1)), notices: [], ...changes,
});
