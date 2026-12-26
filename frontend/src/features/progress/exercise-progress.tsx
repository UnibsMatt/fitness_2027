import { ErrorState } from "@/components/layout/page";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProgressOverview } from "@/types/api";
import { ExerciseChart } from "./charts/exercise-chart";
import { useExerciseHistory } from "./hooks";
import { progressText } from "./messages";

const t = progressText.exercise;

interface ExerciseProgressProps {
  exercises: ProgressOverview["exercises"];
  selected: string | null; // may come from a link and have no history yet
  onSelect: (id: string) => void;
}

export function ExerciseProgress({ exercises, selected, onSelect }: ExerciseProgressProps) {
  const known = exercises.some((exercise) => exercise.id === selected);
  const id = known ? selected : null;
  if (exercises.length === 0) {
    return <p className="text-muted-foreground">{t.none}</p>;
  }
  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-2">
        <Label htmlFor="exercise-picker">{t.label}</Label>
        <Select value={id ?? ""} onValueChange={onSelect}>
          <SelectTrigger id="exercise-picker">
            <SelectValue placeholder={t.pick} />
          </SelectTrigger>
          <SelectContent>
            {exercises.map((exercise) => (
              <SelectItem key={exercise.id} value={exercise.id}>
                {exercise.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {id ? (
        <History key={id} id={id} />
      ) : (
        <p className="text-muted-foreground">{t.notLogged}</p>
      )}
    </div>
  );
}

function History({ id }: { id: string }) {
  const { data, error, refetch } = useExerciseHistory(id);
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (!data) return <Skeleton className="h-96 rounded-card" aria-label={t.loading} />;
  return <ExerciseChart history={data} />;
}
