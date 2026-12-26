import { Link } from "react-router";

import { EmptyState, ErrorState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/features/nutrition/components/list-skeleton";
import { WeekNav } from "@/features/nutrition/components/week-nav";
import { useWeek } from "@/features/nutrition/use-week";

import { ShoppingChecklist } from "./components/shopping-checklist";
import { useShoppingList } from "./hooks";
import { shoppingText } from "./messages";

const text = shoppingText.page;

export function ShoppingPage() {
  const [week, setWeek] = useWeek();
  const list = useShoppingList(week);
  return (
    <Page title={text.title} description={text.description}>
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
            title={text.noneTitle}
            body={text.noneBody}
            action={
              <Button asChild>
                <Link to={`/nutrition?week=${week}`}>{text.goToMeals}</Link>
              </Button>
            }
          />
        )}
      </div>
    </Page>
  );
}
