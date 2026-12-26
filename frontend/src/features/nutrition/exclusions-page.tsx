import { ErrorState, Page } from "@/components/layout/page";

import { ExclusionsForm } from "./components/exclusions-form";
import { ListSkeleton } from "./components/list-skeleton";
import { useExclusions } from "./hooks";
import { nutritionText } from "./messages";

export function ExclusionsPage() {
  const rules = useExclusions();
  return (
    <Page
      title={nutritionText.exclusions.title}
      description={nutritionText.exclusions.description}
    >
      {rules.isPending ? (
        <ListSkeleton />
      ) : rules.isError ? (
        <ErrorState error={rules.error} onRetry={() => void rules.refetch()} />
      ) : (
        <ExclusionsForm saved={rules.data} />
      )}
    </Page>
  );
}
