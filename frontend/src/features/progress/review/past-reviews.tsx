import { Link } from "react-router";

import { Skeleton } from "@/components/ui/skeleton";
import { useReviews } from "../hooks";
import { DECISION_COPY } from "./copy";
import { progressText } from "../messages";

const t = progressText.past;

export function PastReviews({ currentWeek }: { currentWeek: number }) {
  const { data, error, refetch } = useReviews();
  const reviews = data?.filter((review) => review.week_number !== currentWeek).toSorted((a, b) => b.week_number - a.week_number);
  return (
    <section aria-labelledby="past-reviews">
      <h2 id="past-reviews" className="mb-3 text-xl">
        {t.title}
      </h2>
      {error ? (
        <p role="alert">
          {t.failed}{" "}
          <button type="button" className="min-h-11 underline" onClick={() => void refetch()}>
            {t.retry}
          </button>
        </p>
      ) : !reviews ? (
        <Skeleton className="h-32 rounded-card" />
      ) : reviews.length === 0 ? (
        <p className="text-muted-foreground">{t.empty}</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-card border bg-card">
          {reviews.map((review) => (
            <li key={review.week_number}>
              <Link to={`/review/${review.week_number}`} className="block px-4 py-3 hover:bg-raised">
                <span className="font-semibold">{t.week(review.week_number)}</span>
                <span className="block text-sm text-muted-foreground">
                  {t.line(review.metrics.completed, review.metrics.planned, DECISION_COPY[review.decision].title)}
                </span>
                {review.journal && <span className="mt-1 line-clamp-2 text-sm">{review.journal}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
