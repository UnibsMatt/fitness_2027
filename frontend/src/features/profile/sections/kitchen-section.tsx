import { useController, useFormContext } from "react-hook-form";
import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { formatMinutes } from "@/utils/format";
import { Choice } from "../components/choice";
import { BUDGETS, PANTRY, PORTIONS } from "../options";
import type { ProfileForm } from "../schema";
import { fieldText as t } from "../messages";

export function KitchenSection() {
  const { register, control, formState: { errors } } = useFormContext<ProfileForm>();
  const time = useController({ control, name: "max_prep_minutes" }).field;
  return (
    <div className="grid gap-8">
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <p id="prep-time" className="text-sm font-semibold">{t.prepTime}</p>
          <p className="display text-xl whitespace-nowrap tabular-nums">{formatMinutes(time.value)}</p>
        </div>
        <Slider aria-labelledby="prep-time" min={15} max={120} step={5} value={[time.value]} onValueChange={([minutes]) => time.onChange(minutes)} />
      </div>
      <FormField label={t.servings} hint={t.servingsHint} error={errors.servings?.message} className="max-w-xs">
        {(field) => <Input {...field} {...register("servings", { valueAsNumber: true })} type="number" inputMode="numeric" min={1} max={8} />}
      </FormField>
      <Choice name="portion_scale" legend={t.portion} hint={t.portionHint} options={PORTIONS} />
      <Choice name="budget" legend={t.budget} options={BUDGETS} />
      <Choice name="pantry" legend={t.pantry} hint={t.pantryHint} options={PANTRY} multiple />
    </div>
  );
}
