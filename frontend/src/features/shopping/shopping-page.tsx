import { Link } from "react-router";

import { EmptyState, ErrorState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/features/nutrition/components/list-skeleton";
import { WeekNav } from "@/features/nutrition/components/week-nav";
import { useWeek } from "@/features/nutrition/use-week";

import { ShoppingChecklist } from "./components/shopping-checklist";
import { useShoppingList } from "./hooks";

export function ShoppingPage() {
  const [week, setWeek] = useWeek();
  const list = useShoppingList(week);
  return (
    <Page title="Shopping list" description="Everything your planned meals need, by section.">
      <div className="grid gap-6">
        <WeekNav week={week} onChange={setWeek} />
        {list.isPending ? (
          <ListSkeleton />
        ) : list.isError ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : list.data ? (
          <ShoppingChecklist key={list.data.id} list={list.data} week={week} />
        ) : (
          <EmptyState
            title="No list for this week"
            body="The list is made from your meals. Plan the week and it fills itself."
            action={
              <Button asChild>
                <Link to={`/nutrition?week=${week}`}>Go to meals</Link>
              </Button>
            }
          />
        )}
      </div>
    </Page>
  );
}
