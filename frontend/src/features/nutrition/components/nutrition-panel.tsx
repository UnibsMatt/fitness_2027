import type { Nutrition, NutritionBasis } from "@/types/api";

const BASIS: Record<NutritionBasis, { label: string; body: string }> = {
  verified: { label: "Verified", body: "These figures come straight from a published food record." },
  estimated: {
    label: "Estimated",
    body: "Added up from the ingredients and their amounts. Brands and cooking change the real figures, so read them as a guide.",
  },
  partial: {
    label: "Partial",
    body: "Some ingredients have no data, so the real figures are higher than shown.",
  },
  unavailable: { label: "Not available", body: "We have no nutrition data for this meal, so we show none." },
};

export function NutritionPanel({ nutrition }: { nutrition: Nutrition }) {
  const basis = BASIS[nutrition.basis];
  const rows = [
    { label: "Protein", value: nutrition.protein_g, unit: "g" },
    { label: "Carbohydrate", value: nutrition.carbs_g, unit: "g" },
    { label: "Fat", value: nutrition.fat_g, unit: "g" },
    { label: "Fibre", value: nutrition.fiber_g, unit: "g" },
    { label: "Energy", value: nutrition.energy_kcal, unit: "kcal" },
  ].filter((row) => row.value !== null);
  return (
    <section aria-labelledby="nutrition-title">
      <h2 id="nutrition-title" className="text-xl">
        Nutrition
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
