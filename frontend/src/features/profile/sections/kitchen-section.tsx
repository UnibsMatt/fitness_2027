import { useController, useFormContext } from "react-hook-form";
import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { formatMinutes } from "@/utils/format";
import { Choice } from "../components/choice";
import { BUDGETS, PANTRY, PORTIONS } from "../options";
import type { ProfileForm } from "../schema";

export function KitchenSection() {
  const { register, control, formState: { errors } } = useFormContext<ProfileForm>();
  const time = useController({ control, name: "max_prep_minutes" }).field;
  return (
    <div className="grid gap-8">
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <p id="prep-time" className="text-sm font-semibold">Longest you want to cook on a weekday</p>
          <p className="display text-xl whitespace-nowrap tabular-nums">{formatMinutes(time.value)}</p>
        </div>
        <Slider aria-labelledby="prep-time" min={15} max={120} step={5} value={[time.value]} onValueChange={([minutes]) => time.onChange(minutes)} />
      </div>
      <FormField label="People you cook for" hint="You included. The shopping list follows this." error={errors.servings?.message} className="max-w-xs">
        {(field) => <Input {...field} {...register("servings", { valueAsNumber: true })} type="number" inputMode="numeric" min={1} max={8} />}
      </FormField>
      <Choice name="portion_scale" legend="Portion size" hint="Go by your appetite. You can change it any week." options={PORTIONS} />
      <Choice name="budget" legend="Food budget" options={BUDGETS} />
      <Choice name="pantry" legend="What's always in your kitchen?" hint="We'll mark these as already at home on your shopping list." options={PANTRY} multiple />
    </div>
  );
}
