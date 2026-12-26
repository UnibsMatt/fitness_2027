import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import type { ChallengeWeek, Decision } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate } from "@/utils/format";

const ADAPTATION: Record<Decision, string> = {
  recover: "Made lighter after your last review",
  hold: "Kept steady after your last review",
  progress: "Stepped up after your last review",
};

function doneText(week: ChallengeWeek) {
  return week.status === "upcoming" ? `${week.planned} workouts` : `${week.completed} of ${week.planned} done`;
}

export function WeekRow({ week }: { week: ChallengeWeek }) {
  const current = week.status === "current";
  return (
    <li className={cn("px-4 py-2", current && "bg-raised")} aria-current={current ? "step" : undefined}>
      <Link
        to={`/training?view=week&week=${week.number}`}
        className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 hover:underline"
      >
        <span className="font-semibold">Week {week.number}</span>
        <span className="text-sm text-muted-foreground">
          {formatDate(week.starts_on, "short")} to {formatDate(week.ends_on, "short")}
        </span>
        {current && <Badge>Now</Badge>}
        {week.is_deload && <Badge variant="outline">Recovery week</Badge>}
        <span className="ml-auto text-sm tabular-nums">{doneText(week)}</span>
      </Link>
      {week.adaptation && (
        <div className="pb-2 text-sm text-muted-foreground">
          <p>{ADAPTATION[week.adaptation]}</p>
          {week.adaptation_reasons.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {week.adaptation_reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
