import { useFormContext, useWatch } from "react-hook-form";
import { FormField } from "@/components/form-field";
import { Input } from "@/components/ui/input";
import { Choice } from "../components/choice";
import { ConfirmCheck } from "../components/confirm-check";
import { SEXES } from "../options";
import { isMinor, type ProfileForm } from "../schema";
import { fieldText as t } from "../messages";

const optionalNumber = (value: unknown) => (value === "" || value === null || value === undefined ? null : Number(value));

export function AboutSection() {
  const { register, control, formState: { errors } } = useFormContext<ProfileForm>();
  const minor = isMinor(useWatch({ control, name: "date_of_birth" }));
  return (
    <div className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label={t.firstName} error={errors.first_name?.message}>
          {(field) => <Input {...field} {...register("first_name")} autoComplete="given-name" />}
        </FormField>
        <FormField label={t.birth} error={errors.date_of_birth?.message}>
          {(field) => <Input {...field} {...register("date_of_birth")} type="date" autoComplete="bday" />}
        </FormField>
      </div>
      {minor && (
        <ConfirmCheck
          name="guardian_confirmed"
          label={t.guardian}
          hint={t.guardianHint}
        />
      )}
      <Choice name="sex" legend={t.sex} options={SEXES} />
      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label={t.height} error={errors.height_cm?.message}>
          {(field) => <Input {...field} {...register("height_cm", { valueAsNumber: true })} type="number" inputMode="decimal" step="any" />}
        </FormField>
        {!minor && (
          <FormField label={t.weight} error={errors.weight_kg?.message}>
            {(field) => <Input {...field} {...register("weight_kg", { setValueAs: optionalNumber })} type="number" inputMode="decimal" step="any" />}
          </FormField>
        )}
      </div>
      <ConfirmCheck
        name="needs_professional_review"
        label={t.review}
        hint={t.reviewHint}
      />
    </div>
  );
}
