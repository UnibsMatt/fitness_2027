import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { WorkoutExercise } from "@/types/api";
import { setText } from "./set-logic";
import { trainingText } from "../messages";

interface SetListProps {
  entry: WorkoutExercise;
  onEdit: (setNumber: number) => void;
  onDelete: (setNumber: number) => void;
}

const t = trainingText.set;

export function SetList({ entry, onEdit, onDelete }: SetListProps) {
  if (entry.sets.length === 0) return null;
  return (
    <section aria-label={t.logged}>
      <ul className="divide-y rounded-card border bg-card">
        {entry.sets.map((set) => (
          <li key={set.set_number} className="flex items-center gap-1 py-1 pr-1 pl-4">
            <span className="text-sm text-muted-foreground">{t.name(set.set_number)}</span>
            <span className="flex-1 px-3 font-semibold tabular-nums">{setText(set, entry.exercise.unit)}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(set.set_number)}
              aria-label={t.change(set.set_number)}
            >
              <Pencil aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(set.set_number)}
              aria-label={t.remove(set.set_number)}
            >
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
