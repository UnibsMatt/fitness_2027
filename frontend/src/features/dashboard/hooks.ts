import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import type { Dashboard } from "@/types/api";

import * as dashboardApi from "./api";
import { dashboardText } from "./messages";

export const useDashboard = () => useQuery({ queryKey: ["dashboard"], queryFn: dashboardApi.getDashboard });

/** Shows a change at once and sends changes one after the other, so quick taps on water land in order. */
export function useSaveLog(date: string) {
  const client = useQueryClient();
  const queryKey = ["dashboard"];
  const mutationKey = ["daily-log", date];
  return useMutation({
    mutationKey,
    scope: { id: `daily-log-${date}` },
    mutationFn: (change: dashboardApi.LogChange) => dashboardApi.saveLog(date, change),
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<Dashboard>(queryKey, (today) => today && { ...today, log: { ...today.log, ...change } });
    },
    onError: (error) => toast.error(dashboardText.saveFailed(error.message)),
    // Reading the day again also takes back a change that failed.
    onSettled: () => {
      if (client.isMutating({ mutationKey }) !== 1) return;
      void client.invalidateQueries({ queryKey });
      void client.invalidateQueries({ queryKey: ["progress"] });
    },
  });
}
