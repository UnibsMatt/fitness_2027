import type { RecipeSummary, Slot } from "@/types/api";

/** Both snacks draw from the same recipes. */
export const recipeSlot = (slot: Slot): RecipeSummary["slots"][number] =>
  slot === "morning_snack" || slot === "afternoon_snack" ? "snack" : slot;
