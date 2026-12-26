import { Check, Minus } from "lucide-react";

import { cn } from "@/utils/cn";
import { DAY_STATE_LABELS, type DayState } from "./calendar-logic";
import { trainingText } from "../messages";

const DISC_STYLES: Record<DayState, string> = {
  rest: "size-2 bg-border",
  completed: "size-9 bg-phase text-background",
  not_done: "size-9 border border-dashed border-muted-foreground text-muted-foreground",
  in_progress: "size-9 border-[3px] border-phase",
  today: "size-9 border-[3px] border-foreground",
  planned: "size-9 border-2 border-phase",
};

/** One day as a small weight plate. Decorative: the parent carries the text. */
export function DayDisc({ state }: { state: DayState }) {
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center">
      <span className={cn("grid place-items-center rounded-full", DISC_STYLES[state])}>
        {state === "completed" && <Check className="size-5" strokeWidth={3} />}
        {state === "not_done" && <Minus className="size-4" />}
        {(state === "planned" || state === "today") && <span className="size-2 rounded-full border border-current" />}
        {state === "in_progress" && <span className="size-3 rounded-full bg-phase" />}
      </span>
    </span>
  );
}

const LEGEND: { state: DayState; label: string }[] = [
  { state: "completed", label: DAY_STATE_LABELS.completed },
  { state: "planned", label: DAY_STATE_LABELS.planned },
  { state: "not_done", label: DAY_STATE_LABELS.not_done },
  { state: "rest", label: trainingText.legend.rest },
];

export function DiscLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {LEGEND.map(({ state, label }) => (
        <li key={state} className="flex items-center gap-1">
          <DayDisc state={state} />
          {label}
        </li>
      ))}
    </ul>
  );
}
