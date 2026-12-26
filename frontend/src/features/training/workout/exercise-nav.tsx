import { Check } from "lucide-react";

import type { WorkoutExercise } from "@/types/api";
import { cn } from "@/utils/cn";
import { nextSetNumber } from "./set-logic";
import { trainingText } from "../messages";

interface ExerciseNavProps {
  exercises: WorkoutExercise[];
  current: number;
  onSelect: (index: number) => void;
}

/** The session as a row of plates: one per exercise, filled when its sets are logged. */
export function ExerciseNav({ exercises, current, onSelect }: ExerciseNavProps) {
  return (
    <nav aria-label={trainingText.workout.nav} className="-mx-1">
      <ol className="flex flex-wrap gap-1 p-1">
        {exercises.map((entry, index) => {
          const done = nextSetNumber(entry) === null;
          return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={index === current ? "step" : undefined}
                aria-label={trainingText.workout.navItem(entry.exercise.name, entry.sets.length, entry.target_sets)}
                className={cn(
"grid size-11 place-items-center rounded-full border-2 font-semibold tabular-nums",
                  done ? "border-phase bg-phase text-background" : "border-border",
                  index === current && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                )}
              >
                {done ? <Check aria-hidden className="size-5" strokeWidth={3} /> : index + 1}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
