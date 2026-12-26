import type { Exclusions } from "@/features/nutrition/api";
import { ALLERGEN_LABELS } from "@/utils/format";

import { bookText } from "../messages";

const text = bookText.note;

/** Printed under the title. Only inline elements: the layout puts it inside a paragraph. */
export function SafetyNote({ rules }: { rules: Exclusions }) {
  const named = (kind: "allergy" | "intolerance") =>
    rules.allergies
      .filter((rule) => rule.kind === kind)
      .map((rule) => ALLERGEN_LABELS[rule.allergen])
      .join(", ");
  const allergies = named("allergy");
  const intolerances = named("intolerance");
  const list = [
    allergies && text.allergies(allergies),
    intolerances && text.intolerances(intolerances),
    rules.exclusions.length > 0 && text.excluded(rules.exclusions.join(", ")),
  ].filter(Boolean);
  return (
    <span className="mt-2 block text-foreground">
      <strong className="block font-semibold">{list.length ? text.rules(list.join(". ")) : text.noRules}</strong>
      <span className="block">
        {text.again} {text.label}
      </span>
    </span>
  );
}
