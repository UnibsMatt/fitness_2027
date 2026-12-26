import { useSearchParams } from "react-router";

import type { RecipeFilters } from "./api";
import { RECIPE_SLOTS } from "./recipe-options";

/** Filters live in the address, so coming back from a recipe finds the same list. */
export function useRecipeFilters(): [RecipeFilters, (change: Partial<RecipeFilters>) => void] {
  const [params, setParams] = useSearchParams();
  const minutes = Number(params.get("max_minutes"));
  const filters: RecipeFilters = {
    q: params.get("q") ?? "",
    slot: RECIPE_SLOTS.find(({ value }) => value === params.get("slot"))?.value,
    max_minutes: minutes > 0 ? minutes : undefined,
    favorites: params.has("favorites"),
    include_blocked: params.has("include_blocked"),
  };
  const change = (next: Partial<RecipeFilters>) =>
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        for (const [key, value] of Object.entries(next)) {
          if (value === undefined || value === "" || value === false) updated.delete(key);
          else updated.set(key, String(value));
        }
        return updated;
      },
      { replace: true },
    );
  return [filters, change];
}
