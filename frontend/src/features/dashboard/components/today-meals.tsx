import { Link } from "react-router";

import { NutritionLine } from "@/components/nutrition-line";
import { RecipeImage } from "@/components/plates";
import { Button } from "@/components/ui/button";
import { DoneCheck } from "@/features/nutrition/components/done-check";
import { EmptySlot } from "@/features/nutrition/components/empty-slot";
import type { Dashboard, Meal } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatMinutes, SLOT_LABELS } from "@/utils/format";
import { mealsText as t } from "../messages";

const SHOWN = 5;

function ingredientText({ ingredients }: Meal): string {
  const names = ingredients.slice(0, SHOWN).map((ingredient) => ingredient.name);
  const more = ingredients.length - names.length;
  const listed = names.join(", ");
  return more > 0 ? t.andMore(listed, more) : listed;
}

function MealCard({ meal }: { meal: Meal }) {
  const { recipe } = meal;
  if (!recipe) return <EmptySlot meal={meal} />;
  const time = recipe.total_minutes === null ? "" : `, ${formatMinutes(recipe.total_minutes)}`;
  return (
    <div className="flex items-start gap-3 py-4 sm:gap-5">
      <RecipeImage
        recipe={recipe}
        className={cn("aspect-square w-18 shrink-0 rounded-full sm:w-28", meal.completed && "opacity-50")}
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">
          {SLOT_LABELS[meal.slot]}
          {time}
        </p>
        <h3 className={cn("text-lg", meal.completed && "text-muted-foreground")}>
          <Link to={`/nutrition/meals/${meal.id}`} className="inline-block py-1 hover:underline">
            {recipe.title}
          </Link>
        </h3>
        <p className="mb-1.5 text-sm">{ingredientText(meal)}</p>
        <NutritionLine nutrition={meal.nutrition} />
      </div>
      <DoneCheck meal={meal} />
    </div>
  );
}

export function TodayMeals({ meals, nutrition }: Pick<Dashboard, "meals" | "nutrition">) {
  const done = meals.filter((meal) => meal.completed).length;
  return (
    <section aria-labelledby="today-meals">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="today-meals" className="text-2xl">
          {t.title}
        </h2>
        {meals.length > 0 && (
          <p className="text-muted-foreground tabular-nums">
            {t.done(done, meals.length)}
          </p>
        )}
      </div>
      {meals.length === 0 ? (
        <div className="mt-3 grid justify-items-start gap-4 border-t py-5">
          <p className="max-w-[50ch] text-muted-foreground">
            {t.empty}
          </p>
          <Button asChild variant="secondary">
            <Link to="/nutrition">{t.plan}</Link>
          </Button>
        </div>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-border border-y">
            {meals.map((meal) => (
              <li key={meal.id}>
                <MealCard meal={meal} />
              </li>
            ))}
          </ul>
          {nutrition && (
            <div className="mt-4">
              <p className="text-sm font-semibold">{t.wholeDay}</p>
              <NutritionLine nutrition={nutrition} />
            </div>
          )}
        </>
      )}
    </section>
  );
}
