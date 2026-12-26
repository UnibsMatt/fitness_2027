import { api } from "@/services/client";
import type { Challenge, Exercise, Workout, WorkoutLogInput, WorkoutSummary } from "@/types/api";

export type ExerciseDetail = Exercise & { alternatives: Exercise[] };
export type SwapScope = "this" | "remaining";
export interface SetInput {
  exerciseId: string; // the workout exercise, not the catalogue one
  setNumber: number;
  amount: number;
  weight_kg: number | null;
}
export interface ExerciseFilters {
  q: string;
  pattern: string;
  available: boolean;
}

export const getChallenge = () => api.get<Challenge | null>("/challenges/current");

export const getCalendar = (start: string, end: string) =>
  api.get<WorkoutSummary[]>("/training/calendar", { start, end });

export const getExercises = ({ q, pattern, available }: ExerciseFilters) =>
  api.get<Exercise[]>("/exercises", {
    q: q || undefined,
    pattern: pattern || undefined,
    available: available || undefined,
  });

export const getExercise = (id: string) => api.get<ExerciseDetail>(`/exercises/${id}`);

export const getWorkout = (id: string) => api.get<Workout>(`/workouts/${id}`);

export const startWorkout = (id: string) => api.post<Workout>(`/workouts/${id}/start`);

export const saveSet = (workoutId: string, { exerciseId, setNumber, amount, weight_kg }: SetInput) =>
  api.put<Workout>(`/workouts/${workoutId}/exercises/${exerciseId}/sets/${setNumber}`, { amount, weight_kg });

export const deleteSet = (workoutId: string, exerciseId: string, setNumber: number) =>
  api.delete<Workout>(`/workouts/${workoutId}/exercises/${exerciseId}/sets/${setNumber}`);

export const getAlternatives = (workoutId: string, exerciseId: string) =>
  api.get<Exercise[]>(`/workouts/${workoutId}/exercises/${exerciseId}/alternatives`);

export const swapExercise = (workoutId: string, exerciseId: string, replacementId: string, scope: SwapScope) =>
  api.put<Workout>(`/workouts/${workoutId}/exercises/${exerciseId}`, {
    exercise_id: replacementId,
    apply_to: scope,
  });

export const completeWorkout = (id: string, log: WorkoutLogInput) =>
  api.post<Workout>(`/workouts/${id}/complete`, log);

export const rescheduleWorkout = (id: string, scheduledOn: string) =>
  api.patch<Workout>(`/workouts/${id}/schedule`, { scheduled_on: scheduledOn });
