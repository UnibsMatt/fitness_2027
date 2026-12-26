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
import { challengeText } from "./messages";

const t = challengeText.page;

export function ChallengePage() {
  const { data: challenge, error, refetch } = useChallenge();
  if (challenge) return <ChallengeView challenge={challenge} />;
  if (challenge === null) {
    return (
      <Page title={t.title} description={t.intro}>
        <StartChallenge
          title={t.startTitle}
          body={t.startBody}
        />
      </Page>
    );
  }
  if (error) {
    return (
      <Page title={t.title}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Page>
    );
  }
  return <PageSkeleton />;
}

function statusText({ status, current_week, start_date, end_date }: Challenge) {
  if (status === "completed") return t.completed(formatDate(end_date, "long"));
  if (status === "stopped") return t.stopped;
  if (current_week === 0) return t.starts(formatDate(start_date, "long"));
  return t.current(current_week, formatDate(end_date, "long"));
}

function ChallengeView({ challenge }: { challenge: Challenge }) {
  const active = challenge.status === "active";
  return (
    <Page
      title={t.title}
      description={t.description(statusText(challenge), challenge.split_name, challenge.days_per_week)}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/training">
              <CalendarDays aria-hidden /> {t.calendar}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/progress/report">
              <FileText aria-hidden /> {t.report}
            </Link>
          </Button>
        </>
      }
    >
      <div className="space-y-8">
        {!active && (
          <StartChallenge
            title={challenge.status === "completed" ? t.another : t.again}
            body={t.againBody}
          />
        )}
        <Notices notices={challenge.notices} />
        <BarbellProgress weeks={challenge.weeks} />
        <section aria-labelledby="months" className="space-y-4">
          <h2 id="months" className="text-2xl">
            {t.monthByMonth}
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
