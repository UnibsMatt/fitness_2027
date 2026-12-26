import { ArrowLeftRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Ingredient, MealDetail } from "@/types/api";
import { ALLERGEN_LABELS, ingredientAmount } from "@/utils/format";

import { useChangeIngredient } from "../hooks";
import { GramsField } from "./grams-field";

type Substitute = { food_id: string; name: string };

function SwapMenu(props: { ingredient: Ingredient; options: Substitute[]; disabled: boolean; onSwap: (id: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          disabled={props.disabled}
          aria-label={`Swap ${props.ingredient.name}`}
        >
          <ArrowLeftRight aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {props.options.map((option) => (
          <DropdownMenuItem key={option.food_id} className="min-h-11" onSelect={() => props.onSwap(option.food_id)}>
            {option.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MealIngredients({ meal }: { meal: MealDetail }) {
  const change = useChangeIngredient(meal.id);
  const substitutes = meal.full_recipe?.substitutes ?? {};
  return (
    <section aria-labelledby="ingredients-title">
      <h2 id="ingredients-title" className="text-xl">
        Ingredients
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        For one person. Change an amount or swap an ingredient: every swap offered follows your rules, and your shopping list updates for everyone you cook for.
      </p>
      <ul className="mt-3 divide-y divide-border" aria-busy={change.isPending}>
        {meal.ingredients.map((ingredient) => {
          const options = substitutes[ingredient.id] ?? [];
          return (
            <li key={ingredient.id} className="flex min-h-16 items-center gap-3 py-2">
              <span
                aria-hidden
                className="size-4 shrink-0 rounded-full border border-border"
                style={{ backgroundColor: ingredient.color }}
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{ingredient.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {[
                    ingredientAmount(ingredient),
                    ingredient.allergens.map((allergen) => ALLERGEN_LABELS[allergen]).join(", "),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              {options.length > 0 && (
                <SwapMenu
                  ingredient={ingredient}
                  options={options}
                  disabled={change.isPending}
                  onSwap={(food_id) => change.mutate({ ingredientId: ingredient.id, change: { food_id } })}
                />
              )}
              {ingredient.grams !== null && (
                <GramsField
                  key={`${ingredient.food_id}-${ingredient.grams}`}
                  name={ingredient.name}
                  grams={ingredient.grams}
                  disabled={change.isPending}
                  onCommit={(grams, reset) =>
                    change.mutate({ ingredientId: ingredient.id, change: { grams } }, { onError: reset })
                  }
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
