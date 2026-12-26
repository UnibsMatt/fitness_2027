import { ArrowLeft, Check } from "lucide-react";
import { Link, useParams } from "react-router";

import { EmptyState, ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { RecipeImage } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { FavoriteButton } from "@/features/recipes/components/favorite-button";
import { RecipeFacts } from "@/features/recipes/components/recipe-facts";
import { RecipeSteps } from "@/features/recipes/components/recipe-steps";
import type { MealDetail } from "@/types/api";
import { formatDate, mondayOf, SLOT_LABELS } from "@/utils/format";

import { MealIngredients } from "./components/meal-ingredients";
import { NutritionPanel } from "./components/nutrition-panel";
import { RecipePicker } from "./components/recipe-picker";
import { TraceWarning } from "./components/trace-warning";
import { useCompleteMeal, useMeal } from "./hooks";

function DoneButton({ meal }: { meal: MealDetail }) {
  const complete = useCompleteMeal();
  return (
    <Button
      className="h-11"
      variant={meal.completed ? "secondary" : "default"}
      aria-pressed={meal.completed}
      onClick={() => complete.mutate({ id: meal.id, completed: !meal.completed })}
    >
      {meal.completed && <Check aria-hidden />}
      {meal.completed ? "Done" : "Mark as done"}
    </Button>
  );
}

function MealContent({ meal }: { meal: MealDetail }) {
  const { recipe, full_recipe: full } = meal;
  if (!recipe) {
    return (
      <EmptyState
        title="No safe recipe for this meal"
        body="Nothing in the catalogue fits your rules here. Pick a recipe yourself, find a new one under Recipes, or review your rules."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <RecipePicker meal={meal} />
            <Button asChild variant="ghost" className="h-11">
              <Link to="/nutrition/exclusions">Review your rules</Link>
            </Button>
          </div>
        }
      />
    );
  }
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
      <div className="grid content-start gap-6">
        <RecipeImage recipe={recipe} className="mx-auto aspect-square w-full max-w-80 rounded-full object-cover" />
        <RecipeFacts recipe={recipe} />
        <div className="flex flex-wrap gap-2">
          <DoneButton meal={meal} />
          <RecipePicker meal={meal} />
          <FavoriteButton recipe={recipe} />
        </div>
        <NutritionPanel nutrition={meal.nutrition} />
      </div>
      <div className="grid content-start gap-10">
        <MealIngredients meal={meal} />
        <TraceWarning className="-mt-6" />
        {full && <RecipeSteps recipe={full} />}
      </div>
    </div>
  );
}

export function MealPage() {
  const { id = "" } = useParams();
  const meal = useMeal(id);
  if (meal.isPending) return <PageSkeleton />;
  if (meal.isError) {
    return (
      <Page title="Meal">
        <ErrorState error={meal.error} onRetry={() => void meal.refetch()} />
      </Page>
    );
  }
  const { slot, date, recipe } = meal.data;
  return (
    <>
      <Link
        to={`/nutrition?week=${mondayOf(date)}&day=${date}`}
        className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" /> Meals
      </Link>
      <Page title={recipe?.title ?? SLOT_LABELS[slot]} description={`${SLOT_LABELS[slot]}, ${formatDate(date, "long")}`}>
        <MealContent meal={meal.data} />
      </Page>
    </>
  );
}
