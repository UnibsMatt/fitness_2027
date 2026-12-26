import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { Workout, WorkoutLogInput } from "@/types/api";
import * as trainingApi from "./api";
import type { ExerciseFilters, SetInput, SwapScope } from "./api";
import { withSet, withoutSet } from "./workout/set-logic";
import { trainingText } from "./messages";

const showError = (error: Error) => toast.error(error.message);

/** Everything that counts workouts or sets. */
function refreshTotals(client: QueryClient) {
  for (const key of ["calendar", "dashboard", "challenge", "progress", "reviews"]) {
    void client.invalidateQueries({ queryKey: [key] });
  }
}

export const useChallenge = () => useQuery({ queryKey: ["challenge"], queryFn: trainingApi.getChallenge });

export const useCalendar = (range: { start: string; end: string } | null) =>
  useQuery({
    queryKey: ["calendar", range?.start, range?.end],
    queryFn: () => (range ? trainingApi.getCalendar(range.start, range.end) : []),
    enabled: range !== null,
  });

export const useExercises = (filters: ExerciseFilters) =>
  useQuery({
    queryKey: ["exercises", filters],
    queryFn: () => trainingApi.getExercises(filters),
    placeholderData: keepPreviousData,
  });

export const useExercise = (id: string) =>
  useQuery({ queryKey: ["exercises", id], queryFn: () => trainingApi.getExercise(id) });

export const useWorkout = (id: string) =>
  useQuery({ queryKey: ["workout", id], queryFn: () => trainingApi.getWorkout(id) });

export const useAlternatives = (workoutId: string, exerciseId: string, enabled: boolean) =>
  useQuery({
    queryKey: ["workout", workoutId, "alternatives", exerciseId],
    queryFn: () => trainingApi.getAlternatives(workoutId, exerciseId),
    enabled,
  });

/** Starts, completes or swaps: the server's answer replaces the workout. */
function useWorkoutMutation<Input>(id: string, mutationFn: (input: Input) => Promise<Workout>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (workout) => {
      client.setQueryData(["workout", id], workout);
      refreshTotals(client);
    },
    onError: showError,
  });
}

export const useStartWorkout = (id: string) => useWorkoutMutation<void>(id, () => trainingApi.startWorkout(id));

export const useCompleteWorkout = (id: string) =>
  useWorkoutMutation(id, (log: WorkoutLogInput) => trainingApi.completeWorkout(id, log));

export function useSwapExercise(id: string) {
  const client = useQueryClient();
  const mutation = useWorkoutMutation(
    id,
    (input: { exerciseId: string; replacementId: string; scope: SwapScope }) =>
      trainingApi.swapExercise(id, input.exerciseId, input.replacementId, input.scope),
  );
  return {
    ...mutation,
    swap: (input: { exerciseId: string; replacementId: string; scope: SwapScope }, onSuccess: () => void) =>
      mutation.mutate(input, {
        onSuccess: () => {
          // Later workouts may hold the new exercise too, and alternatives changed.
          void client.invalidateQueries({ queryKey: ["workout"] });
          onSuccess();
        },
      }),
  };
}

export function useReschedule() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, date }: { id: string; date: string }) => trainingApi.rescheduleWorkout(id, date),
    onSuccess: (workout) => {
      client.setQueryData(["workout", workout.id], workout);
      refreshTotals(client);
      void client.invalidateQueries({ queryKey: ["meal-plan"] }); // training days shape the meals
    },
    onError: showError,
  });
}

/**
 * Sets show up at once and are saved behind the scenes, one after the other: gyms often have poor reception.
 * A failed save goes back to the server's version and says so.
 */
function useSetMutation<Input>(
  id: string,
  mutationFn: (input: Input) => Promise<Workout>,
  apply: (workout: Workout, input: Input) => Workout,
) {
  const client = useQueryClient();
  const queryKey = ["workout", id];
  const mutationKey = ["workout-sets", id];
  return useMutation({
    mutationKey,
    scope: { id: `workout-sets-${id}` },
    mutationFn,
    onMutate: async (input) => {
      await client.cancelQueries({ queryKey, exact: true });
      client.setQueryData<Workout>(queryKey, (workout) => workout && apply(workout, input));
    },
    onSuccess: (workout) => {
      // Answers to earlier sets do not know the ones still being sent.
      if (client.isMutating({ mutationKey }) === 1) client.setQueryData(queryKey, workout);
    },
    onError: (error) => {
      toast.error(trainingText.set.notSaved(error.message));
      void client.invalidateQueries({ queryKey, exact: true });
    },
    onSettled: () => {
      if (client.isMutating({ mutationKey }) === 1) refreshTotals(client);
    },
  });
}

export const useSaveSet = (id: string) =>
  useSetMutation(id, (input: SetInput) => trainingApi.saveSet(id, input), withSet);

export const useDeleteSet = (id: string) =>
  useSetMutation(
    id,
    (input: { exerciseId: string; setNumber: number }) => trainingApi.deleteSet(id, input.exerciseId, input.setNumber),
    withoutSet,
  );
