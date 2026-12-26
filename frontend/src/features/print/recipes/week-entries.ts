import type { Ingredient, Meal, MealPlanDay, Recipe, RecipesPrintWeek, Slot } from "@/types/api";

const ORDER: Slot[] = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"];

export interface Entry {
  meal: Meal;
  /** Null when nothing is planned, or when the data lacks the recipe of a planned meal. */
  recipe: Recipe | null;
  /** The meal of this week where the recipe is printed in full, when it is not this one. */
  seenAt: Meal | null;
  showIngredients: boolean;
}

export interface Day {
  day: MealPlanDay;
  entries: Entry[];
}

const fingerprint = (ingredients: Ingredient[]) =>
  JSON.stringify(ingredients.map((item) => [item.food_id, item.name, item.grams, item.measure]));

/** Decides, in reading order, what each meal of one week prints. */
export function weekEntries({ plan, recipes }: RecipesPrintWeek): Day[] {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const first = new Map<string, Meal>();
  return plan.days.map((day) => ({
    day,
    entries: [...day.meals]
      .sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot))
      .map((meal) => {
        const recipe = (meal.recipe && byId.get(meal.recipe.id)) || null;
        const seenAt = (recipe && first.get(recipe.id)) || null;
        if (recipe && !seenAt) first.set(recipe.id, meal);
        const showIngredients =
          recipe !== null && (!seenAt || fingerprint(seenAt.ingredients) !== fingerprint(meal.ingredients));
        return { meal, recipe, seenAt, showIngredients };
      }),
  }));
}
