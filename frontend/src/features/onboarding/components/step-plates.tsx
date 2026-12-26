import { cn } from "@/utils/cn";
import { wizardText } from "../messages";

/** One small plate per step; finished ones are filled. */
export function StepPlates({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground">{wizardText.step(current + 1, total)}</span>
      <span className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn(
              "size-4 rounded-full transition-colors duration-200",
              index < current ? "border-[5px] border-phase" : index === current ? "border-[5px] border-foreground" : "border-2 border-input",
            )}
          />
        ))}
      </span>
    </div>
  );
}
