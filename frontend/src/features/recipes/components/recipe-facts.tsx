import type { Recipe, RecipeSummary } from "@/types/api";
import { formatMinutes } from "@/utils/format";

import { recipesText } from "../messages";

const text = recipesText.facts;

/** Time and cost in one plain line. */
export function RecipeFacts({ recipe }: { recipe: RecipeSummary | Recipe }) {
  const facts = [
    "prep_minutes" in recipe && recipe.prep_minutes ? text.handsOn(formatMinutes(recipe.prep_minutes)) : null,
    "cook_minutes" in recipe && recipe.cook_minutes ? text.cooking(formatMinutes(recipe.cook_minutes)) : null,
    recipe.total_minutes !== null ? text.total(formatMinutes(recipe.total_minutes)) : null,
    text.cost[recipe.cost],
  ].filter((fact) => fact !== null);
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
      {facts.map((fact) => (
        <li key={fact}>{fact}</li>
      ))}
    </ul>
  );
}
