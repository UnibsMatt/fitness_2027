import type { Recipe, Slot } from "@/types/api";

import type { RecipeSlot } from "./api";
import { recipesText } from "./messages";

export const RECIPE_SLOTS: { value: RecipeSlot; label: string }[] = [
  { value: "breakfast", label: recipesText.slots.breakfast },
  { value: "snack", label: recipesText.slots.snack },
  { value: "lunch", label: recipesText.slots.lunch },
  { value: "dinner", label: recipesText.slots.dinner },
];

const PLAN_SLOTS: Record<RecipeSlot, Slot[]> = {
  breakfast: ["breakfast"],
  snack: ["morning_snack", "afternoon_snack"],
  lunch: ["lunch"],
  dinner: ["dinner"],
};
const DAY_ORDER: Slot[] = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"];

/** The meals of a day this recipe suits; all five when the recipe names none. */
export function planSlots(recipe: Pick<Recipe, "slots">): Slot[] {
  const allowed = recipe.slots.flatMap((slot) => PLAN_SLOTS[slot]);
  return allowed.length > 0 ? DAY_ORDER.filter((slot) => allowed.includes(slot)) : DAY_ORDER;
}

/** Sent to the API as they are; shown through `recipesText.areas`. */
export const AREAS = [
  "Italian", "French", "Greek", "Spanish", "Portuguese", "Turkish", "Moroccan", "Indian", "Japanese", "Thai",
  "Vietnamese", "Mexican", "British",
] as const;
