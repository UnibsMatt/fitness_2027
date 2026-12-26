import { useParams } from "react-router";

import { ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { useWorkout } from "./hooks";
import { WorkoutIntro } from "./workout/workout-intro";
import { WorkoutRecap } from "./workout/workout-recap";
import { WorkoutSession } from "./workout/workout-session";
import { trainingText } from "./messages";

export function WorkoutPage() {
  const { id = "" } = useParams();
  const { data: workout, error, refetch } = useWorkout(id);

  if (workout?.status === "completed") return <WorkoutRecap workout={workout} />;
  if (workout?.status === "started") return <WorkoutSession key={workout.id} workout={workout} />;
  if (workout) return <WorkoutIntro workout={workout} />;
  if (error) {
    return (
      <Page title={trainingText.workout.title}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Page>
    );
  }
  return <PageSkeleton />;
}
