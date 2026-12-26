/** Shown wherever pain is reported. Never softens into "train through it". */
export function PainAdvice() {
  return (
    <div role="alert" className="rounded-control border border-destructive p-3">
      <p className="font-semibold">Stop the movement that hurt.</p>
      <p className="mt-1">
        Leave it out until a doctor or physiotherapist has looked at it. If the pain is strong, or in your chest, get
        medical help now.
      </p>
    </div>
  );
}
