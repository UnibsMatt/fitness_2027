import { FileText } from "lucide-react";
import { useRef } from "react";
import { Link, useSearchParams } from "react-router";

import { EmptyState, ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { useChallenge } from "@/features/training/hooks";
import { useProfile } from "@/hooks/use-profile";
import type { Challenge, ProgressOverview } from "@/types/api";
import { BodyMeasures } from "./body-measures";
import { ConsistencyPlates } from "./charts/consistency-plates";
import { HabitBars } from "./charts/habit-bars";
import { SessionsChart } from "./charts/sessions-chart";
import { ExerciseProgress } from "./exercise-progress";
import { useOverview } from "./hooks";
import { Records } from "./records";
import { RecoveryTrends } from "./recovery-trends";

export function ProgressPage() {
  const overview = useOverview();
  const challenge = useChallenge();
  const failed = overview.error ? overview : challenge.error ? challenge : null;

  if (failed) {
    return (
      <Page title="Progress">
        <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
      </Page>
    );
  }
  if (!overview.data || challenge.data === undefined) return <PageSkeleton />;
  if (!challenge.data || overview.data.weeks.length === 0) {
    return (
      <Page title="Progress">
        <EmptyState
          title="Your progress starts with a challenge"
          body="Once your 20 weeks begin, every workout, habit and good night's sleep adds up here."
          action={
            <Button asChild>
              <Link to="/challenge">Set up my challenge</Link>
            </Button>
          }
        />
      </Page>
    );
  }
  return <Overview overview={overview.data} challenge={challenge.data} />;
}

function streakText(weeks: number) {
  if (weeks === 0) return "Every week is a fresh start.";
  return `${weeks} ${weeks === 1 ? "week" : "weeks"} in a row with your workouts done.`;
}

function Overview({ overview, challenge }: { overview: ProgressOverview; challenge: Challenge }) {
  const { data: profile } = useProfile();
  const [params, setParams] = useSearchParams();
  const exerciseSection = useRef<HTMLElement>(null);
  const selected = params.get("exercise") ?? overview.exercises[0]?.id ?? null;
  const select = (id: string) => setParams({ exercise: id }, { replace: true });
  const statuses = new Map(challenge.weeks.map((week) => [week.number, week.status]));
  const phase = challenge.weeks.find((week) => week.status === "current")?.phase ?? (challenge.current_week > 0 ? 5 : 1);

  return (
    <Page
      title="Progress"
      description={streakText(overview.streak_weeks)}
      actions={
        <>
          <Button asChild>
            <Link to="/review">Weekly review</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/progress/report">
              <FileText aria-hidden /> Report
            </Link>
          </Button>
        </>
      }
    >
      <div data-phase={phase} className="space-y-10">
        <ConsistencyPlates weeks={overview.weeks} statuses={statuses} />
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <SessionsChart weeks={overview.weeks} />
          <HabitBars habits={overview.habits} />
        </div>
        <section ref={exerciseSection} aria-labelledby="exercise-progress" className="scroll-mt-4 space-y-4">
          <h2 id="exercise-progress" className="text-2xl">
            Exercise progress
          </h2>
          <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
            <ExerciseProgress exercises={overview.exercises} selected={selected} onSelect={select} />
            <Records
              records={overview.records}
              onSelect={(id) => {
                select(id);
                exerciseSection.current?.scrollIntoView({ block: "start" });
              }}
            />
          </div>
        </section>
        <section aria-labelledby="recovery" className="space-y-4">
          <h2 id="recovery" className="text-2xl">
            Rest and recovery
          </h2>
          <RecoveryTrends recovery={overview.recovery} />
        </section>
        {profile?.policy.allow_body_metrics && <BodyMeasures body={overview.body} />}
      </div>
    </Page>
  );
}
