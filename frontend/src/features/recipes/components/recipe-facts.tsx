import type { Recipe, RecipeSummary } from "@/types/api";
import { formatMinutes } from "@/utils/format";

const COST = { 1: "Low cost", 2: "Medium cost", 3: "Higher cost" } as const;

/** Time and cost in one plain line. */
export function RecipeFacts({ recipe }: { recipe: RecipeSummary | Recipe }) {
  const facts = [
    "prep_minutes" in recipe && recipe.prep_minutes ? `${formatMinutes(recipe.prep_minutes)} hands-on` : null,
    "cook_minutes" in recipe && recipe.cook_minutes ? `${formatMinutes(recipe.cook_minutes)} cooking` : null,
    recipe.total_minutes !== null ? `${formatMinutes(recipe.total_minutes)} in total` : null,
    COST[recipe.cost],
  ].filter((fact) => fact !== null);
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
      {facts.map((fact) => (
        <li key={fact}>{fact}</li>
      ))}
    </ul>
  );
}
