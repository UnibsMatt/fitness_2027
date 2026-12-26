import { Shuffle } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/layout/page";
import { RecipeImage } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useRecipes } from "@/features/recipes/hooks";
import type { Meal, RecipeSummary } from "@/types/api";
import { SLOT_LABELS } from "@/utils/format";

import { useChangeRecipe } from "../hooks";
import { recipeSlot } from "../recipe-slot";
import { useDebounced } from "../use-debounced";

function Options(props: { recipes: RecipeSummary[]; disabled: boolean; onPick: (id: string) => void }) {
  if (props.recipes.length === 0) {
    return <p className="py-6 text-muted-foreground">No suitable recipe matches. Try another word.</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {props.recipes.map((recipe) => (
        <li key={recipe.id}>
          <button
            type="button"
            disabled={props.disabled}
            onClick={() => props.onPick(recipe.id)}
            className="flex min-h-18 w-full items-center gap-4 rounded-[10px] py-2 text-left outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <RecipeImage recipe={recipe} className="size-14 shrink-0 rounded-full object-cover" />
            <span>
              <span className="block font-semibold">{recipe.title}</span>
              {recipe.total_minutes !== null && (
                <span className="block text-sm text-muted-foreground">{recipe.total_minutes} min</span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function RecipePicker({ meal }: { meal: Meal }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const q = useDebounced(text.trim());
  const recipes = useRecipes({ slot: recipeSlot(meal.slot), q }, open);
  const change = useChangeRecipe();
  const pick = (recipeId: string | null) =>
    change.mutate({ mealId: meal.id, recipeId }, { onSuccess: () => setOpen(false) });
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11">
          {meal.recipe ? "Change recipe" : "Pick a recipe"}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85dvh] flex-col">
        <DialogHeader>
          <DialogTitle>{SLOT_LABELS[meal.slot]}: pick a recipe</DialogTitle>
          <DialogDescription>Only recipes that follow your rules are listed.</DialogDescription>
        </DialogHeader>
        <Button variant="secondary" className="h-12" disabled={change.isPending} onClick={() => pick(null)}>
          <Shuffle aria-hidden /> {change.isPending ? "Changing…" : "Surprise me"}
        </Button>
        <Input
          type="search"
          className="h-11 shrink-0"
          aria-label="Search suitable recipes"
          placeholder="Search recipes"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="-mx-1 min-h-40 overflow-y-auto px-1">
          {recipes.isPending ? (
            <Skeleton className="h-40 w-full" />
          ) : recipes.isError ? (
            <ErrorState error={recipes.error} onRetry={() => void recipes.refetch()} />
          ) : (
            <Options
              recipes={recipes.data.filter((recipe) => recipe.id !== meal.recipe?.id && recipe.blocked_by.length === 0)}
              disabled={change.isPending}
              onPick={pick}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
