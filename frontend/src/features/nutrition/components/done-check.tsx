import { Checkbox } from "@/components/ui/checkbox";
import type { Meal } from "@/types/api";
import { SLOT_LABELS } from "@/utils/format";

import { useCompleteMeal } from "../hooks";
import { nutritionText } from "../messages";

/** A 48px target around the meal's done tick. */
export function DoneCheck({ meal }: { meal: Meal }) {
  const complete = useCompleteMeal();
  return (
    <label className="grid size-12 shrink-0 cursor-pointer place-items-center">
      <Checkbox
        className="size-6"
        checked={meal.completed}
        aria-label={nutritionText.doneCheck(SLOT_LABELS[meal.slot])}
        onCheckedChange={(checked) => complete.mutate({ id: meal.id, completed: checked === true })}
      />
    </label>
  );
}
