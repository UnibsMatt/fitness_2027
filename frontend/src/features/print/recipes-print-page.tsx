import { ErrorState } from "@/components/layout/page";
import { Skeleton } from "@/components/ui/skeleton";

import { PrintPage } from "./print-page";
import { Choices } from "./recipes/components/choices";
import { SafetyNote } from "./recipes/components/safety-note";
import { WeekDocument } from "./recipes/components/week-document";
import { bookText } from "./recipes/messages";
import { useRecipeBook } from "./recipes/use-recipe-book";

const text = bookText.page;

export function RecipesPrintPage() {
  const { next, weeks, chooseStart, chooseWeeks, prepare, checking, waiting, book } = useRecipeBook();
  const data = waiting ? undefined : book.data;
  return (
    <PrintPage
      title={text.title}
      ready={data !== undefined}
      note={data && <SafetyNote rules={data.rules} />}
      controls={
        <Choices
          next={next}
          weeks={weeks}
          onStart={chooseStart}
          onWeeks={chooseWeeks}
          onPrepare={waiting && !checking ? prepare : null}
        />
      }
    >
      {(checking || (!waiting && book.isFetching && !data)) && (
        <div role="status" className="print:hidden">
          <span className="sr-only">{text.preparing}</span>
          <Skeleton className="h-64 rounded-card" />
        </div>
      )}
      {!waiting && book.isError && !book.isFetching && (
        <ErrorState error={book.error} onRetry={() => void book.refetch()} />
      )}
      {data?.weeks.map((week) => <WeekDocument key={week.plan.id} week={week} />)}
    </PrintPage>
  );
}
