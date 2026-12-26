# Build ownership (temporary, deleted before delivery)
Only write inside your own paths. If you need a change elsewhere, say so in your final report. Do not git commit. Do not stop
processes or containers you did not start. The contract is docs/API.md + frontend/src/types/api.ts + docs/DESIGN.md: follow it exactly.

| Owner | Paths |
|---|---|
| lead | backend core, models, migrations, auth, profile, training, challenge, reviews, progress, notifications, backend/app/main.py, docs |
| backend-food | backend/app/integrations/**, backend/app/services/{nutrition,recipes}/**, backend/app/api/{nutrition,recipes,meal_plans,shopping}.py, backend/app/schemas/nutrition.py, backend/app/repositories/{foods,recipes,meal_plans}.py, backend/tests/food/** |
| ui-core | frontend/* config, src/{app,components,hooks,services,utils,styles,routes}, src/features/{auth,onboarding,dashboard,challenges,profile} |
| ui-training | src/features/{training,progress} |
| ui-food | src/features/{nutrition,recipes,meal-preparation,shopping} |
| infra | docker-compose*.yml, .env.example, **/Dockerfile, .dockerignore, nginx/**, README.md, .gitignore, .gitattributes, .github/** |

## Shared frontend surface (ui-core creates this FIRST, within its first minutes; others import it)
- `@/` alias = src. `@/utils/cn` -> `cn()`. `@/utils/format` -> `formatDate(iso, "short"|"long"|"weekday")`, `formatGrams(g)`, `formatMinutes(m)`, `ingredientAmount({grams,unit_name,unit_grams,measure})`, `todayIso()`, `addDays(iso,n)`, `mondayOf(iso)` (local date strings, never toISOString), `SLOT_LABELS`, `CATEGORY_LABELS`, `ALLERGEN_LABELS`, `PHASE_NAMES`.
- `@/services/client` -> `api.get<T>(path, params?)`, `api.post/put/patch<T>(path, body?)`, `api.delete<T>(path, body?)`; paths like "/workouts/1"; throws `ApiError {status, message}`; handles CSRF and one refresh.
- shadcn/ui in `@/components/ui/`: button (variants default, secondary, outline, ghost, destructive; sizes default, sm, lg, icon), card, badge, checkbox, dialog, drawer-less `sheet`, input, label, progress, select, skeleton, slider, switch, tabs, textarea, tooltip, dropdown-menu, `sonner` (use `toast` from "sonner").
- `@/components/layout/page` -> `<Page title description? actions? >`, `<ErrorState error onRetry>`, `<EmptyState title body action?>`, `<PageSkeleton>`.
- `@/components/plates` -> `<BarbellProgress weeks>`, `<DishPlate colors size?>`, `<ProgressDisc value(0-1) label size?>{center}</ProgressDisc>`, `<RecipeImage recipe className?>` (photo or DishPlate).
- `@/components/nutrition-line` -> `<NutritionLine nutrition>` (kcal only when not null; labels estimated/verified/partial).
- `@/components/charts/chart` -> `<ChartFrame title description table>` (card with title, chart as children, and a table view toggle), `chartTheme` (axis, grid, tooltip props for Recharts), `phaseColor(n)` -> CSS var string.
- `@/components/score-input` -> `<ScoreInput label value onChange low high>` (1-5).
- `@/hooks/use-profile` -> `useProfile()` (react-query, key ["profile"]).
- Query keys start with the resource: ["workout", id], ["calendar", ...], ["dashboard"], ["meal-plan", week], ["meal", id], ["recipes", ...], ["shopping", week], ["prep", week], ["progress"], ["reviews"], ["challenge"], ["notifications"]. Mutations invalidate everything they touch, including ["dashboard"].
- UI libs: radix-ui, lucide-react, react-router, @tanstack/react-query, react-hook-form, zod, recharts, sonner.

## Pages (named exports, lazy-loaded by src/routes)
| Route | Export | File |
|---|---|---|
| /login /register /forgot-password /reset-password | LoginPage RegisterPage ForgotPasswordPage ResetPasswordPage | features/auth/pages/* |
| /onboarding | OnboardingPage | features/onboarding/onboarding-page |
| / | DashboardPage | features/dashboard/dashboard-page |
| /profile /settings | ProfilePage SettingsPage | features/profile/* |
| /challenge | ChallengePage | features/challenges/challenge-page |
| /training | CalendarPage | features/training/calendar-page |
| /training/workouts/:id | WorkoutPage | features/training/workout-page |
| /training/exercises (and /:id) | ExerciseLibraryPage, ExercisePage | features/training/exercise-library-page, exercise-page |
| /nutrition | MealPlanPage | features/nutrition/meal-plan-page |
| /nutrition/exclusions | ExclusionsPage | features/nutrition/exclusions-page |
| /nutrition/lookup | FoodLookupPage | features/nutrition/food-lookup-page |
| /nutrition/meals/:id | MealPage | features/nutrition/meal-page |
| /recipes, /recipes/:id | RecipesPage RecipePage | features/recipes/* (kebab-case file names) |
| /prep | PrepPage | features/meal-preparation/prep-page |
| /shopping | ShoppingPage | features/shopping/shopping-page |
| /progress, /progress/report | ProgressPage ReportPage | features/progress/progress-page, report-page |
| /review and /review/:week | ReviewPage | features/progress/review-page |

Rest timer: `features/training/rest-timer.tsx` exports `<RestTimer seconds onDone?>`, reused on the dashboard.
