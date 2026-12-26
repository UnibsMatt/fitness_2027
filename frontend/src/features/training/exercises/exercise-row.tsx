import { Link } from "react-router";

import type { Exercise } from "@/types/api";
import { equipmentText, levelLabel } from "./labels";
import { trainingText } from "../messages";

export function ExerciseRow({ exercise }: { exercise: Exercise }) {
  return (
    <li>
      <Link
        to={`/training/exercises/${exercise.id}`}
        className="flex min-h-16 flex-col justify-center gap-0.5 px-4 py-3 hover:bg-raised"
      >
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="font-semibold">{exercise.name}</span>
          {!exercise.available && <span className="text-sm text-muted-foreground">{trainingText.library.outside}</span>}
        </span>
        <span className="text-sm text-muted-foreground">
          {exercise.muscles.join(", ")} · {equipmentText(exercise.equipment)} · {levelLabel(exercise.level)}
        </span>
      </Link>
    </li>
  );
}
