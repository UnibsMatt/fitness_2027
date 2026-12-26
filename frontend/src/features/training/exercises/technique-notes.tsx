import { TriangleAlert } from "lucide-react";

import type { Exercise } from "@/types/api";
import { trainingText } from "../messages";

export function TechniqueNotes({ exercise }: { exercise: Exercise }) {
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-2 pl-6 marker:font-semibold">
        {exercise.technique.map((step) => (
          <li key={step} className="pl-1">
            {step}
          </li>
        ))}
      </ol>
      <p className="flex gap-3 rounded-control border bg-raised p-3">
        <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
        <span>
          <span className="sr-only">{trainingText.exercise.caution}</span>
          {exercise.caution}
        </span>
      </p>
    </div>
  );
}
