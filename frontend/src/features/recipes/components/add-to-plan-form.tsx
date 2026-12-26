import { useState } from "react";
import { Link } from "react-router";

import { ErrorState } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useChangeRecipe, useMealPlan } from "@/features/nutrition/hooks";
import type { Recipe, Slot } from "@/types/api";
import { addDays, formatDate, mondayOf, SLOT_LABELS, todayIso } from "@/utils/format";

import { recipesText } from "../messages";
import { planSlots } from "../recipe-options";

const text = recipesText.addToPlan;

interface PickProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Pick<T extends string>({ id, label, value, options, onChange }: PickProps<T>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={(next) => onChange(next as T)}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/** Today and the days left in this week, then all of next week. */
function upcomingDays() {
  const today = todayIso();
  const end = addDays(mondayOf(today), 13);
  const days: { value: string; label: string }[] = [];
  for (let date = today; date <= end; date = addDays(date, 1)) {
    days.push({ value: date, label: date === today ? text.today : formatDate(date, "long") });
  }
  return days;
}

export function AddToPlanForm({ recipe, onDone }: { recipe: Recipe; onDone: () => void }) {
  const slots = planSlots(recipe);
  const [days] = useState(upcomingDays);
  const [date, setDate] = useState(todayIso);
  const [slot, setSlot] = useState<Slot>(slots[0] ?? "dinner");
  const week = mondayOf(date);
  const plan = useMealPlan(week);
  const change = useChangeRecipe();
  const meal = plan.data?.days.find((day) => day.date === date)?.meals.find((entry) => entry.slot === slot);

  return (
    <div className="grid gap-5">
      <Pick id="plan-day" label={text.day} value={date} options={days} onChange={setDate} />
      <Pick
        id="plan-slot"
        label={text.meal}
        value={slot}
        options={slots.map((value) => ({ value, label: SLOT_LABELS[value] }))}
        onChange={setSlot}
      />
      {plan.isPending ? (
        <Skeleton className="h-12" />
      ) : plan.isError ? (
        <ErrorState error={plan.error} onRetry={() => void plan.refetch()} />
      ) : !meal ? (
        <p>
          {text.noPlan}{" "}
          <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to={`/nutrition?week=${week}`}>
            {text.planFirst}
          </Link>
        </p>
      ) : (
        <>
          <p className="text-muted-foreground" aria-live="polite">
            {meal.completed
              ? text.alreadyDone
              : meal.recipe
                ? text.replaces(meal.recipe.title)
                : text.empty}
          </p>
          <Button
            disabled={meal.completed || change.isPending}
            onClick={() => change.mutate({ mealId: meal.id, recipeId: recipe.id }, { onSuccess: onDone })}
          >
            {change.isPending ? text.adding : text.add}
          </Button>
        </>
      )}
    </div>
  );
}
