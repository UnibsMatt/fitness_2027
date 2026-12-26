import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { api } from "@/services/client";
import type { Challenge } from "@/types/api";

export type StartChoice = "this_week" | "next_monday";

/** A challenge brings its own workouts, reviews and reminders, so everything built on it is fetched again. */
function useChallengeMutation<Input>(mutationFn: (input: Input) => Promise<Challenge>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (challenge) => {
      client.setQueryData(["challenge"], challenge);
      for (const key of ["dashboard", "calendar", "workout", "progress", "reviews", "notifications", "meal-plan"]) {
        void client.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error) => toast.error(error.message),
  });
}

export const useStartChallenge = () =>
  useChallengeMutation((start: StartChoice) => api.post<Challenge>("/challenges", { start }));

export const useStopChallenge = () =>
  useChallengeMutation<void>(() => api.post<Challenge>("/challenges/current/stop"));
