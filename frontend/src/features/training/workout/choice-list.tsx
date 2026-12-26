interface ChoiceListProps<Value extends string> {
  legend: string;
  name: string;
  value: Value | null;
  onChange: (value: Value) => void;
  options: { value: Value; label: string; detail?: string }[];
}

/** Native radios in full-width rows, so the whole row is a target. */
export function ChoiceList<Value extends string>({ legend, name, value, onChange, options }: ChoiceListProps<Value>) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="grid gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border px-3 py-2 has-checked:border-foreground has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 accent-foreground"
            />
            <span>
              {option.label}
              {option.detail && <span className="block text-sm text-muted-foreground">{option.detail}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
