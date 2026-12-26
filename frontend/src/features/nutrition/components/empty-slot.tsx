import { Link } from "react-router";

import type { Meal } from "@/types/api";
import { SLOT_LABELS } from "@/utils/format";

/** Shown when every recipe for this meal breaks one of the user's rules. */
export function EmptySlot({ meal }: { meal: Meal }) {
  return (
    <div className="flex gap-4 py-4">
      <span aria-hidden className="size-18 shrink-0 rounded-full border-2 border-dashed border-border" />
      <div>
        <h3 className="text-sm text-muted-foreground">{SLOT_LABELS[meal.slot]}</h3>
        <p className="font-semibold">No safe recipe for this meal</p>
        <p className="text-sm text-muted-foreground">Nothing here fits your rules, so we left it empty rather than guess.</p>
        <p className="flex flex-wrap gap-x-5">
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to={`/nutrition/meals/${meal.id}`}>
            Pick a recipe
          </Link>
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to="/nutrition/exclusions">
            Review your rules
          </Link>
        </p>
      </div>
    </div>
  );
}
