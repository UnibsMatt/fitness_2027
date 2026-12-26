import { useSearchParams } from "react-router";

import { EmptyState, ErrorState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { ExerciseRow } from "./exercises/exercise-row";
import { PATTERN_LABELS, patternLabel } from "./exercises/labels";
import { useDebounced } from "./exercises/use-debounced";
import { groupBy } from "./group-by";
import { useExercises } from "./hooks";

const ALL = "all";

export function ExerciseLibraryPage() {
  // Filters live in the URL, so going back from an exercise keeps them.
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const pattern = params.get("pattern") ?? "";
  const available = params.get("available") === "1";
  const q = useDebounced(search.trim());
  const exercises = useExercises({ q, pattern, available });

  const update = (name: string, value: string) =>
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );

  return (
    <Page title="Exercises" description="How to do every movement in your plan, and what to use instead.">
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="exercise-search">Search</Label>
          <Input
            id="exercise-search"
            type="search"
           
            placeholder="Squat, row, plank"
            value={search}
            onChange={(event) => update("q", event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exercise-pattern">Movement</Label>
          <Select value={pattern || ALL} onValueChange={(value) => update("pattern", value === ALL ? "" : value)}>
            <SelectTrigger id="exercise-pattern" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All movements</SelectItem>
              {Object.entries(PATTERN_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Label className="flex min-h-11 items-center gap-3">
          <Switch checked={available} onCheckedChange={(checked) => update("available", checked ? "1" : "")} />
          Only what I can do
        </Label>
      </div>
      <Results query={exercises} onClear={() => setParams({}, { replace: true })} />
    </Page>
  );
}

function Results({ query, onClear }: { query: ReturnType<typeof useExercises>; onClear: () => void }) {
  if (query.error) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!query.data) return <Skeleton className="h-96" aria-label="Loading exercises" />;
  if (query.data.length === 0) {
    return (
      <EmptyState
        title="No exercise matches"
        body="Try another word or show every movement."
        action={
          <Button onClick={onClear}>
            Clear filters
          </Button>
        }
      />
    );
  }
  const groups = groupBy(query.data, (exercise) => exercise.pattern);
  return (
    <div className="space-y-6" aria-busy={query.isPlaceholderData}>
      <p role="status" className="text-sm text-muted-foreground">
        {query.data.length} {query.data.length === 1 ? "exercise" : "exercises"}
      </p>
      {[...groups].map(([pattern, exercises]) => (
        <section key={pattern} aria-label={patternLabel(pattern)}>
          <h2 className="mb-2 text-lg">{patternLabel(pattern)}</h2>
          <ul className="divide-y overflow-hidden rounded-card border bg-card">
            {exercises.map((exercise) => (
              <ExerciseRow key={exercise.id} exercise={exercise} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
