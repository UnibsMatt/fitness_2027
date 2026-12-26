import { useState } from "react";
import { Link, useParams } from "react-router";

import { EmptyState, ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { PainAdvice } from "@/features/training/workout/pain-advice";
import type { ReviewScreen } from "@/types/api";
import { formatDate } from "@/utils/format";
import { useReview, useReviewWeek } from "./hooks";
import { DecisionCard } from "./review/decision-card";
import { PastReviews } from "./review/past-reviews";
import { ReviewForm } from "./review/review-form";
import { WeekNumbers } from "./review/week-numbers";

const TITLE = "Weekly review";

export function ReviewPage() {
  const requested = Number(useParams().week);
  const isRequested = Number.isInteger(requested) && requested >= 1 && requested <= 20;
  const due = useReviewWeek(!isRequested);
  const week = isRequested ? requested : due.data;

  if (!isRequested && due.error) {
    return (
      <Page title={TITLE}>
        <ErrorState error={due.error} onRetry={() => void due.refetch()} />
      </Page>
    );
  }
  if (week === null) {
    return (
      <Page title={TITLE}>
        <EmptyState
          title="Nothing to review yet"
          body="Your first review opens during week 1 of your challenge."
          action={
            <Button asChild>
              <Link to="/challenge">See my challenge</Link>
            </Button>
          }
        />
      </Page>
    );
  }
  return week === undefined ? <PageSkeleton /> : <WeekReview key={week} week={week} />;
}

function WeekReview({ week }: { week: number }) {
  const { data, error, refetch } = useReview(week);
  if (error) {
    return (
      <Page title={TITLE}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Page>
    );
  }
  return data ? <ReviewContent screen={data} /> : <PageSkeleton />;
}

function ReviewContent({ screen }: { screen: ReviewScreen }) {
  const { week, metrics, review, can_submit, next_week } = screen;
  const [editing, setEditing] = useState(false);
  const showForm = can_submit && (editing || !review?.submitted_by_user);
  return (
    <Page
      title={`Week ${week.number} review`}
      description={`${formatDate(week.starts_on, "short")} to ${formatDate(week.ends_on, "short")}${week.is_deload ? ", a deload week" : ""}`}
    >
      <div data-phase={week.phase} className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          {metrics.pain_reported && <PainAdvice />}
          {showForm ? (
            <ReviewForm week={week.number} review={review} onSaved={() => setEditing(false)} />
          ) : review ? (
            <>
              <DecisionCard
                review={review}
                nextWeek={next_week}
                action={
                  <>
                    <Button asChild>
                      <Link to={next_week ? `/training?view=week&week=${next_week.number}` : "/progress/report"}>
                        {next_week ? "See next week" : "Open my report"}
                      </Link>
                    </Button>
                    {can_submit && (
                      <Button variant="outline" onClick={() => setEditing(true)}>
                        Change my answers
                      </Button>
                    )}
                  </>
                }
              />
              {review.journal && (
                <blockquote className="rounded-card border bg-card p-4 whitespace-pre-line sm:p-6">{review.journal}</blockquote>
              )}
            </>
          ) : (
            <EmptyState title="This review isn't open" body={closedText(week.status)} />
          )}
          <section aria-labelledby="week-numbers">
            <h2 id="week-numbers" className="mb-3 text-xl">
              Your week in numbers
            </h2>
            <WeekNumbers metrics={metrics} />
          </section>
        </div>
        <PastReviews currentWeek={week.number} />
      </div>
    </Page>
  );
}

function closedText(status: ReviewScreen["week"]["status"]) {
  if (status === "done") return "The week has closed and the plan has moved on. The next review is a fresh chance to say how it went.";
  return "It opens towards the end of the week. Until then, train, eat and rest.";
}
