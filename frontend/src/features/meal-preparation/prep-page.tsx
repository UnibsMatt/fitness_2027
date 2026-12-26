import { Link } from "react-router";

import { EmptyState, ErrorState, Page } from "@/components/layout/page";
import { ProgressDisc } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/features/nutrition/components/list-skeleton";
import { WeekNav } from "@/features/nutrition/components/week-nav";
import { useWeek } from "@/features/nutrition/use-week";
import type { PrepPlan } from "@/types/api";
import { formatDate, formatMinutes } from "@/utils/format";

import { DailyChecklist } from "./components/daily-checklist";
import { FreshAndTips } from "./components/fresh-and-tips";
import { PrepTimeline } from "./components/prep-timeline";
import { usePrepPlan } from "./hooks";
import { prepWeek } from "./prep-time";

function PrepContent({ plan, week }: { plan: PrepPlan; week: string }) {
  const done = plan.tasks.filter((task) => task.checked).length;
  return (
    <div className="grid gap-12">
      {plan.tasks.length > 0 ? (
        <>
          <div className="flex items-center gap-5">
            <ProgressDisc value={done / plan.tasks.length} label={`${done} of ${plan.tasks.length} tasks done`} size={96}>
              <span className="display text-xl tabular-nums">
                {done}/{plan.tasks.length}
              </span>
            </ProgressDisc>
            <p className="text-lg">
              <span className="block font-semibold">{formatDate(plan.prep_day, "long")}</span>
              <span className="text-muted-foreground">
                {done === plan.tasks.length ? "All done. Enjoy the week." : `About ${formatMinutes(plan.total_minutes)} in the kitchen`}
              </span>
            </p>
          </div>
          <PrepTimeline tasks={plan.tasks} week={week} />
        </>
      ) : (
        <EmptyState title="Nothing to cook ahead" body="Every meal this week is quick enough to make on the day." />
      )}
      <FreshAndTips plan={plan} />
      <DailyChecklist daily={plan.daily} week={week} />
    </div>
  );
}

export function PrepPage() {
  const [week, setWeek] = useWeek(prepWeek());
  const prep = usePrepPlan(week);
  return (
    <Page title="Sunday prep" description="One session, and most of the week's cooking is behind you.">
      <div className="grid gap-6">
        <WeekNav week={week} onChange={setWeek} />
        {prep.isPending ? (
          <ListSkeleton />
        ) : prep.isError ? (
          <ErrorState error={prep.error} onRetry={() => void prep.refetch()} />
        ) : prep.data ? (
          <PrepContent plan={prep.data} week={week} />
        ) : (
          <EmptyState
            title="No meals to prepare yet"
            body="Plan this week's meals first. The prep list is made from them."
            action={
              <Button asChild>
                <Link to={`/nutrition?week=${week}`}>Go to meals</Link>
              </Button>
            }
          />
        )}
      </div>
    </Page>
  );
}
