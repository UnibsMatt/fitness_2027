import type { Budget, Diet, Equipment, Experience, Goal, GymAccess } from "@/types/api";
import { optionText as t } from "./messages";
import { SESSION_LENGTHS } from "./schema";

export interface Option<Value> {
  value: Value;
  label: string;
  hint?: string;
}

/** One option per value, labelled from a dictionary that has the values as keys, in its order. */
function fromKeys<Value extends string>(labels: Record<Value, string>, hints: Partial<Record<Value, string>> = {}): Option<Value>[] {
  return (Object.keys(labels) as Value[]).map((value) => ({ value, label: labels[value], hint: hints[value] }));
}

export const SEXES: Option<"female" | "male" | "other" | null>[] = [
  { value: "female", label: t.sex.female },
  { value: "male", label: t.sex.male },
  { value: "other", label: t.sex.other },
  { value: null, label: t.sex.none },
];
export const GOALS = fromKeys<Goal>(t.goals);
export const EXPERIENCES = fromKeys<Experience>(t.experience, t.experienceHint);
export const GYM_ACCESS = fromKeys<GymAccess>(t.gym);
export const EQUIPMENT = fromKeys<Equipment>(t.equipment);
export const DAYS_PER_WEEK: Option<3 | 4 | 5>[] = [
  { value: 3, label: t.days.three },
  { value: 4, label: t.days.four },
  { value: 5, label: t.days.five },
];
const { mon, tue, wed, thu, fri, sat, sun } = t.weekdays;
export const WEEKDAYS: Option<number>[] = [mon, tue, wed, thu, fri, sat, sun].map((label, value) => ({ value, label }));
export const SESSION_MINUTES = SESSION_LENGTHS.map((value) => ({ value, label: `${value} min` }));
export const DIETS = fromKeys<Diet>(t.diet, t.dietHint);
export const BUDGETS = fromKeys<Budget>(t.budget);
export const PORTIONS: Option<1 | 1.25 | 1.5>[] = [
  { value: 1, label: t.portion.standard },
  { value: 1.25, label: t.portion.larger },
  { value: 1.5, label: t.portion.largest },
];
/** Staples people usually have; the values are food keys from the catalogue. */
export const PANTRY = fromKeys<string>(t.pantry);

export const labelOf = <Value,>(options: Option<Value>[], value: Value) => options.find((option) => option.value === value)?.label ?? "";
