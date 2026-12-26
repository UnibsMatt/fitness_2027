import { useId } from "react";
import { useController, useFormContext, type FieldPath } from "react-hook-form";
import { FieldError } from "@/components/form-field";
import { cn } from "@/utils/cn";
import type { Option } from "../options";
import type { ProfileForm } from "../schema";

interface ChoiceProps<Value> {
  name: FieldPath<ProfileForm>;
  legend: string;
  hint?: string;
  options: Option<Value>[];
  multiple?: boolean;
  /** Runs after a change, for fields that depend on this one. */
  onPick?: (value: Value) => void;
  className?: string;
}

/** Pills for one answer (radio) or several (checkbox). */
export function Choice<Value extends string | number | null>({ name, legend, hint, options, multiple, onPick, className }: ChoiceProps<Value>) {
  const id = useId();
  const { control } = useFormContext<ProfileForm>();
  const { field, fieldState } = useController({ control, name });
  const chosen: unknown[] = multiple ? (field.value as unknown[]) : [field.value];

  const pick = (value: Value) => {
    if (!multiple) field.onChange(value);
    else field.onChange(chosen.includes(value) ? chosen.filter((item) => item !== value) : [...chosen, value]);
    onPick?.(value);
  };

  return (
    <fieldset className={cn("min-w-0", className)} aria-describedby={hint ? `${id}-hint` : undefined}>
      <legend className="text-sm font-semibold">{legend}</legend>
      {hint && <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option, index) => (
          <label
            key={String(option.value)}
            className="flex min-h-11 min-w-11 flex-col justify-center rounded-control border border-input px-4 py-2 transition-colors duration-150 hover:bg-raised has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground"
          >
            <input
              ref={index === 0 ? field.ref : undefined}
              type={multiple ? "checkbox" : "radio"}
              name={id}
              className="sr-only"
              checked={chosen.includes(option.value)}
              onChange={() => pick(option.value)}
              onBlur={field.onBlur}
            />
            <span className="font-medium">{option.label}</span>
            {option.hint && <span className="text-sm opacity-80">{option.hint}</span>}
          </label>
        ))}
      </div>
      <div className="mt-2"><FieldError message={fieldState.error?.message} /></div>
    </fieldset>
  );
}
