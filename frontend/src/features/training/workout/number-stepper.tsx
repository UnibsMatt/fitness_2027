import { Minus, Plus } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { stepValue } from "./number-input";
import { trainingText } from "../messages";

interface NumberStepperProps {
  label: string; // "Reps", "Seconds", "Weight in kg"
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  step: number;
  min: number;
  decimal?: boolean;
}

/** A number big enough to read and change mid-workout, with one thumb. */
export function NumberStepper({ label, hint, value, onChange, step, min, decimal }: NumberStepperProps) {
  const id = useId();
  const change = (direction: 1 | -1) => onChange(stepValue(value, step, direction, min));
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline gap-2 text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{label}</span>
        {hint}
      </label>
      <div className="mt-1 flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="size-14 rounded-full"
          onClick={() => change(-1)}
          aria-label={trainingText.set.less(label, step)}
        >
          <Minus aria-hidden className="size-6" />
        </Button>
        <input
          id={id}
          type="text"
          inputMode={decimal ? "decimal" : "numeric"}
          autoComplete="off"
          value={value}
          placeholder="–"
          onChange={(event) => onChange(event.target.value)}
          onFocus={(event) => event.target.select()}
          className="h-14 w-full min-w-0 rounded-control border bg-background display text-center text-3xl tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        />
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="size-14 rounded-full"
          onClick={() => change(1)}
          aria-label={trainingText.set.more(label, step)}
        >
          <Plus aria-hidden className="size-6" />
        </Button>
      </div>
    </div>
  );
}
