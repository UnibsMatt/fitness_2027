import { useFormContext, useWatch } from "react-hook-form";
import { FormField } from "@/components/form-field";
import type { ProfileForm } from "../schema";
import { fieldText as t } from "../messages";

export function TimezoneField() {
  const { register, control } = useFormContext<ProfileForm>();
  const saved = useWatch({ control, name: "timezone" });
  const zones = [...new Set([saved, ...Intl.supportedValuesOf("timeZone")])];
  return (
    <FormField label={t.timezone} hint={t.timezoneHint} className="max-w-sm">
      {(field) => (
        <select {...field} {...register("timezone")} className="min-h-11 w-full rounded-control border border-input bg-background px-3">
          {zones.map((zone) => <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>)}
        </select>
      )}
    </FormField>
  );
}
