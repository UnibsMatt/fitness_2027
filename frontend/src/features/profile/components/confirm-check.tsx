import { useId, type ReactNode } from "react";
import { useController, useFormContext } from "react-hook-form";
import { FieldError } from "@/components/form-field";
import { Checkbox } from "@/components/ui/checkbox";
import type { ProfileForm } from "../schema";

interface ConfirmCheckProps {
  name: "guardian_confirmed" | "needs_professional_review";
  label: string;
  hint: ReactNode;
}

export function ConfirmCheck({ name, label, hint }: ConfirmCheckProps) {
  const id = useId();
  const { control } = useFormContext<ProfileForm>();
  const { field: { ref, value, onChange }, fieldState } = useController({ control, name });
  return (
    <div>
      <div className="flex gap-3 rounded-control border border-input p-4">
        <Checkbox id={id} ref={ref} checked={value} onCheckedChange={(checked) => onChange(checked === true)} aria-describedby={`${id}-hint`} />
        <div>
          <label htmlFor={id} className="font-semibold">{label}</label>
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>
        </div>
      </div>
      <div className="mt-2"><FieldError message={fieldState.error?.message} /></div>
    </div>
  );
}
