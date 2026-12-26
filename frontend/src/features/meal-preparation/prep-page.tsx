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
import { prepText } from "./messages";
import { prepWeek } from "./prep-time";

const text = prepText.page;

function PrepContent({ plan, week }: { plan: PrepPlan; week: string }) {
  const done = plan.tasks.filter((task) => task.checked).length;
  return (
    <div className="grid gap-12">
      {plan.tasks.length > 0 ? (
        <>
          <div className="flex items-center gap-5">
            <ProgressDisc value={done / plan.tasks.length} label={text.tasksDone(done, plan.tasks.length)} size={96}>
              <span className="display text-xl tabular-nums">
                {done}/{plan.tasks.length}
              </span>
            </ProgressDisc>
            <p className="text-lg">
              <span className="block font-semibold">{formatDate(plan.prep_day, "long")}</span>
              <span className="text-muted-foreground">
                {done === plan.tasks.length ? text.allDone : text.about(formatMinutes(plan.total_minutes))}
              </span>
            </p>
          </div>
          <PrepTimeline tasks={plan.tasks} week={week} />
        </>
      ) : (
        <EmptyState title={text.nothingTitle} body={text.nothingBody} />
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
    <Page title={text.title} description={text.description}>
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
            title={text.noneTitle}
            body={text.noneBody}
            action={
              <Button asChild>
                <Link to={`/nutrition?week=${week}`}>{text.goToMeals}</Link>
              </Button>
            }
          />
        )}
      </div>
    </Page>
  );
}
