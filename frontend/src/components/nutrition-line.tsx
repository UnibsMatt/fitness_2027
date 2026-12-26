import { nutritionText } from "@/features/nutrition/messages";
import type { Nutrition, NutritionBasis } from "@/types/api";
import { cn } from "@/utils/cn";

const text = nutritionText.nutritionLine;
const BASIS: Record<NutritionBasis, string> = text.basis;

/** The API sends no energy value when the user's policy hides it, so null simply means "leave it out". */
export function NutritionLine({ nutrition, className }: { nutrition: Nutrition; className?: string }) {
  const values = [
    nutrition.energy_kcal !== null && text.kcal(Math.round(nutrition.energy_kcal)),
    nutrition.protein_g !== null && text.protein(Math.round(nutrition.protein_g)),
    nutrition.carbs_g !== null && text.carbs(Math.round(nutrition.carbs_g)),
    nutrition.fat_g !== null && text.fat(Math.round(nutrition.fat_g)),
    nutrition.fiber_g !== null && text.fiber(Math.round(nutrition.fiber_g)),
  ].filter((value) => value !== false);
  const known = nutrition.basis !== "unavailable" && values.length > 0;
  return (
    <p className={cn("flex flex-wrap gap-x-3 gap-y-0.5 text-sm tabular-nums", className)}>
      {known && values.map((value) => <span key={value}>{value}</span>)}
      <span className="text-muted-foreground">{BASIS[known ? nutrition.basis : "unavailable"]}</span>
    </p>
  );
}
