import type { Nutrition, NutritionBasis } from "@/types/api";
import { cn } from "@/utils/cn";

const BASIS: Record<NutritionBasis, string> = {
  verified: "From a source record",
  estimated: "Estimated from ingredients",
  partial: "Partial: some ingredients have no data",
  unavailable: "Nutrition not available",
};

/** The API sends no energy value when the user's policy hides it, so null simply means "leave it out". */
export function NutritionLine({ nutrition, className }: { nutrition: Nutrition; className?: string }) {
  const values = [
    nutrition.energy_kcal !== null && `${Math.round(nutrition.energy_kcal)} kcal`,
    nutrition.protein_g !== null && `${Math.round(nutrition.protein_g)} g protein`,
    nutrition.carbs_g !== null && `${Math.round(nutrition.carbs_g)} g carbs`,
    nutrition.fat_g !== null && `${Math.round(nutrition.fat_g)} g fat`,
    nutrition.fiber_g !== null && `${Math.round(nutrition.fiber_g)} g fibre`,
  ].filter((value) => value !== false);
  const known = nutrition.basis !== "unavailable" && values.length > 0;
  return (
    <p className={cn("flex flex-wrap gap-x-3 gap-y-0.5 text-sm tabular-nums", className)}>
      {known && values.map((value) => <span key={value}>{value}</span>)}
      <span className="text-muted-foreground">{BASIS[known ? nutrition.basis : "unavailable"]}</span>
    </p>
  );
}
