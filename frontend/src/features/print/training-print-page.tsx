import { Link } from "react-router";

import { EmptyState, ErrorState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PrintPage } from "./print-page";
import { trainingPrintText as t } from "./training/messages";
import { PrintControls } from "./training/print-controls";
import { useTrainingPrint } from "./training/use-training-print";
import { WeekDocument } from "./training/week-document";

export function TrainingPrintPage() {
  const { challenge, weeks, week, span, choose, missing, failed } = useTrainingPrint();

  if (missing) {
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

  return (
    <PrintPage
      title={t.title}
      ready={!!weeks && !failed}
      controls={<PrintControls week={week} span={span} onChoose={choose} />}
      note={
        <>
          {t.changes} {t.safety}
          {challenge?.notices.map((notice) => (
            <span key={notice} className="mt-2 block font-semibold text-foreground">
              {notice}
            </span>
          ))}
        </>
      }
    >
      {failed ? (
        <ErrorState error={failed.error} onRetry={() => void failed.refetch()} />
      ) : weeks ? (
        weeks.map((item) => <WeekDocument key={item.week.number} item={item} />)
      ) : (
        <div role="status">
          <span className="sr-only">{t.loading}</span>
          <Skeleton className="h-64 rounded-card" />
        </div>
      )}
    </PrintPage>
  );
}
