import { ArrowLeftRight, Info } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { WorkoutExercise } from "@/types/api";
import { formatDate } from "@/utils/format";
import { setText, targetText } from "./set-logic";
import { SwapSheet } from "./swap-sheet";
import { TechniqueSheet } from "./technique-sheet";
import { trainingText } from "../messages";

const t = trainingText.workout;

/** What to do now: name, target, the coach's suggestion and last time's numbers. */
export function ExerciseFocus({ workoutId, entry }: { workoutId: string; entry: WorkoutExercise }) {
  const [sheet, setSheet] = useState<"technique" | "swap" | null>(null);
  const { exercise, previous } = entry;
  const close = () => setSheet(null);
  return (
    <header className="space-y-3">
      <div>
        <h2 className="text-2xl sm:text-3xl">{exercise.name}</h2>
        <p className="text-lg text-muted-foreground">
          {t.prescription(entry.target_sets, targetText(entry))}
        </p>
      </div>
      <p>{entry.suggestion}</p>
      {previous && previous.sets.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {t.lastTime(formatDate(previous.date, "short"))}{" "}
          <span className="tabular-nums">{previous.sets.map((set) => setText(set, exercise.unit)).join(", ")}</span>
        </p>
      )}
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setSheet("technique")}>
          <Info aria-hidden /> {t.technique}
        </Button>
        <Button variant="outline" onClick={() => setSheet("swap")}>
          <ArrowLeftRight aria-hidden /> {t.swap}
        </Button>
      </div>
      <TechniqueSheet exercise={exercise} open={sheet === "technique"} onClose={close} />
      <SwapSheet workoutId={workoutId} entry={entry} open={sheet === "swap"} onClose={close} />
    </header>
  );
}
