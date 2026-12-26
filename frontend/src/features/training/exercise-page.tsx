import { TrendingUp } from "lucide-react";
import { Link, useParams } from "react-router";

import { ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { ExerciseRow } from "./exercises/exercise-row";
import { equipmentText, levelLabel, patternLabel } from "./exercises/labels";
import { TechniqueNotes } from "./exercises/technique-notes";
import { useExercise } from "./hooks";
import { trainingText } from "./messages";

const t = trainingText.exercise;

export function ExercisePage() {
  const { id = "" } = useParams();
  const { data: exercise, error, refetch } = useExercise(id);
  if (error) {
    return (
      <Page title={t.title}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Page>
    );
  }
  if (!exercise) return <PageSkeleton />;

  const facts = [
    [t.movement, patternLabel(exercise.pattern)],
    [t.works, exercise.muscles.join(", ")],
    [t.needs, equipmentText(exercise.equipment)],
    [t.level, levelLabel(exercise.level)],
    [t.countedIn, exercise.pattern === "conditioning" ? t.minutes : t[exercise.unit]],
  ];
  return (
    <Page
      title={exercise.name}
      description={exercise.description}
      actions={
        <Button asChild variant="outline">
          <Link to={`/progress?exercise=${exercise.id}`}>
            <TrendingUp aria-hidden /> {t.history}
          </Link>
        </Button>
      }
    >
      <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="technique">
          <h2 id="technique" className="mb-3 text-lg">
            {t.technique}
          </h2>
          <TechniqueNotes exercise={exercise} />
        </section>
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-6 gap-y-2">
          {facts.map(([term, detail]) => (
            <div key={term} className="contents">
              <dt className="text-muted-foreground">{term}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
      {!exercise.available && (
        <p className="text-muted-foreground">
          {t.unavailable}
        </p>
      )}
      <section aria-labelledby="alternatives">
        <h2 id="alternatives" className="mb-2 text-lg">
          {t.alternatives}
        </h2>
        {exercise.alternatives.length === 0 ? (
          <p className="text-muted-foreground">{t.noAlternative}</p>
        ) : (
          <ul className="divide-y overflow-hidden rounded-card border bg-card">
            {exercise.alternatives.map((item) => (
              <ExerciseRow key={item.id} exercise={item} />
            ))}
          </ul>
        )}
      </section>
      </div>
    </Page>
  );
}
