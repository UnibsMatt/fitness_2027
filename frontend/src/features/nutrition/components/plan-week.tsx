import { Check } from "lucide-react";
import { Link } from "react-router";

import { RecipeImage } from "@/components/plates";
import { recipeLang } from "@/features/recipes/english-only";
import type { Meal, MealPlanDay, Slot } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate, SLOT_LABELS, todayIso } from "@/utils/format";

import { nutritionText } from "../messages";
import { TrainingMark } from "./training-mark";

const SLOTS: Slot[] = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"];

const text = nutritionText.planWeek;

function MealCell({ meal }: { meal: Meal }) {
  return (
    <Link
      to={`/nutrition/meals/${meal.id}`}
      className="flex h-full flex-col items-center gap-2 rounded-control px-1.5 py-3 text-center text-sm leading-snug transition-colors hover:bg-raised"
    >
      <span className="relative">
        {meal.recipe ? (
          <RecipeImage
            recipe={meal.recipe}
            className={cn("size-16 rounded-full object-cover", meal.completed && "opacity-50")}
          />
        ) : (
          <span aria-hidden className="block size-16 rounded-full border-2 border-dashed border-border" />
        )}
        {meal.completed && (
          <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
            <Check aria-hidden className="size-4" />
            <span className="sr-only">{text.done}</span>
          </span>
        )}
      </span>
      {meal.recipe ? (
        <span lang={recipeLang(meal.recipe.source)} className="line-clamp-3" title={meal.recipe.title}>
          {meal.recipe.title}
        </span>
      ) : (
        <span className="text-muted-foreground">{text.noSafe}</span>
      )}
    </Link>
  );
}

/** The laid table: one column per day, one row per meal. */
export function PlanWeek({ days }: { days: MealPlanDay[] }) {
  const today = todayIso();
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{text.caption}</caption>
      <thead>
        <tr>
          <th className="w-22">
            <span className="sr-only">{text.meal}</span>
          </th>
          {days.map((day) => (
            <th
              key={day.date}
              scope="col"
              aria-current={day.date === today ? "date" : undefined}
              className={cn("rounded-t-[14px] px-1 pt-3 pb-2 align-top font-normal", day.date === today && "bg-card")}
            >
              <span className="block font-semibold">{formatDate(day.date, "weekday")}</span>
              <span className="block text-sm text-muted-foreground">{formatDate(day.date, "short")}</span>
              {day.is_training_day && (
                <span className="mt-1 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
                  <TrainingMark /> {text.training}
                </span>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {SLOTS.map((slot) => (
          <tr key={slot} className="border-t border-border">
            <th scope="row" className="pt-4 pr-2 text-left align-top text-sm font-normal text-muted-foreground">
              {SLOT_LABELS[slot]}
            </th>
            {days.map((day) => {
              const meal = day.meals.find((entry) => entry.slot === slot);
              return (
                <td key={day.date} className={cn("p-1 align-top", day.date === today && "bg-card")}>
                  {meal && <MealCell meal={meal} />}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
