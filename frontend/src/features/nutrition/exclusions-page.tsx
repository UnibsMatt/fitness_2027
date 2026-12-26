import { ErrorState, Page } from "@/components/layout/page";

import { ExclusionsForm } from "./components/exclusions-form";
import { ListSkeleton } from "./components/list-skeleton";
import { useExclusions } from "./hooks";

export function ExclusionsPage() {
  const rules = useExclusions();
  return (
    <Page
      title="Allergies and foods to avoid"
      description="Both lists are strict. Nothing on them appears in your meals, and hidden ingredients count: leave out fish and anchovy paste goes too."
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
