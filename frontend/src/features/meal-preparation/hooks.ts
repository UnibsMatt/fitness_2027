import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorText } from "@/features/nutrition/error-text";
import type { PrepPlan } from "@/types/api";

import * as prepApi from "./api";
import { prepText } from "./messages";

export const usePrepPlan = (week: string) =>
  useQuery({ queryKey: ["prep", week], queryFn: () => prepApi.getPrepPlan(week) });

export function useCheckTask(week: string) {
  const client = useQueryClient();
  const queryKey = ["prep", week];
  const mutationKey = ["prep-check", week];
  const show = (id: string, checked: boolean) =>
    client.setQueryData<PrepPlan | null>(queryKey, (plan) =>
      plan ? { ...plan, tasks: plan.tasks.map((task) => (task.id === id ? { ...task, checked } : task)) } : plan,
    );
  return useMutation({
    mutationKey,
    mutationFn: ({ id, checked }: { id: string; checked: boolean }) => prepApi.checkTask(id, checked),
    onMutate: async ({ id, checked }) => {
      await client.cancelQueries({ queryKey });
      show(id, checked);
    },
    onError: (error, { id, checked }) => {
      show(id, !checked);
      toast.error(errorText(error, prepText.toasts.tickFailed));
    },
    onSettled: () =>
      client.isMutating({ mutationKey }) === 1 ? client.invalidateQueries({ queryKey }) : undefined,
  });
}
