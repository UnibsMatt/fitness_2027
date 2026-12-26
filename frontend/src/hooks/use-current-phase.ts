import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/client";
import type { Challenge } from "@/types/api";

/** The month (1-5) the challenge is in: its plate colour is the accent of the whole app. */
export function useCurrentPhase(): number {
  const { data } = useQuery({ queryKey: ["challenge"], queryFn: () => api.get<Challenge | null>("/challenges/current") });
  return data?.weeks.find((week) => week.number === data.current_week)?.phase ?? 1;
}
