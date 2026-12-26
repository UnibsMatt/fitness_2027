import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { User } from "@/types/api";
import { finishOnboarding } from "./api";
import { clearDraft } from "./draft";

/** On success the guard sees an onboarded user and opens the dashboard. */
export function useFinishOnboarding(userId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: finishOnboarding,
    onSuccess: () => {
      clearDraft(userId);
      client.removeQueries({ predicate: (query) => query.queryKey[0] !== "user" });
      client.setQueryData<User | null>(["user"], (user) => user && { ...user, onboarded: true });
    },
  });
}
