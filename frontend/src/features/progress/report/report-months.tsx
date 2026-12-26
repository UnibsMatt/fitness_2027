import { ChartFrame, phaseColor } from "@/components/charts/chart";
import type { FinalReport } from "@/types/api";
import { progressText } from "../messages";

const t = progressText.report;
const score = (value: number | null) => (value === null ? t.notLogged : t.score(value));

/** Five months, five bars. Every value is printed, so it reads on paper too. */
export function ReportMonths({ phases }: { phases: FinalReport["phases"] }) {
  return (
    <ChartFrame
      title={t.months}
      description={t.monthsNote}
      table={{
        columns: [t.month, t.done, t.planned, t.avgRecovery],
        rows: phases.map((phase) => [
          `${phase.number}, ${phase.name}`,
          phase.completed,
          phase.planned,
          score(phase.avg_recovery),
        ]),
      }}
    >
      <ol className="space-y-4">
        {phases.map((phase) => (
          <li key={phase.number}>
            <div className="flex flex-wrap justify-between gap-x-4">
              <span className="font-semibold">
                {t.monthName(phase.number, phase.name)}
              </span>
              <span className="tabular-nums">
                {t.outOf(phase.completed, phase.planned)}
              </span>
            </div>
            <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-raised [print-color-adjust:exact]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${phase.planned ? Math.min(phase.completed / phase.planned, 1) * 100 : 0}%`,
                  background: phaseColor(phase.number),
                }}
              />
            </div>
            {phase.avg_recovery !== null && (
              <p className="mt-1 text-sm text-muted-foreground">{t.avgRecoveryOf(score(phase.avg_recovery))}</p>
            )}
          </li>
        ))}
      </ol>
    </ChartFrame>
  );
}
