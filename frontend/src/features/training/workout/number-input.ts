import { locale } from "@/i18n";
import { trainingText } from "../messages";

/** A number as people type it: Italian uses a decimal comma. */
export const numberText = (value: number) => (locale === "it" ? String(value).replace(".", ",") : String(value));

/** Reads what people type on a phone: "22,5" and "22.5" are the same. Null for empty, NaN for nonsense. */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  return trimmed === "" ? null : Number(trimmed);
}

/** Moves to the next multiple of the step, so 21 + 2.5 gives 22.5. Never below the minimum. */
export function stepValue(text: string, step: number, direction: 1 | -1, min: number): string {
  const parsed = parseNumber(text);
  const current = parsed === null || Number.isNaN(parsed) ? 0 : parsed;
  const ratio = current / step;
  const next = direction === 1 ? Math.floor(ratio + 1e-9) + 1 : Math.ceil(ratio - 1e-9) - 1;
  return numberText(Math.max(min, Number((next * step).toFixed(2))));
}

/** Minutes are only for typing long timed work: the value comes back in seconds, as the API stores it. */
const LIMITS = { reps: 200, seconds: 3600, minutes: 60 } as const;
const MAX_WEIGHT = 500;
const t = trainingText.set;

export interface SetValues {
  amount: number;
  weight_kg: number | null;
}

export function readSet(
  amountText: string,
  weightText: string,
  unit: keyof typeof LIMITS,
): { values: SetValues } | { error: string } {
  const typed = parseNumber(amountText);
  const whole = unit !== "minutes";
  if (typed === null || !(typed >= 1 && typed <= LIMITS[unit]) || (whole && !Number.isInteger(typed))) {
    const wrong = { reps: t.wrongReps, seconds: t.wrongSeconds, minutes: t.wrongMinutes }[unit];
    return { error: wrong(LIMITS[unit]) };
  }
  const amount = whole ? typed : Math.round(typed * 60);
  const weight_kg = parseNumber(weightText);
  if (weight_kg !== null && !(weight_kg >= 0 && weight_kg <= MAX_WEIGHT)) {
    return { error: t.wrongWeight(MAX_WEIGHT) };
  }
  return { values: { amount, weight_kg } };
}
