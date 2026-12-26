/** Shapes returned by the API. Texts, names and titles arrive in the user's language. Dates are "YYYY-MM-DD"; weekdays are 0 = Monday to 6 = Sunday. */

export type Experience = "beginner" | "intermediate" | "advanced";
export type Diet = "omnivore" | "pescatarian" | "vegetarian" | "vegan";
export type Budget = "low" | "medium" | "high";
export type GymAccess = "full_gym" | "home" | "both";
export type Goal = "build_strength" | "build_muscle" | "general_fitness" | "endurance" | "mobility" | "build_habit";
export type Equipment =
  | "dumbbells" | "barbell" | "rack" | "bench" | "kettlebell" | "machines" | "cables" | "bands" | "pullup_bar";
export type Allergen =
  | "gluten" | "crustaceans" | "eggs" | "fish" | "peanuts" | "soy" | "milk" | "nuts"
  | "celery" | "mustard" | "sesame" | "sulphites" | "lupin" | "molluscs";
export type Slot = "breakfast" | "morning_snack" | "lunch" | "afternoon_snack" | "dinner";
export type FoodCategory = "vegetables" | "fruit" | "protein" | "dairy" | "grains" | "other";
export type Decision = "recover" | "hold" | "progress";
export type ReminderKind = "workout" | "meal_plan" | "sunday_prep" | "log_workout" | "weekly_review";

export interface User { id: string; email: string; onboarded: boolean; locale: "en" | "it" | null }

export interface ProfileInput {
  first_name: string;
  date_of_birth: string;
  sex: "female" | "male" | "other" | null;
  height_cm: number;
  weight_kg: number | null; // must be null for minors
  experience: Experience;
  goals: Goal[]; // at least one
  gym_access: GymAccess;
  equipment: Equipment[];
  days_per_week: 3 | 4 | 5;
  training_weekdays: number[]; // exactly days_per_week entries
  session_minutes: 30 | 45 | 60 | 75 | 90 | 105 | 120; // 90 or more at a gym, unless age or health allows less
  needs_professional_review: boolean; // the user reports a condition, injury, pregnancy or medication
  guardian_confirmed: boolean; // must be true for ages 14-17; under 14 is rejected
  diet: Diet;
  allergies: { allergen: Allergen; kind: "allergy" | "intolerance" }[];
  exclusions: string[]; // free text: "mushrooms", "fish", "pesce"
  budget: Budget;
  max_prep_minutes: number; // 15-120, total prep + cook time on weekdays
  servings: number; // 1-8 people
  portion_scale: 1 | 1.25 | 1.5;
  pantry: string[]; // food keys
  timezone: string;
}
/** What the user's age and health answers allow. The UI must follow these flags. */
export interface SafetyPolicy {
  is_minor: boolean;
  show_energy: boolean; // false: never render kcal anywhere
  allow_body_metrics: boolean; // false: hide weight and waist inputs and charts
  notices: string[]; // show on profile, challenge and first workout
}
export interface Profile extends ProfileInput {
  age: number;
  reminders: Record<ReminderKind, boolean>;
  policy: SafetyPolicy;
}

export interface Exercise {
  id: string; key: string; name: string; pattern: string; muscles: string[]; equipment: string[];
  level: 1 | 2 | 3; load_kind: "bodyweight" | "dumbbell" | "barbell" | "machine" | "band";
  unit: "reps" | "seconds"; description: string; technique: string[]; caution: string;
  available: boolean; // the user has the equipment and experience for it
}
export type WorkoutStatus = "planned" | "started" | "completed" | "missed"; // missed = past and not completed
export interface WorkoutSummary {
  id: string; title: string; scheduled_on: string; status: WorkoutStatus; week_number: number; phase: number;
  is_deload: boolean; exercise_count: number; set_count: number; completed_sets: number; estimated_minutes: number;
}
export interface WorkoutSet { set_number: number; amount: number; weight_kg: number | null }
export interface WorkoutExercise {
  id: string; position: number; exercise: Exercise; target_sets: number; target_min: number; target_max: number;
  rest_seconds: number;
  suggested_weight_kg: number | null; // only ever derived from the user's own logged sets
  suggestion: string; // always present, e.g. "Pick a load you could lift 4 more times."
  previous: { date: string; sets: WorkoutSet[] } | null;
  sets: WorkoutSet[]; // logged so far
}
export interface WorkoutLogInput { duration_minutes: number; effort: number; energy: number; had_pain: boolean; notes: string }
export interface Workout extends WorkoutSummary {
  started_at: string | null; completed_at: string | null; exercises: WorkoutExercise[]; log: WorkoutLogInput | null; notices: string[];
}

