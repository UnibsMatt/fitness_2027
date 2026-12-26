import { phaseColor } from "@/components/charts/chart";
import { PHASE_NAMES } from "@/utils/format";
import { progressText } from "../messages";

/** Names the plate colours, so no month is told by colour alone. */
export function PhaseLegend({ phases }: { phases: number[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {phases.map((phase) => (
        <li key={phase} className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-full" style={{ background: phaseColor(phase) }} />
          {progressText.chart.monthName(phase, PHASE_NAMES[phase])}
        </li>
      ))}
    </ul>
  );
}
