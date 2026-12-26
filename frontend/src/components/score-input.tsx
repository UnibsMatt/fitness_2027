import { RadioGroup } from "radix-ui";
import { useId } from "react";

interface ScoreInputProps {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  low: string;
  high: string;
}

/** Five plates, one choice. Arrow keys move between them. */
export function ScoreInput({ label, value, onChange, low, high }: ScoreInputProps) {
  const id = useId();
  return (
    <div>
      <p id={id} className="mb-2 text-sm font-semibold">{label}</p>
      <RadioGroup.Root
        aria-labelledby={id}
        aria-describedby={`${id}-scale`}
        value={value === null ? "" : String(value)}
        onValueChange={(next) => onChange(Number(next))}
        className="flex max-w-xs justify-between gap-1"
      >
        {[1, 2, 3, 4, 5].map((score) => (
          <RadioGroup.Item
            key={score}
            value={String(score)}
            aria-label={score === 1 ? `1, ${low}` : score === 5 ? `5, ${high}` : String(score)}
            className="display flex size-11 items-center justify-center rounded-full border-2 border-input transition-colors duration-150 hover:bg-raised data-[state=checked]:animate-press data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
          >
            {score}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <p id={`${id}-scale`} className="mt-1.5 flex max-w-xs justify-between text-xs text-muted-foreground">
        <span>{low}</span>
        <span>{high}</span>
      </p>
    </div>
  );
}