export interface ReviewMetrics {
  planned: number; completed: number; missed: number; set_completion: number | null; // ratios are 0-1
  avg_effort: number | null; avg_energy: number | null; avg_recovery: number | null; avg_sleep: number | null;
  meal_adherence: number | null; pain_reported: boolean; volume_kg: number;
}
export interface WeeklyReview {
  week_number: number; submitted_by_user: boolean; energy: number | null; recovery: number | null; difficulty: number | null;
  journal: string; metrics: ReviewMetrics; decision: Decision; reasons: string[];
}
export interface ReviewInput { energy: number; recovery: number; difficulty: number; journal: string } // scores 1-5
export interface ReviewScreen { week: ChallengeWeek; can_submit: boolean; metrics: ReviewMetrics; review: WeeklyReview | null; next_week: ChallengeWeek | null }

export interface ChallengeWeek {
  number: number; phase: number; starts_on: string; ends_on: string; is_deload: boolean; status: "done" | "current" | "upcoming";
  planned: number; completed: number; adaptation: Decision | null; adaptation_reasons: string[];
}
export interface Phase { number: number; name: string; summary: string; goals: string[] }
export interface Challenge {
  id: string; status: "active" | "completed" | "stopped"; start_date: string; end_date: string; current_week: number; // 0 before the start
  split_name: string; days_per_week: number; phases: Phase[]; weeks: ChallengeWeek[]; notices: string[];
}

export interface Nutrients {
  energy_kcal: number | null; // null when policy.show_energy is false
  protein_g: number | null; carbs_g: number | null; fat_g: number | null; fiber_g: number | null;
}
/** verified: straight from a source record. estimated: summed from ingredients. partial: some ingredients have no data. */
export type NutritionBasis = "verified" | "estimated" | "partial" | "unavailable";
export interface Nutrition extends Nutrients { basis: NutritionBasis }
export interface Food {
  id: string; key: string; name: string; name_it: string; category: FoodCategory; allergens: Allergen[];
  allergens_verified: boolean; color: string; unit_name: string | null; unit_grams: number | null; source: "usda" | "open_food_facts";
  source_ref: string; per_100g: Nutrients; blocked_by: string[]; // why this user cannot have it; empty = allowed
}
export interface Ingredient {
  id: string; food_id: string | null; name: string; grams: number | null; measure: string; // measure: original text if any
  unit_name: string | null; unit_grams: number | null; color: string; category: FoodCategory; allergens: Allergen[];
}
export interface RecipeSummary {
  id: string; title: string; title_it: string; slots: ("breakfast" | "snack" | "lunch" | "dinner")[]; total_minutes: number | null;
  cost: 1 | 2 | 3; tags: string[]; image_url: string | null; colors: { color: string; share: number }[]; // for the drawn plate
  source: "fiveplate" | "themealdb"; nutrition: Nutrition; favorite: boolean; blocked_by: string[];
}
export interface Recipe extends RecipeSummary {
  prep_minutes: number | null; cook_minutes: number | null; steps: string[]; ingredients: Ingredient[]; source_url: string | null;
  make_ahead: string | null; fridge_days: number | null; freezable: boolean; fresh_note: string | null;
  substitutes: Record<string, { food_id: string; name: string }[]>; // by ingredient id; already safe for this user
}
export interface Meal {
  id: string; slot: Slot; date: string; completed: boolean; customized: boolean; recipe: RecipeSummary | null; // null: nothing safe fits
  ingredients: Ingredient[]; nutrition: Nutrition;
}
export interface MealDetail extends Meal { full_recipe: Recipe | null }
export interface MealPlanDay { date: string; is_training_day: boolean; meals: Meal[]; nutrition: Nutrition }
export interface MealPlan { id: string; week_start: string; servings: number; days: MealPlanDay[]; notes: string[] }

