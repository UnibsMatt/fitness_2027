import { CalendarDays, FileText } from "lucide-react";
import { Link } from "react-router";

import { ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { BarbellProgress } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { useChallenge } from "@/features/training/hooks";
import { Notices } from "@/features/training/workout/notices";
import type { Challenge } from "@/types/api";
import { formatDate } from "@/utils/format";
import { PhaseSection } from "./components/phase-section";
import { StartChallenge } from "./components/start-challenge";
import { StopChallenge } from "./components/stop-challenge";

const TITLE = "Your challenge";

export function ChallengePage() {
  const { data: challenge, error, refetch } = useChallenge();
  if (challenge) return <ChallengeView challenge={challenge} />;
  if (challenge === null) {
    return (
      <Page title={TITLE} description="Five months, one plate a week.">
        <StartChallenge
          title="Start your 20 weeks"
          body="We build your training from your profile: your days, your equipment, your experience. Each week adapts to how the last one went, and rest is planned in."
        />
      </Page>
    );
  }
  if (error) {
    return (
      <Page title={TITLE}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Page>
    );
  }
  return <PageSkeleton />;
}

function statusText({ status, current_week, start_date, end_date }: Challenge) {
  if (status === "completed") return `Completed on ${formatDate(end_date, "long")}`;
  if (status === "stopped") return "Stopped, and what you did still counts";
  if (current_week === 0) return `Starts ${formatDate(start_date, "long")}`;
  return `Week ${current_week} of 20, until ${formatDate(end_date, "long")}`;
}

function ChallengeView({ challenge }: { challenge: Challenge }) {
  const active = challenge.status === "active";
  return (
    <Page
      title={TITLE}
      description={`${statusText(challenge)}. ${challenge.split_name}, ${challenge.days_per_week} days a week.`}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/training">
              <CalendarDays aria-hidden /> Calendar
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/progress/report">
              <FileText aria-hidden /> Report
            </Link>
          </Button>
        </>
      }
    >
      <div className="space-y-8">
        {!active && (
          <StartChallenge
            title={challenge.status === "completed" ? "Ready for another 20 weeks?" : "Ready to begin again?"}
            body="A new challenge starts from your current profile, so update your days or equipment first if they changed."
          />
        )}
        <Notices notices={challenge.notices} />
        <BarbellProgress weeks={challenge.weeks} />
        <section aria-labelledby="months" className="space-y-4">
          <h2 id="months" className="text-2xl">
            Month by month
          </h2>
          {challenge.phases.map((phase) => (
            <PhaseSection
              key={phase.number}
              phase={phase}
              weeks={challenge.weeks.filter((week) => week.phase === phase.number)}
            />
          ))}
        </section>
        {active && <StopChallenge />}
      </div>
    </Page>
  );
}
