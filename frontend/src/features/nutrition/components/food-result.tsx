import { Ban } from "lucide-react";
import type { ReactNode } from "react";

import type { Allergen, Nutrients } from "@/types/api";
import { ALLERGEN_LABELS } from "@/utils/format";

function per100g(n: Nutrients): string {
  const parts = [
    n.energy_kcal === null ? null : `${Math.round(n.energy_kcal)} kcal`,
    n.protein_g === null ? null : `${Math.round(n.protein_g)} g protein`,
    n.carbs_g === null ? null : `${Math.round(n.carbs_g)} g carbohydrate`,
    n.fat_g === null ? null : `${Math.round(n.fat_g)} g fat`,
    n.fiber_g === null ? null : `${Math.round(n.fiber_g)} g fibre`,
  ].filter((part) => part !== null);
  return parts.length > 0 ? `Per 100 g: ${parts.join(", ")}` : "No nutrition data";
}

function allergenText(allergens: Allergen[], verified: boolean): string {
  const names = allergens.map((allergen) => ALLERGEN_LABELS[allergen]).join(", ");
  if (verified) return names ? `Contains: ${names}` : "No declared allergens";
  return names ? `Allergens not confirmed. Known so far: ${names}` : "Allergens not confirmed. Read the label.";
}

interface FoodResultProps {
  name: string;
  detail: string;
  source: string;
  /** Null when the source never lists allergens. */
  allergens: Allergen[] | null;
  verified: boolean;
  nutrients: Nutrients;
  blockedBy: string[];
  /** The pack's own ingredient list, when the source has it. */
  ingredients?: string | null;
  picture: ReactNode;
  action?: ReactNode;
}

export function FoodResult(props: FoodResultProps) {
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 py-4">
      {props.picture}
      <div className="min-w-0 flex-[1_1_12rem]">
        <h3 className="font-semibold break-words">{props.name}</h3>
        <p className="text-sm text-muted-foreground">{[props.detail, props.source].filter(Boolean).join(" · ")}</p>
        <p className="mt-1 text-sm">{per100g(props.nutrients)}</p>
        <p className="text-sm">
          {props.allergens ? allergenText(props.allergens, props.verified) : "This source doesn't list allergens."}
        </p>
        {props.blockedBy.length > 0 && (
          <p className="mt-2 flex items-start gap-2 text-sm font-semibold">
            <Ban aria-hidden className="mt-0.5 size-4 shrink-0" />
            <span>Not for you: {props.blockedBy.join(", ")}</span>
          </p>
        )}
        {props.ingredients && (
          <details className="text-sm">
            <summary className="py-3 underline underline-offset-4">Ingredients on the pack</summary>
            <p className="max-w-[65ch] break-words text-muted-foreground">{props.ingredients}</p>
          </details>
        )}
      </div>
      {props.action}
    </li>
  );
}

export function FoodDot({ color }: { color: string }) {
  return (
    <span aria-hidden className="size-12 shrink-0 rounded-full border border-border" style={{ backgroundColor: color }} />
  );
}
