import { Link } from "react-router";

import type { Meal } from "@/types/api";
import { SLOT_LABELS } from "@/utils/format";

import { nutritionText } from "../messages";

/** Shown when every recipe for this meal breaks one of the user's rules. */
export function EmptySlot({ meal }: { meal: Meal }) {
  return (
    <div className="flex gap-4 py-4">
      <span aria-hidden className="size-18 shrink-0 rounded-full border-2 border-dashed border-border" />
      <div>
        <p className="text-sm text-muted-foreground">{SLOT_LABELS[meal.slot]}</p>
        <p className="font-semibold">{nutritionText.common.noSafeRecipe}</p>
        <p className="text-sm text-muted-foreground">{nutritionText.emptySlot.body}</p>
        <p className="flex flex-wrap gap-x-5">
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to={`/nutrition/meals/${meal.id}`}>
            {nutritionText.common.pickRecipe}
          </Link>
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to="/nutrition/exclusions">
            {nutritionText.common.reviewRules}
          </Link>
        </p>
      </div>
    </div>
  );
}
