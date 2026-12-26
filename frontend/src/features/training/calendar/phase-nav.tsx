import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Challenge } from "@/types/api";
import { formatDate } from "@/utils/format";
import type { CalendarWeek } from "./calendar-logic";
import { trainingText } from "../messages";

interface PhaseNavProps {
  challenge: Challenge;
  weeks: CalendarWeek[]; // the ones on screen
  unit: "month" | "week";
  onStep: (direction: 1 | -1) => void;
  canGoBack: boolean;
  canGoForward: boolean;
}

const t = trainingText.calendar;

export function PhaseNav({ challenge, weeks, unit, onStep, canGoBack, canGoForward }: PhaseNavProps) {
  const first = weeks[0];
  const last = weeks.at(-1);
  if (!first || !last) return null;
  const phase = challenge.phases.find((item) => item.number === first.phase);
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        disabled={!canGoBack}
        onClick={() => onStep(-1)}
        aria-label={t.previous(unit)}
      >
        <ChevronLeft aria-hidden />
      </Button>
      <div className="min-w-0 flex-1 text-center sm:text-left" aria-live="polite">
        <h2 className="flex items-center justify-center gap-2 text-lg sm:justify-start">
          <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-phase">
            <span className="size-1.5 rounded-full bg-background" />
          </span>
          {t.monthHeading(first.phase, phase?.name)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {unit === "week"
            ? t.weekRange(first.number, formatDate(first.startsOn, "short"), formatDate(last.endsOn, "short"))
            : t.range(formatDate(first.startsOn, "short"), formatDate(last.endsOn, "short"))}
        </p>
      </div>
      <Button
        variant="outline"
        size="icon"
        disabled={!canGoForward}
        onClick={() => onStep(1)}
        aria-label={t.next(unit)}
      >
        <ChevronRight aria-hidden />
      </Button>
    </div>
  );
}
