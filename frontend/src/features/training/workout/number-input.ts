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
  return String(Math.max(min, Number((next * step).toFixed(2))));
}

const LIMITS = { reps: 200, seconds: 3600 } as const;
const MAX_WEIGHT = 500;

export interface SetValues {
  amount: number;
  weight_kg: number | null;
}

export function readSet(
  amountText: string,
  weightText: string,
  unit: keyof typeof LIMITS,
): { values: SetValues } | { error: string } {
  const amount = parseNumber(amountText);
  if (amount === null || !Number.isInteger(amount) || amount < 1 || amount > LIMITS[unit]) {
    return { error: `Enter a whole number of ${unit}, from 1 to ${LIMITS[unit]}.` };
  }
  const weight_kg = parseNumber(weightText);
  if (weight_kg !== null && !(weight_kg >= 0 && weight_kg <= MAX_WEIGHT)) {
    return { error: `Enter a weight from 0 to ${MAX_WEIGHT} kg, or leave it empty.` };
  }
  return { values: { amount, weight_kg } };
}
