import type { Allergen, FoodCategory, Slot } from "@/types/api";

export const SLOT_LABELS: Record<Slot, string> = {
  breakfast: "Breakfast",
  morning_snack: "Morning snack",
  lunch: "Lunch",
  afternoon_snack: "Afternoon snack",
  dinner: "Dinner",
};

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  vegetables: "Vegetables",
  fruit: "Fruit",
  protein: "Protein",
  dairy: "Dairy",
  grains: "Grains",
  other: "Other",
};

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  gluten: "Gluten",
  crustaceans: "Crustaceans",
  eggs: "Eggs",
  fish: "Fish",
  peanuts: "Peanuts",
  soy: "Soy",
  milk: "Milk",
  nuts: "Tree nuts",
  celery: "Celery",
  mustard: "Mustard",
  sesame: "Sesame",
  sulphites: "Sulphites",
  lupin: "Lupin",
  molluscs: "Molluscs",
};

export const PHASE_NAMES: Record<number, string> = {
  1: "Foundation",
  2: "Consistency",
  3: "Development",
  4: "Progression",
  5: "Consolidation",
};

const DATE_STYLES = {
  short: { day: "numeric", month: "short" },
  long: { weekday: "long", day: "numeric", month: "long" },
  weekday: { weekday: "short" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

/** Dates travel as local "YYYY-MM-DD" strings; going through UTC would shift the day for some users. */
function parse(iso: string): Date {
  const [year = 1970, month = 1, day = 1] = iso.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toIso(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDate(iso: string, style: keyof typeof DATE_STYLES = "short"): string {
  return parse(iso).toLocaleDateString("en-GB", DATE_STYLES[style]);
}

export function todayIso(): string {
  return toIso(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = parse(iso);
  date.setDate(date.getDate() + days);
  return toIso(date);
}

export function mondayOf(iso: string): string {
  return addDays(iso, -((parse(iso).getDay() + 6) % 7));
}

export function formatGrams(grams: number): string {
  if (grams >= 1000) return `${Number((grams / 1000).toFixed(2))} kg`;
  return `${grams < 10 ? Number(grams.toFixed(1)) : Math.round(grams)} g`;
}

export function formatMinutes(minutes: number): string {
  const whole = Math.round(minutes);
  if (whole < 60) return `${whole} min`;
  const rest = whole % 60;
  return rest ? `${Math.floor(whole / 60)} h ${rest} min` : `${whole / 60} h`;
}

interface Amount {
  grams: number | null;
  unit_name: string | null;
  unit_grams: number | null;
  measure?: string;
}

/** "2 eggs (120 g)" when the food is counted in pieces, otherwise grams, otherwise the recipe's own wording. */
export function ingredientAmount({ grams, unit_name, unit_grams, measure }: Amount): string {
  if (grams === null) return measure || "To taste";
  if (!unit_name || !unit_grams) return formatGrams(grams);
  const count = Math.round((grams / unit_grams) * 2) / 2;
  if (count < 0.5) return formatGrams(grams);
  const whole = Math.floor(count);
  const label = `${whole || ""}${count % 1 ? "½" : ""}`;
  return `${label} ${count > 1 ? plural(unit_name) : unit_name} (${formatGrams(grams)})`;
}

function plural(word: string): string {
  if (/(s|x|ch|sh)$/.test(word)) return word.endsWith("s") && !word.endsWith("ss") ? word : `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}
