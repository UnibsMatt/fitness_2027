import type { ReactNode } from "react";

import type { ChallengeWeek, WeeklyReview } from "@/types/api";
import { formatDate } from "@/utils/format";
import { DECISION_COPY } from "./copy";
import { progressText } from "../messages";

const t = progressText.decision;

interface DecisionCardProps {
  review: WeeklyReview;
  nextWeek: ChallengeWeek | null;
  action?: ReactNode;
}

export function DecisionCard({ review, nextWeek, action }: DecisionCardProps) {
  const copy = nextWeek
    ? DECISION_COPY[review.decision]
    : t.last;
  return (
    <section aria-labelledby="decision" className="rounded-card border bg-card p-4 sm:p-6">
      <h2 id="decision" tabIndex={-1} className="text-2xl">
        {copy.title}
      </h2>
      <p className="mt-2">{copy.body}</p>
      {review.reasons.length > 0 && (
        <>
          <h3 className="mt-5 text-base">{t.why}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {review.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </>
      )}
      {nextWeek && (
        <p className="mt-5 text-muted-foreground">
          {t.nextWeek(nextWeek.number, formatDate(nextWeek.starts_on, "long"), nextWeek.planned, nextWeek.is_deload)}
        </p>
      )}
      {!review.submitted_by_user && (
        <p className="mt-2 text-muted-foreground">{t.fromLogs}</p>
      )}
      {action && <div className="mt-5 flex flex-wrap gap-2">{action}</div>}
    </section>
  );
}