export interface ShoppingItem {
  id: string; name: string; category: FoodCategory; grams: number | null; unit_name: string | null; unit_grams: number | null;
  note: string; checked: boolean; is_manual: boolean; in_pantry: boolean;
}
export interface ShoppingList { id: string; week_start: string; items: ShoppingItem[] }
export type PrepStage = "wash" | "long_cook" | "batch_cook" | "assemble" | "store";
export interface PrepTask {
  id: string; stage: PrepStage; title: string; detail: string; storage: string; start_minute: number; minutes: number; checked: boolean;
}
export interface PrepPlan {
  week_start: string; prep_day: string; // the Sunday before
  total_minutes: number; tasks: PrepTask[]; fresh: { food: string; days: string[] }[]; storage_tips: string[];
  daily: { date: string; meals: { slot: Slot; title: string; status: "ready" | "finish" | "fresh"; note: string }[] }[];
}

/** Whole weeks for the printed pages. */
export interface TrainingPrintWeek { week: ChallengeWeek; workouts: Workout[] }
export interface RecipesPrintWeek { plan: MealPlan; recipes: Recipe[] } // every recipe in the plan once

export interface DailyLog {
  date: string; water_ml: number; notes: string; weight_kg: number | null; waist_cm: number | null; sleep_hours: number | null;
  energy: number | null; recovery: number | null; soreness: number | null; // 1-5
}
export interface Dashboard {
  date: string; first_name: string; policy: SafetyPolicy;
  challenge: { status: string; current_week: number; phase: number; phase_name: string; is_deload: boolean; weeks: ChallengeWeek[] } | null;
  workout: Workout | null; next_workout: WorkoutSummary | null; meals: Meal[]; nutrition: Nutrition | null; log: DailyLog;
  week: { planned: number; completed: number; remaining: number; rest_days: string[]; shopping_total: number; shopping_checked: number };
  review_due: number | null; // week number
}

export interface ProgressOverview {
  weeks: { number: number; phase: number; planned: number; completed: number; volume_kg: number; meal_adherence: number | null }[];
  recovery: { date: string; sleep_hours: number | null; energy: number | null; recovery: number | null }[];
  habits: { key: "workouts" | "meals" | "water" | "sleep_log"; label: string; rate: number }[]; // last 28 days, 0-1
  records: { exercise_id: string; exercise: string; best_weight_kg: number | null; best_amount: number; unit: "reps" | "seconds"; date: string }[];
  exercises: { id: string; name: string }[]; // those with logged sets
  body: { date: string; weight_kg: number | null; waist_cm: number | null }[]; // empty when not allowed
  streak_weeks: number;
}
export interface ExerciseHistory {
  exercise: Exercise; sessions: { date: string; week_number: number; best_weight_kg: number | null; best_amount: number; volume_kg: number }[];
}
export interface FinalReport {
  is_final: boolean; weeks_done: number; planned: number; completed: number; total_volume_kg: number; total_minutes: number;
  phases: { number: number; name: string; planned: number; completed: number; avg_recovery: number | null }[];
  improvements: { exercise: string; unit: string; first_amount: number; first_weight_kg: number | null; last_amount: number; last_weight_kg: number | null }[];
  meal_adherence: number | null; journal: { week_number: number; text: string }[]; highlights: string[];
}
export interface AppNotification { id: string; kind: ReminderKind | "report"; title: string; body: string; link: string; read: boolean; created_at: string }
