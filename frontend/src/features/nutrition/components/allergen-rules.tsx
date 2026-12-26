import { Checkbox } from "@/components/ui/checkbox";
import type { Allergen } from "@/types/api";
import { cn } from "@/utils/cn";
import { ALLERGEN_LABELS } from "@/utils/format";

import type { Exclusions } from "../api";
import { nutritionText } from "../messages";

type Rule = Exclusions["allergies"][number];

const ALLERGENS: Allergen[] = [
  "gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts", "celery", "mustard", "sesame",
  "sulphites", "lupin", "molluscs",
];
const text = nutritionText.allergenRules;
const KINDS = [
  { value: "allergy", label: text.allergy },
  { value: "intolerance", label: text.intolerance },
] as const;

function KindChoice(props: { allergen: Allergen; kind: Rule["kind"]; onChange: (kind: Rule["kind"]) => void }) {
  return (
    <fieldset className="flex rounded-control border border-border p-0.5">
      <legend className="sr-only">{text.legend(ALLERGEN_LABELS[props.allergen])}</legend>
      {KINDS.map(({ value, label }) => (
        <label
          key={value}
          className={cn(
            "flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring",
            props.kind === value ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground",
          )}
        >
          <input
            type="radio"
            className="sr-only"
            name={`kind-${props.allergen}`}
            checked={props.kind === value}
            onChange={() => props.onChange(value)}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

interface AllergenRulesProps {
  rules: Rule[];
  onChange: (rules: Rule[]) => void;
}

export function AllergenRules({ rules, onChange }: AllergenRulesProps) {
  const without = (allergen: Allergen) => rules.filter((rule) => rule.allergen !== allergen);
  return (
    <ul className="grid gap-x-10 md:grid-cols-2">
      {ALLERGENS.map((allergen) => {
        const rule = rules.find((entry) => entry.allergen === allergen);
        return (
          <li key={allergen} className="flex min-h-15 items-center justify-between gap-2 border-b border-border py-1">
            <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
              <Checkbox
                className="size-6"
                checked={rule !== undefined}
                onCheckedChange={(checked) =>
                  onChange(checked === true ? [...without(allergen), { allergen, kind: "allergy" }] : without(allergen))
                }
              />
              <span className={cn(rule && "font-semibold")}>{ALLERGEN_LABELS[allergen]}</span>
            </label>
            {rule && (
              <KindChoice
                allergen={allergen}
                kind={rule.kind}
                onChange={(kind) =>
                  onChange(rules.map((entry) => (entry.allergen === allergen ? { allergen, kind } : entry)))
                }
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
