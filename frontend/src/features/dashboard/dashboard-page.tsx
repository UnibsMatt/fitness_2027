import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

import { ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import type { Dashboard } from "@/types/api";
import { formatDate } from "@/utils/format";

import { DailyLog } from "./components/daily-log";
import { TodayHero } from "./components/today-hero";
import { TodayMeals } from "./components/today-meals";
import { WeekOverview } from "./components/week-overview";
import { useDashboard } from "./hooks";
import { dashboardText as t } from "./messages";

function ReviewDue({ week }: { week: number }) {
  return (
    <Link
      to={`/review/${week}`}
      className="group flex min-h-16 items-center justify-between gap-4 rounded-card border bg-raised px-4 py-3 sm:px-8"
    >
      <span>
        <span className="block font-semibold group-hover:underline">{t.reviewWeek(week)}</span>
        <span className="block text-sm text-muted-foreground">{t.reviewHint}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0" />
    </Link>
  );
}

function position(date: string, challenge: Dashboard["challenge"]): string {
  if (!challenge || challenge.current_week === 0) return date;
  return t.position(date, challenge.current_week, challenge.weeks.length, challenge.phase_name);
}

export function DashboardPage() {
  const dashboard = useDashboard();
  if (dashboard.isPending) return <PageSkeleton />;
  if (dashboard.isError) {
    return (
      <Page title={t.today}>
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      </Page>
    );
  }
  const today = dashboard.data;
  return (
    <Page title={t.greeting(today.first_name)} description={position(formatDate(today.date, "long"), today.challenge)}>
      <div className="grid gap-10">
        <div className="grid gap-3">
          {today.review_due !== null && <ReviewDue week={today.review_due} />}
          <TodayHero today={today} />
        </div>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-start lg:gap-14">
          <TodayMeals meals={today.meals} nutrition={today.nutrition} />
          <DailyLog key={today.date} log={today.log} bodyMetrics={today.policy.allow_body_metrics} />
        </div>
        <WeekOverview week={today.week} date={today.date} />
      </div>
    </Page>
  );
}
