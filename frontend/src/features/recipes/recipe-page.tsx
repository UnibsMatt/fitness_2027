import { useParams } from "react-router";

import { ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { RecipeImage } from "@/components/plates";
import { BackLink } from "@/features/nutrition/components/back-link";
import { NutritionPanel } from "@/features/nutrition/components/nutrition-panel";
import { TraceWarning } from "@/features/nutrition/components/trace-warning";
import type { Recipe } from "@/types/api";
import { ALLERGEN_LABELS, ingredientAmount } from "@/utils/format";

import { AddToPlanDialog } from "./components/add-to-plan-dialog";
import { BlockedNote } from "./components/blocked-note";
import { FavoriteButton } from "./components/favorite-button";
import { RecipeFacts } from "./components/recipe-facts";
import { RecipeSteps } from "./components/recipe-steps";
import { recipeLang, TitleLang } from "./english-only";
import { useRecipe } from "./hooks";
import { recipesText } from "./messages";

const text = recipesText.page;

function Ingredients({ recipe }: { recipe: Recipe }) {
  const allergens = [...new Set(recipe.ingredients.flatMap((ingredient) => ingredient.allergens))];
  return (
    <section aria-labelledby="ingredients-title">
      <h2 id="ingredients-title" className="text-xl">
        {text.ingredients}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{text.onePerson}</p>
      <ul className="mt-3 divide-y divide-border">
        {recipe.ingredients.map((ingredient) => (
          <li key={ingredient.id} className="flex items-baseline justify-between gap-4 py-2.5">
            <span className="font-medium">{ingredient.name}</span>
            <span className="shrink-0 text-right text-muted-foreground tabular-nums">{ingredientAmount(ingredient)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3">
        {allergens.length > 0
          ? text.contains(allergens.map((allergen) => ALLERGEN_LABELS[allergen]).join(", "))
          : text.noAllergens}
      </p>
      <TraceWarning className="mt-1" />
    </section>
  );
}

function RecipeContent({ recipe }: { recipe: Recipe }) {
  return (
    <div className="grid gap-8">
      <BlockedNote reasons={recipe.blocked_by} />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <div className="grid content-start gap-6">
          <RecipeImage recipe={recipe} className="mx-auto aspect-square w-full max-w-80 rounded-full object-cover" />
          <RecipeFacts recipe={recipe} />
          <div className="flex flex-wrap gap-2">
            {recipe.blocked_by.length === 0 && <AddToPlanDialog recipe={recipe} />}
            <FavoriteButton recipe={recipe} />
          </div>
          <NutritionPanel nutrition={recipe.nutrition} />
        </div>
        <div className="grid content-start gap-10">
          <Ingredients recipe={recipe} />
          <RecipeSteps recipe={recipe} />
        </div>
      </div>
    </div>
  );
}

export function RecipePage() {
  const { id = "" } = useParams();
  const recipe = useRecipe(id);
  if (recipe.isPending) return <PageSkeleton />;
  const back = <BackLink to="/recipes" label={recipesText.title} />;
  if (recipe.isError) {
    return (
      <Page title={text.title} actions={back}>
        <ErrorState error={recipe.error} onRetry={() => void recipe.refetch()} />
      </Page>
    );
  }
  const { title, title_it } = recipe.data;
  return (
    <TitleLang lang={recipeLang(recipe.data.source)}>
      <Page title={title} description={title_it !== title ? title_it : undefined} actions={back}>
        <RecipeContent recipe={recipe.data} />
      </Page>
    </TitleLang>
  );
}
