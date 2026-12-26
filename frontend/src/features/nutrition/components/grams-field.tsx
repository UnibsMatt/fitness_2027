import { useRef, useState } from "react";

import { Input } from "@/components/ui/input";

import { nutritionText } from "../messages";

const MIN = 1;
const MAX = 2000;

interface GramsFieldProps {
  name: string;
  grams: number;
  disabled: boolean;
  /** Call `reset` to put the saved amount back when the change is refused. */
  onCommit: (grams: number, reset: () => void) => void;
}

/** Saves on Enter or when focus leaves. Give it a key that includes the grams, so a saved value resets the draft. */
export function GramsField({ name, grams, disabled, onCommit }: GramsFieldProps) {
  const saved = String(Math.round(grams));
  const [draft, setDraft] = useState(saved);
  const cancelled = useRef(false);
  const commit = () => {
    if (cancelled.current) {
      cancelled.current = false;
      return;
    }
    const value = Number(draft);
    if (draft === "" || !Number.isFinite(value) || value < MIN || value > MAX) setDraft(saved);
    else if (Math.round(value) !== Number(saved)) onCommit(Math.round(value), () => setDraft(saved));
  };
  return (
    <span className="flex items-center gap-1.5">
      <Input
        type="number"
        inputMode="numeric"
        min={MIN}
        max={MAX}
        className="w-20 text-right tabular-nums"
        aria-label={nutritionText.gramsField(name)}
        value={draft}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            cancelled.current = true;
            setDraft(saved);
            event.currentTarget.blur();
          }
        }}
      />
      <span aria-hidden className="text-sm text-muted-foreground">
        g
      </span>
    </span>
  );
}
