import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import type { WorkoutExercise } from "@/types/api";
import { numberText, readSet, type SetValues } from "./number-input";
import { NumberStepper } from "./number-stepper";
import { amountStep, inMinutes, startingValues, usesWeight, weightStep } from "./set-logic";
import { trainingText } from "../messages";

const t = trainingText.set;

interface SetFormProps {
  entry: WorkoutExercise;
  setNumber: number;
  onSave: (values: SetValues) => void;
  /** Present when correcting a set that was already logged. */
  onCancel?: () => void;
}

/** Give it a `key` per exercise and set, so each one starts from its own numbers. */
export function SetForm({ entry, setNumber, onSave, onCancel }: SetFormProps) {
  const { exercise } = entry;
  const [initial] = useState(
    () => entry.sets.find((set) => set.set_number === setNumber) ?? startingValues(entry, setNumber),
  );
  const minutes = inMinutes(entry);
  const [amount, setAmount] = useState(() =>
    numberText(minutes ? Number((initial.amount / 60).toFixed(2)) : initial.amount),
  );
  const [weight, setWeight] = useState(initial.weight_kg === null ? "" : numberText(initial.weight_kg));
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = readSet(amount, usesWeight(exercise) ? weight : "", minutes ? "minutes" : exercise.unit);
    if ("error" in result) return setError(result.error);
    setError(null);
    onSave(result.values);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" aria-label={t.name(setNumber)}>
      <NumberStepper
        label={minutes ? t.minutes : exercise.unit === "seconds" ? t.seconds : t.reps}
        value={amount}
        onChange={setAmount}
        step={minutes ? 1 : amountStep(exercise)}
        min={1}
        decimal={minutes}
      />
      {usesWeight(exercise) && (
        <NumberStepper
          label={t.weight}
          hint={exercise.load_kind === "dumbbell" ? t.oneDumbbell : t.optional}
          value={weight}
          onChange={setWeight}
          step={weightStep(exercise)}
          min={0}
          decimal
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        {onCancel && (
          <Button type="button" variant="outline" className="h-14 flex-1" onClick={onCancel}>
            {t.cancel}
          </Button>
        )}
        <Button
          type="submit"
          className="h-14 flex-[2] text-lg transition-transform duration-150 active:scale-[0.98] motion-reduce:transition-none"
        >
          {onCancel ? t.save(setNumber) : t.log(setNumber, entry.target_sets)}
        </Button>
      </div>
    </form>
  );
}
