import { BarbellProgress } from "@/components/plates";
import type { Dashboard } from "@/types/api";

import { NoWorkoutPanel } from "./no-workout-panel";
import { WorkoutPanel } from "./workout-panel";

/** The bar carries the whole challenge; under it, the one thing to do today. */
export function TodayHero({ today }: { today: Dashboard }) {
  const { challenge, workout } = today;
  return (
    <section aria-label="Today's training" className="grid gap-8 rounded-card border bg-card p-4 sm:p-8">
      {challenge && <BarbellProgress weeks={challenge.weeks} />}
      {challenge?.is_deload && challenge.current_week > 0 && (
        <p className="max-w-[65ch] border-y py-3">
          <strong className="font-semibold">Recovery week.</strong> Lighter on purpose, so the next weeks can be heavier.
        </p>
      )}
      {workout ? <WorkoutPanel workout={workout} /> : <NoWorkoutPanel challenge={challenge} next={today.next_workout} />}
    </section>
  );
}
