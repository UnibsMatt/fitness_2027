import { useController, useFormContext } from "react-hook-form";
import { FieldError } from "@/components/form-field";
import { AllergenRules } from "@/features/nutrition/components/allergen-rules";
import { TraceWarning } from "@/features/nutrition/components/trace-warning";
import { UnwantedFoods } from "@/features/nutrition/components/unwanted-foods";
import { Choice } from "../components/choice";
import { DIETS } from "../options";
import type { ProfileForm } from "../schema";
import { fieldText as t } from "../messages";

export function FoodSection() {
  const { control, formState } = useFormContext<ProfileForm>();
  const allergies = useController({ control, name: "allergies" }).field;
  const exclusions = useController({ control, name: "exclusions" }).field;
  const draft = useController({ control, name: "exclusion_draft" }).field;
  const { errors } = formState;
  return (
    <div className="grid gap-8">
      <Choice name="diet" legend={t.diet} options={DIETS} />
      <section aria-labelledby="allergy-heading">
        <h3 id="allergy-heading" className="mb-2 text-lg">{t.allergies}</h3>
        <AllergenRules rules={allergies.value} onChange={allergies.onChange} />
        <TraceWarning className="mt-4" />
      </section>
      <section aria-labelledby="unwanted-heading">
        <h3 id="unwanted-heading" className="mb-3 text-lg">{t.unwanted}</h3>
        <UnwantedFoods foods={exclusions.value} draft={draft.value} onChange={exclusions.onChange} onDraftChange={draft.onChange} />
        <FieldError message={errors.exclusions?.message ?? errors.exclusions?.find?.((item) => item)?.message} />
      </section>
    </div>
  );
}
