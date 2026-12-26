import { EmptyState, ErrorState, Page } from "@/components/layout/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ListSkeleton } from "@/features/nutrition/components/list-skeleton";
import { useDebounced } from "@/features/nutrition/use-debounced";

import { DiscoverTab } from "./components/discover-tab";
import { RecipeFilters } from "./components/recipe-filters";
import { RecipeGrid } from "./components/recipe-grid";
import { useRecipes } from "./hooks";
import { useRecipeFilters } from "./use-recipe-filters";

function Catalogue() {
  const [filters, change] = useRecipeFilters();
  const q = useDebounced(filters.q?.trim());
  const recipes = useRecipes({ ...filters, q });
  return (
    <div className="grid gap-8">
      <RecipeFilters filters={filters} onChange={change} />
      {recipes.isPending ? (
        <ListSkeleton />
      ) : recipes.isError ? (
        <ErrorState error={recipes.error} onRetry={() => void recipes.refetch()} />
      ) : recipes.data.length === 0 ? (
        <EmptyState
          title="No recipe matches"
          body={
            filters.favorites
              ? "Tap the heart on a recipe to keep it here, or loosen the other filters."
              : "Loosen a filter, or look for something new under Discover."
          }
        />
      ) : (
        <RecipeGrid recipes={recipes.data} />
      )}
    </div>
  );
}

export function RecipesPage() {
  return (
    <Page title="Recipes" description="Everything here can go straight onto your week.">
      <Tabs defaultValue="catalogue">
        <TabsList className="max-w-sm">
          <TabsTrigger value="catalogue">Recipes</TabsTrigger>
          <TabsTrigger value="discover">Discover</TabsTrigger>
        </TabsList>
        <TabsContent value="catalogue" className="pt-2">
          <Catalogue />
        </TabsContent>
        <TabsContent value="discover" className="pt-2">
          <DiscoverTab />
        </TabsContent>
      </Tabs>
    </Page>
  );
}
