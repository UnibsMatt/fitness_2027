import { Dumbbell } from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";

import { EmptyState, ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PrintLink } from "@/features/print/print-link";
import type { Challenge, WorkoutSummary } from "@/types/api";
import { todayIso } from "@/utils/format";
import { buildWeeks, currentWeekNumber } from "./calendar/calendar-logic";
import { MonthView } from "./calendar/month-view";
import { PhaseNav } from "./calendar/phase-nav";
import { Upcoming } from "./calendar/upcoming";
import { WeekView } from "./calendar/week-view";
import { useCalendar, useChallenge } from "./hooks";
import { trainingText } from "./messages";

const t = trainingText.calendar;

export function CalendarPage() {
  const challenge = useChallenge();
  const range = challenge.data ? { start: challenge.data.start_date, end: challenge.data.end_date } : null;
  const calendar = useCalendar(range);

  const failed = challenge.error ? challenge : calendar.error ? calendar : null;

  if (failed) {
    return (
      <Page title={t.title}>
        <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
      </Page>
    );
  }
  if (challenge.data === null) {
    return (
      <Page title={t.title}>
        <EmptyState
          title={t.emptyTitle}
          body={t.emptyBody}
          action={
            <Button asChild>
              <Link to="/challenge">{t.setUp}</Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (!challenge.data || !calendar.data) return <PageSkeleton />;
  return <Calendar challenge={challenge.data} workouts={calendar.data} />;
}

function Calendar({ challenge, workouts }: { challenge: Challenge; workouts: WorkoutSummary[] }) {
  const today = todayIso();
  const weeks = useMemo(() => buildWeeks(challenge, workouts, today), [challenge, workouts, today]);

  // The view lives in the URL so that coming back from a workout lands on the same week.
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "week" ? "week" : "month";
  const requested = Number(params.get("week"));
  const week = weeks.find((item) => item.number === requested) ?? weeks.find((item) => item.number === currentWeekNumber(weeks, today));
  if (!week) return null;

  const show = (nextView: string, nextWeek: number) =>
    setParams({ view: nextView, week: String(nextWeek) }, { replace: true });
  const monthWeeks = weeks.filter((item) => item.phase === week.phase);
  const visible = view === "month" ? monthWeeks : [week];
  const before = weeks.filter((item) => item.number < (visible[0]?.number ?? 0)).at(-1);
  const after = weeks.find((item) => item.number > (visible.at(-1)?.number ?? 0));

  return (
    <Page
      title={t.title}
      description={t.description(challenge.split_name, challenge.days_per_week)}
      actions={
        <>
          <PrintLink to={`/print/training?week=${week.number}&weeks=${view === "month" ? 4 : 1}`} />
          <Button asChild variant="outline">
            <Link to="/training/exercises">
              <Dumbbell aria-hidden /> {t.exercises}
            </Link>
          </Button>
        </>
      }
    >
      <div data-phase={week.phase} className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <Tabs value={view} onValueChange={(next) => show(next, week.number)} className="grid min-w-0 content-start gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TabsList aria-label={t.view}>
              <TabsTrigger value="month">{t.month}</TabsTrigger>
              <TabsTrigger value="week">{t.week}</TabsTrigger>
            </TabsList>
            <Button variant="ghost" onClick={() => show(view, currentWeekNumber(weeks, today))}>
              {t.goToToday}
            </Button>
          </div>
          <PhaseNav
            challenge={challenge}
            weeks={visible}
            unit={view}
            canGoBack={before !== undefined}
            canGoForward={after !== undefined}
            onStep={(direction) => {
              const target = direction === 1 ? after : before;
              if (target) show(view, target.number);
            }}
          />
          <TabsContent value="month">
            <MonthView weeks={monthWeeks} onOpenWeek={(number) => show("week", number)} />
          </TabsContent>
          <TabsContent value="week">
            <WeekView week={week} today={today} />
          </TabsContent>
        </Tabs>
        <Upcoming weeks={weeks} today={today} />
      </div>
    </Page>
  );
}
