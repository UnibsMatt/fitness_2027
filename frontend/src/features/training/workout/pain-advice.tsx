import { trainingText } from "../messages";

/** Shown wherever pain is reported. Never softens into "train through it". */
export function PainAdvice() {
  return (
    <div role="alert" className="rounded-control border border-destructive p-3">
      <p className="font-semibold">{trainingText.pain.stop}</p>
      <p className="mt-1">{trainingText.pain.advice}</p>
    </div>
  );
}
