import type { Budget, Diet, Equipment, Experience, Goal, GymAccess } from "@/types/api";

export interface Option<Value> {
  value: Value;
  label: string;
  hint?: string;
}

export const SEXES: Option<"female" | "male" | "other" | null>[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
  { value: null, label: "Rather not say" },
];
export const GOALS: Option<Goal>[] = [
  { value: "build_strength", label: "Get stronger" },
  { value: "build_muscle", label: "Build muscle" },
  { value: "general_fitness", label: "Feel fitter" },
  { value: "endurance", label: "Last longer" },
  { value: "mobility", label: "Move more freely" },
  { value: "build_habit", label: "Make it a habit" },
];
export const EXPERIENCES: Option<Experience>[] = [
  { value: "beginner", label: "New to it", hint: "Never trained with weights, or back after a long break" },
  { value: "intermediate", label: "Some experience", hint: "Training regularly for six months or more" },
  { value: "advanced", label: "Experienced", hint: "Years of regular lifting with solid technique" },
];
export const GYM_ACCESS: Option<GymAccess>[] = [
  { value: "full_gym", label: "At a gym" },
  { value: "home", label: "At home" },
  { value: "both", label: "Both" },
];
export const EQUIPMENT: Option<Equipment>[] = [
  { value: "dumbbells", label: "Dumbbells" },
  { value: "barbell", label: "Barbell" },
  { value: "rack", label: "Squat rack" },
  { value: "bench", label: "Bench" },
  { value: "kettlebell", label: "Kettlebell" },
  { value: "machines", label: "Machines" },
  { value: "cables", label: "Cables" },
  { value: "bands", label: "Bands" },
  { value: "pullup_bar", label: "Pull-up bar" },
];
export const DAYS_PER_WEEK: Option<3 | 4 | 5>[] = [
  { value: 3, label: "3 days" },
  { value: 4, label: "4 days" },
  { value: 5, label: "5 days" },
];
export const WEEKDAYS: Option<number>[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, value) => ({ value, label }));
export const SESSION_MINUTES: Option<30 | 45 | 60 | 75 | 90>[] = ([30, 45, 60, 75, 90] as const).map((value) => ({ value, label: `${value} min` }));
export const DIETS: Option<Diet>[] = [
  { value: "omnivore", label: "Everything" },
  { value: "pescatarian", label: "Pescatarian", hint: "Fish, no meat" },
  { value: "vegetarian", label: "Vegetarian", hint: "No meat or fish" },
  { value: "vegan", label: "Vegan", hint: "Plants only" },
];
export const BUDGETS: Option<Budget>[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];
export const PORTIONS: Option<1 | 1.25 | 1.5>[] = [
  { value: 1, label: "Standard" },
  { value: 1.25, label: "Larger" },
  { value: 1.5, label: "Largest" },
];
/** Staples people usually have; the values are food keys from the catalogue. */
export const PANTRY: Option<string>[] = [
  { value: "olive_oil", label: "Olive oil" },
  { value: "salt", label: "Salt" },
  { value: "black_pepper", label: "Black pepper" },
  { value: "garlic", label: "Garlic" },
  { value: "onion", label: "Onions" },
  { value: "pasta", label: "Pasta" },
  { value: "rice", label: "Rice" },
  { value: "oats", label: "Oats" },
  { value: "flour", label: "Flour" },
  { value: "stock", label: "Vegetable stock" },
  { value: "tomato_passata", label: "Crushed tomatoes" },
  { value: "balsamic", label: "Balsamic vinegar" },
  { value: "soy_sauce", label: "Soy sauce" },
  { value: "mustard", label: "Mustard" },
  { value: "honey", label: "Honey" },
  { value: "oregano", label: "Dried oregano" },
  { value: "cinnamon", label: "Cinnamon" },
  { value: "paprika", label: "Paprika" },
];

export const labelOf = <Value,>(options: Option<Value>[], value: Value) => options.find((option) => option.value === value)?.label ?? "";
