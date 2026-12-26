import { ErrorState } from "@/components/layout/page";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProgressOverview } from "@/types/api";
import { ExerciseChart } from "./charts/exercise-chart";
import { useExerciseHistory } from "./hooks";

interface ExerciseProgressProps {
  exercises: ProgressOverview["exercises"];
  selected: string | null; // may come from a link and have no history yet
  onSelect: (id: string) => void;
}

export function ExerciseProgress({ exercises, selected, onSelect }: ExerciseProgressProps) {
  const known = exercises.some((exercise) => exercise.id === selected);
  const id = known ? selected : null;
  if (exercises.length === 0) {
    return <p className="text-muted-foreground">Log sets in a workout and each exercise gets its own chart here.</p>;
  }
  return (
    <div className="space-y-4">
      <div className="max-w-sm space-y-2">
        <Label htmlFor="exercise-picker">Exercise</Label>
        <Select value={id ?? ""} onValueChange={onSelect}>
          <SelectTrigger id="exercise-picker">
            <SelectValue placeholder="Pick an exercise" />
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
        <p className="text-muted-foreground">You haven't logged this exercise yet. Pick another one to see its history.</p>
      )}
    </div>
  );
}

function History({ id }: { id: string }) {
  const { data, error, refetch } = useExerciseHistory(id);
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (!data) return <Skeleton className="h-96 rounded-card" aria-label="Loading history" />;
  return <ExerciseChart history={data} />;
}
