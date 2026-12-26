import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";

import { api, ApiError } from "@/services/client";
import type { Challenge, TrainingPrintWeek } from "@/types/api";
import { clampWeek, firstWeek, SPANS, type Span } from "./print-logic";

/** What to print lives in the address (?week=&weeks=), so it survives a reload. */
export function useTrainingPrint() {
  const [params, setParams] = useSearchParams();
  const challenge = useQuery({
    queryKey: ["challenge"],
    queryFn: () => api.get<Challenge | null>("/challenges/current"),
  });

  const requestedSpan = Number(params.get("weeks"));
  const span: Span = SPANS.find((value) => value === requestedSpan) ?? 1;
  const requested = Number(params.get("week"));
  const week = clampWeek(Number.isInteger(requested) && requested > 0 ? requested : (challenge.data?.current_week ?? 1));
  const first = firstWeek(week, span, challenge.data?.weeks ?? []);

  const plan = useQuery({
    queryKey: ["training-print", first, span],
    queryFn: () => api.get<TrainingPrintWeek[]>("/training/print", { first, weeks: span }),
    enabled: !!challenge.data,
    retry: false,
  });

  const choose = (next: { week?: number; span?: Span }) =>
    setParams({ week: String(next.week ?? week), weeks: String(next.span ?? span) }, { replace: true });

  const missing =
    challenge.data === null || (plan.error instanceof ApiError && plan.error.status === 404);
  const failed = challenge.error ? challenge : plan.error && !missing ? plan : null;

  return { challenge: challenge.data, weeks: plan.data, week, span, choose, missing, failed };
}
