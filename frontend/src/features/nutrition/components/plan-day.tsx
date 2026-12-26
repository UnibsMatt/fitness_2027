import { Link } from "react-router";

import { NutritionLine } from "@/components/nutrition-line";
import { RecipeImage } from "@/components/plates";
import { recipeLang } from "@/features/recipes/english-only";
import type { Meal, MealPlanDay } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate, SLOT_LABELS } from "@/utils/format";

import { nutritionText } from "../messages";
import { DayPicker } from "./day-picker";
import { DoneCheck } from "./done-check";
import { EmptySlot } from "./empty-slot";
import { TrainingMark } from "./training-mark";

function MealRow({ meal }: { meal: Meal }) {
  if (!meal.recipe) return <EmptySlot meal={meal} />;
  return (
    <div className="flex items-center gap-2 py-3">
      <Link
        to={`/nutrition/meals/${meal.id}`}
        className="flex min-w-0 flex-1 items-center gap-4 rounded-control"
      >
        <RecipeImage recipe={meal.recipe} className="size-18 shrink-0 rounded-full object-cover" />
        <span className="min-w-0">
          <span className="block text-sm text-muted-foreground">
            {SLOT_LABELS[meal.slot]}
            {meal.customized && nutritionText.planDay.changed}
          </span>
          <span
            lang={recipeLang(meal.recipe.source)}
            className={cn("block font-semibold leading-snug", meal.completed && "text-muted-foreground")}
          >
            {meal.recipe.title}
          </span>
          {meal.recipe.total_minutes !== null && (
            <span className="block text-sm text-muted-foreground">{nutritionText.common.minutes(meal.recipe.total_minutes)}</span>
          )}
        </span>
      </Link>
      <DoneCheck meal={meal} />
    </div>
  );
}

interface PlanDayProps {
  days: MealPlanDay[];
  selected: string;
  onSelect: (date: string) => void;
}

export function PlanDay({ days, selected, onSelect }: PlanDayProps) {
  const day = days.find((entry) => entry.date === selected) ?? days[0];
  if (!day) return null;
  return (
    <div className="grid gap-5">
      <DayPicker days={days} selected={day.date} onSelect={onSelect} />
      <section aria-labelledby="plan-day-title">
        <h2 id="plan-day-title" className="text-xl">
          {formatDate(day.date, "long")}
        </h2>
        {day.is_training_day && (
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <TrainingMark /> {nutritionText.planDay.trainingDay}
          </p>
        )}
        <ul className="mt-2 divide-y divide-border">
          {day.meals.map((meal) => (
            <li key={meal.id}>
              <MealRow meal={meal} />
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t border-border pt-4">
          <h3 className="text-sm text-muted-foreground">{nutritionText.planDay.wholeDay}</h3>
          <NutritionLine nutrition={day.nutrition} />
        </div>
      </section>
    </div>
  );
}
