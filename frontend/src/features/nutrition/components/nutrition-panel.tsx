import type { Nutrition, NutritionBasis } from "@/types/api";

import { nutritionText } from "../messages";

const text = nutritionText.nutritionPanel;
const BASIS: Record<NutritionBasis, { label: string; body: string }> = text.basis;

export function NutritionPanel({ nutrition }: { nutrition: Nutrition }) {
  const basis = BASIS[nutrition.basis];
  const rows = [
    { label: text.protein, value: nutrition.protein_g, unit: "g" },
    { label: text.carbs, value: nutrition.carbs_g, unit: "g" },
    { label: text.fat, value: nutrition.fat_g, unit: "g" },
    { label: text.fiber, value: nutrition.fiber_g, unit: "g" },
    { label: text.energy, value: nutrition.energy_kcal, unit: "kcal" },
  ].filter((row) => row.value !== null);
  return (
    <section aria-labelledby="nutrition-title">
      <h2 id="nutrition-title" className="text-xl">
        {text.title}
      </h2>
      <p className="mt-2 max-w-[60ch] text-sm text-muted-foreground">
        <strong className="font-semibold text-foreground">{basis.label}.</strong> {basis.body}
      </p>
      {nutrition.basis !== "unavailable" && rows.length > 0 && (
        <dl className="mt-3 divide-y divide-border">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between py-2">
              <dt>{row.label}</dt>
              <dd className="font-semibold tabular-nums">
                {Math.round(row.value ?? 0)} {row.unit}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
