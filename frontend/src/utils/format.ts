import { formatNumber, intlLocale, locale, messages } from "@/i18n";
import type { Allergen, FoodCategory, Slot } from "@/types/api";

export const SLOT_LABELS: Record<Slot, string> = messages(
  {
    breakfast: "Breakfast",
    morning_snack: "Morning snack",
    lunch: "Lunch",
    afternoon_snack: "Afternoon snack",
    dinner: "Dinner",
  },
  {
    breakfast: "Colazione",
    morning_snack: "Spuntino del mattino",
    lunch: "Pranzo",
    afternoon_snack: "Merenda",
    dinner: "Cena",
  },
);

export const CATEGORY_LABELS: Record<FoodCategory, string> = messages(
  {
    vegetables: "Vegetables",
    fruit: "Fruit",
    protein: "Protein",
    dairy: "Dairy",
    grains: "Grains",
    other: "Other",
  },
  {
    vegetables: "Verdura",
    fruit: "Frutta",
    protein: "Proteine",
    dairy: "Latticini",
    grains: "Cereali",
    other: "Altro",
  },
);

export const ALLERGEN_LABELS: Record<Allergen, string> = messages(
  {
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
  },
  {
    gluten: "Glutine",
    crustaceans: "Crostacei",
    eggs: "Uova",
    fish: "Pesce",
    peanuts: "Arachidi",
    soy: "Soia",
    milk: "Latte",
    nuts: "Frutta a guscio",
    celery: "Sedano",
    mustard: "Senape",
    sesame: "Sesamo",
    sulphites: "Solfiti",
    lupin: "Lupini",
    molluscs: "Molluschi",
  },
);

export const PHASE_NAMES: Record<number, string> = messages(
  {
    1: "Foundation",
    2: "Consistency",
    3: "Development",
    4: "Progression",
    5: "Consolidation",
  },
  {
    1: "Fondamenta",
    2: "Costanza",
    3: "Sviluppo",
    4: "Progressione",
    5: "Consolidamento",
  },
);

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
  return parse(iso).toLocaleDateString(intlLocale, DATE_STYLES[style]);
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
  if (grams >= 1000) return `${formatNumber(grams / 1000)} kg`;
  return `${formatNumber(grams, grams < 10 ? 1 : 0)} g`;
}

export function formatMinutes(minutes: number): string {
  const whole = Math.round(minutes);
  if (whole < 60) return `${whole} min`;
  const rest = whole % 60;
  return rest ? `${Math.floor(whole / 60)} h ${rest} min` : `${whole / 60} h`;
}

const TO_TASTE = locale === "it" ? "Quanto basta" : "To taste";

interface Amount {
  grams: number | null;
  unit_name: string | null;
  unit_grams: number | null;
  measure?: string;
}

/** "2 eggs (120 g)" when the food is counted in pieces, otherwise grams, otherwise the recipe's own wording. */
export function ingredientAmount({ grams, unit_name, unit_grams, measure }: Amount): string {
  if (grams === null) return measure || TO_TASTE;
  if (!unit_name || !unit_grams) return formatGrams(grams);
  const count = Math.round((grams / unit_grams) * 2) / 2;
  if (count < 0.5) return formatGrams(grams);
  const whole = Math.floor(count);
  const label = `${whole || ""}${count % 1 ? "½" : ""}`;
  return `${label} ${pieceName(unit_name, count > 1)} (${formatGrams(grams)})`;
}

/** Piece names travel in English, as in the food catalogue: [one, several]. */
const ITALIAN_PIECES: Record<string, [string, string]> = {
  apple: ["mela", "mele"],
  banana: ["banana", "banane"],
  cake: ["galletta", "gallette"],
  carrot: ["carota", "carote"],
  clove: ["spicchio", "spicchi"],
  date: ["dattero", "datteri"],
  egg: ["uovo", "uova"],
  fillet: ["filetto", "filetti"],
  kiwi: ["kiwi", "kiwi"],
  mandarin: ["mandarino", "mandarini"],
  "medium potato": ["patata media", "patate medie"],
  "medium tomato": ["pomodoro medio", "pomodori medi"],
  onion: ["cipolla", "cipolle"],
  orange: ["arancia", "arance"],
  peach: ["pesca", "pesche"],
  pear: ["pera", "pere"],
  slice: ["fetta", "fette"],
  tbsp: ["cucchiaio", "cucchiai"],
};

export function pieceName(name: string, several: boolean): string {
  if (locale === "it") return ITALIAN_PIECES[name]?.[several ? 1 : 0] ?? name;
  return several ? englishPlural(name) : name;
}

function englishPlural(word: string): string {
  if (/(s|x|ch|sh)$/.test(word)) return word.endsWith("s") && !word.endsWith("ss") ? word : `${word}es`;
  if (/[^aeiou]y$/.test(word)) return `${word.slice(0, -1)}ies`;
  return `${word}s`;
}
