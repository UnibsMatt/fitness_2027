import { useSearchParams } from "react-router";

import { EmptyState, ErrorState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { PrintLink } from "@/features/print/print-link";
import type { MealPlan } from "@/types/api";
import { addDays, mondayOf, todayIso } from "@/utils/format";

import { ListSkeleton } from "./components/list-skeleton";
import { PlanDay } from "./components/plan-day";
import { PlanLinks } from "./components/plan-links";
import { PlanWeek } from "./components/plan-week";
import { RegenerateDialog } from "./components/regenerate-dialog";
import { WeekNav } from "./components/week-nav";
import { useCreateMealPlan, useMealPlan } from "./hooks";
import { nutritionText } from "./messages";
import { useWeek } from "./use-week";
import { useWide } from "./use-wide";

const text = nutritionText.planPage;

function Plan({ plan }: { plan: MealPlan }) {
  const wide = useWide();
  const [params, setParams] = useSearchParams();
  const selectDay = (day: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set("day", day);
        return next;
      },
      { replace: true },
    );
  return (
    <>
      {plan.notes.length > 0 && (
        <section aria-label={text.notes} className="rounded-card border border-border bg-card p-4">
          <ul className="grid max-w-[70ch] gap-2">
            {plan.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}
      {wide ? (
        <PlanWeek days={plan.days} />
      ) : (
        <PlanDay days={plan.days} selected={params.get("day") ?? todayIso()} onSelect={selectDay} />
      )}
    </>
  );
}

function NoPlan({ week }: { week: string }) {
  const create = useCreateMealPlan(week);
  if (addDays(week, 6) < todayIso()) {
    return <EmptyState title={text.pastTitle} body={text.pastBody} />;
  }
  return (
    <EmptyState
      title={text.emptyTitle}
      body={text.emptyBody}
      action={
        <Button size="lg" disabled={create.isPending} onClick={() => create.mutate(false)}>
          {create.isPending ? nutritionText.common.planning : text.planWeek}
        </Button>
      }
    />
  );
}

export function MealPlanPage() {
  const [week, setWeek] = useWeek();
  const plan = useMealPlan(week);
  const isPast = week < mondayOf(todayIso());
  return (
    <Page
      title={text.title}
      description={text.description}
      actions={
        <>
          <PrintLink to="/print/recipes" />
          {plan.data && !isPast && <RegenerateDialog week={week} />}
        </>
      }
    >
      <div className="grid gap-6">
        <WeekNav week={week} onChange={setWeek} />
        {plan.isPending ? (
          <ListSkeleton />
        ) : plan.isError ? (
          <ErrorState error={plan.error} onRetry={() => void plan.refetch()} />
        ) : plan.data ? (
          <Plan plan={plan.data} />
        ) : (
          <NoPlan week={week} />
        )}
        <PlanLinks week={week} />
      </div>
    </Page>
  );
}
