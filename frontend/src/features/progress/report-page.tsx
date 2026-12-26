import { Printer } from "lucide-react";
import { Link } from "react-router";

import { EmptyState, ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/services/client";
import type { FinalReport } from "@/types/api";
import { formatMinutes } from "@/utils/format";
import { percent } from "./chart-data";
import { useReport } from "./hooks";
import { Improvements } from "./report/improvements";
import { ReportMonths } from "./report/report-months";
import { useLightPrint } from "./report/use-light-print";

export function ReportPage() {
  const { data, error, refetch } = useReport();
  if (data) return <Report report={data} />;
  if (error instanceof ApiError && error.status === 404) {
    return (
      <Page title="Your report">
        <EmptyState
          title="No report yet"
          body="Your report grows with your challenge. Start one and come back any time."
          action={
            <Button asChild>
              <Link to="/challenge">Set up my challenge</Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (error) {
    return (
      <Page title="Your report">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </Page>
    );
  }
  return <PageSkeleton />;
}

function summary({ completed, planned, total_minutes, total_volume_kg, meal_adherence }: FinalReport) {
  const parts = [`You finished ${completed} of ${planned} workouts`];
  if (total_minutes > 0) parts.push(`trained for ${formatMinutes(total_minutes)}`);
  if (total_volume_kg > 0) parts.push(`moved ${Math.round(total_volume_kg).toLocaleString("en-GB")} kg in total`);
  const meals = percent(meal_adherence);
  return `${parts.join(", ")}.${meals ? ` You followed ${meals} of your planned meals.` : ""}`;
}

function Report({ report }: { report: FinalReport }) {
  useLightPrint();
  return (
    <Page
      title={report.is_final ? "Your 20 weeks" : "Your report so far"}
      description={report.is_final ? "The whole challenge, on one page." : `${report.weeks_done} of 20 weeks done.`}
      actions={
        <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
          <Printer aria-hidden /> Print or save as PDF
        </Button>
      }
    >
      <div className="max-w-3xl space-y-10">
        <p className="text-xl sm:text-2xl">{summary(report)}</p>
        {report.highlights.length > 0 && (
          <section aria-labelledby="highlights">
            <h2 id="highlights" className="mb-3 text-2xl">
              Worth remembering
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
              From your journal
            </h2>
            <dl className="space-y-4">
              {report.journal.map((entry) => (
                <div key={entry.week_number} className="break-inside-avoid">
                  <dt className="font-semibold">Week {entry.week_number}</dt>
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
