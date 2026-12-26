import { Printer } from "lucide-react";
import { Link } from "react-router";

import { EmptyState, ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/i18n";
import { ApiError } from "@/services/client";
import type { FinalReport } from "@/types/api";
import { formatMinutes } from "@/utils/format";
import { percent } from "./chart-data";
import { useReport } from "./hooks";
import { Improvements } from "./report/improvements";
import { ReportMonths } from "./report/report-months";
import { useLightPrint } from "./report/use-light-print";
import { progressText } from "./messages";

const t = progressText.report;

export function ReportPage() {
  const { data, error, refetch } = useReport();
  if (data) return <Report report={data} />;
  if (error instanceof ApiError && error.status === 404) {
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
  if (error) {
    return (
      <Page title={t.title}>
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Page>
    );
  }
  return <PageSkeleton />;
}

function summary({ completed, planned, total_minutes, total_volume_kg, meal_adherence }: FinalReport) {
  return t.summary({
    completed,
    planned,
    time: total_minutes > 0 ? formatMinutes(total_minutes) : null,
    volume: total_volume_kg > 0 ? formatNumber(total_volume_kg, 0) : null,
    meals: percent(meal_adherence),
  });
}

function Report({ report }: { report: FinalReport }) {
  useLightPrint();
  return (
    <Page
      title={report.is_final ? t.finalTitle : t.midTitle}
      description={report.is_final ? t.finalNote : t.weeksDone(report.weeks_done)}
      actions={
        <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
          <Printer aria-hidden /> {t.print}
        </Button>
      }
    >
      <div className="max-w-3xl space-y-10">
        <p className="text-xl sm:text-2xl">{summary(report)}</p>
        {report.highlights.length > 0 && (
          <section aria-labelledby="highlights">
            <h2 id="highlights" className="mb-3 text-2xl">
              {t.highlights}
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              {report.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </section>
        )}
        <div className="break-inside-avoid">
          <ReportMonths phases={report.phases} />
        </div>
        <Improvements items={report.improvements} />
        {report.journal.length > 0 && (
          <section aria-labelledby="report-journal">
            <h2 id="report-journal" className="mb-3 text-2xl">
              {t.journal}
            </h2>
            <dl className="space-y-4">
              {report.journal.map((entry) => (
                <div key={entry.week_number} className="break-inside-avoid">
                  <dt className="font-semibold">{t.week(entry.week_number)}</dt>
                  <dd className="whitespace-pre-line">{entry.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </Page>
  );
}
