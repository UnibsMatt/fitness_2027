import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface NumberFieldProps {
  label: string;
  unit: string;
  value: number | null;
  min: number;
  max: number;
  step: number;
  onSave: (value: number | null) => void;
}

/** Saves when focus leaves. An empty field clears the value; a value out of range goes back to the saved one. */
export function NumberField({ label, unit, value, min, max, step, onSave }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null); // null: showing the saved value
  const commit = () => {
    if (draft === null) return;
    const next = draft === "" ? null : Number(draft);
    setDraft(null);
    if (next !== null && !(next >= min && next <= max)) return;
    if (next !== value) onSave(next);
  };
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-2 flex items-center gap-2">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          className="w-24 tabular-nums"
          aria-describedby={`${id}-unit`}
          min={min}
          max={max}
          step={step}
          value={draft ?? value ?? ""}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        />
        <span id={`${id}-unit`} className="text-muted-foreground">
          {unit}
        </span>
      </div>
    </div>
  );
}
