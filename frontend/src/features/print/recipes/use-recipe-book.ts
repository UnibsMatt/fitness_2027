import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { getExclusions } from "@/features/nutrition/api";
import { api } from "@/services/client";
import type { MealPlan, RecipesPrintWeek } from "@/types/api";
import { addDays, mondayOf, todayIso } from "@/utils/format";

/** Preparing plans any missing week, so it waits for the button unless one already planned week was chosen. */
export function useRecipeBook() {
  const client = useQueryClient();
  const [next, setNext] = useState(false);
  const [weeks, setWeeks] = useState(1);
  const [asked, setAsked] = useState<string | null>(null);
  const week = addDays(mondayOf(todayIso()), next ? 7 : 0);
  const choice = `${week}|${weeks}`;

  const existing = useQuery({
    queryKey: ["meal-plan", week],
    queryFn: () => api.get<MealPlan | null>("/meal-plans", { week }),
    enabled: weeks === 1,
  });
  const planned = weeks === 1 && Boolean(existing.data);
  const enabled = planned || asked === choice;

  const book = useQuery({
    queryKey: ["recipes-print", week, weeks],
    queryFn: async () => {
      const printed = await api.post<RecipesPrintWeek[]>("/meal-plans/print", { week, weeks });
      for (const key of ["meal-plan", "shopping", "prep", "dashboard"]) {
        void client.invalidateQueries({ queryKey: [key] });
      }
      // Read together with the recipes: the note on paper states the rules this copy was made with.
      const rules = await client.fetchQuery({ queryKey: ["exclusions"], queryFn: getExclusions, staleTime: 0 });
      return { weeks: printed, rules };
    },
    enabled,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });

  return {
    next,
    weeks,
    chooseStart: (value: boolean) => {
      setNext(value);
      setAsked(null);
    },
    chooseWeeks: (value: number) => {
      setWeeks(value);
      setAsked(null);
    },
    prepare: () => setAsked(choice),
    /** Still finding out whether the chosen week has a plan. */
    checking: weeks === 1 && existing.isLoading,
    waiting: !enabled,
    book,
  };
}
