import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { ReviewInput } from "@/types/api";
import * as progressApi from "./api";

export const useOverview = () => useQuery({ queryKey: ["progress", "overview"], queryFn: progressApi.getOverview });

export const useExerciseHistory = (id: string) =>
  useQuery({ queryKey: ["progress", "exercise", id], queryFn: () => progressApi.getExerciseHistory(id) });

export const useReport = () => useQuery({ queryKey: ["progress", "report"], queryFn: progressApi.getReport });

export const useReviews = () => useQuery({ queryKey: ["reviews"], queryFn: progressApi.getReviews });

export const useReview = (week: number) =>
  useQuery({ queryKey: ["reviews", week], queryFn: () => progressApi.getReview(week) });

/** The review that is due, else the current week. Null when no challenge is under way. */
export const useReviewWeek = (enabled: boolean) =>
  useQuery({
    queryKey: ["dashboard"],
    queryFn: progressApi.getDashboard,
    enabled,
    select: ({ review_due, challenge }) => {
      const week = review_due ?? challenge?.current_week ?? 0;
      return week > 0 ? Math.min(week, 20) : null;
    },
  });

export function useSubmitReview(week: number) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ReviewInput) => progressApi.submitReview(week, input),
    onSuccess: (screen) => {
      client.setQueryData(["reviews", week], screen);
      void client.invalidateQueries({ queryKey: ["reviews"], exact: true });
      // The decision changes next week's workouts.
      for (const key of ["dashboard", "challenge", "calendar", "workout", "progress", "notifications"]) {
        void client.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error) => toast.error(error.message),
  });
}
