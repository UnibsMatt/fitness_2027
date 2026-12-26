# API contract

All paths start with `/api`. Bodies and responses are snake_case JSON. Response shapes are the interfaces in
`frontend/src/types/api.ts`, named below in `code`. Interactive docs: `/api/docs` (development only).

**Auth.** Login sets three cookies: `fp_access` and `fp_refresh` (HttpOnly) and `fp_csrf` (readable). Every request that is not
GET must send the `fp_csrf` value in the `X-CSRF-Token` header. `GET /auth/csrf` sets `fp_csrf` for visitors who have none, so
login and registration are protected too. On a 401, call `POST /auth/refresh` once and retry.

**Language.** Send `Accept-Language: it` for Italian texts, names and errors; anything else gives English.

**Errors.** `{"detail": "message for the user"}`; 422 validation errors carry FastAPI's list in `detail`.
400 rule broken, 401 not signed in, 403 not allowed or bad CSRF, 404 missing or not yours, 409 conflict, 429 rate limited, 503 external source down.
Before onboarding, every endpoint that needs a profile returns 409.

| Method and path | Body or query | Returns |
|---|---|---|
| GET /auth/csrf | | 204 |
| POST /auth/register | `{email, password}` (password 10-128 characters) | 201 `User` |
| POST /auth/login | `{email, password}` | `User` |
| POST /auth/refresh, POST /auth/logout | | 204 |
| POST /auth/password-reset | `{email}` | 202, always |
| POST /auth/password-reset/confirm | `{token, password}` | 204 |
| GET /users/me | | `User` |
| PUT /users/me/locale | `{locale: "en" \| "it"}` | `User` |
| POST /users/me/password | `{current_password, new_password}` | 204 |
| DELETE /users/me | `{password}` | 204 |
| GET /profile, PUT /profile | `ProfileInput` (PUT creates or replaces; `session_minutes` is 90 or more at a gym, see README) | `Profile` |
| PATCH /profile/reminders | `{kind: boolean, ...}` | `Profile` |
| GET /profile/exclusions | | `{exclusions: string[], allergies: [...]}` |
| PUT /profile/exclusions | the same shape; upcoming meals that break the new rules are replaced | the same shape |
| GET /challenges/current | | `Challenge` or `null` |
| POST /challenges | `{start: "this_week" \| "next_monday"}` | 201 `Challenge` |
| POST /challenges/current/stop | | `Challenge` |
| GET /challenges/current/report | | `FinalReport` |
| GET /training/calendar | `?start=&end=` (at most 200 days) | `WorkoutSummary[]` |
| GET /training/print | `?first=&weeks=` (week number, 1-20 weeks) | `TrainingPrintWeek[]` |
| GET /exercises | `?q=&pattern=&available=` | `Exercise[]` |
| GET /exercises/{id} | | `Exercise & {alternatives: Exercise[]}` |
| GET /workouts/{id} | | `Workout` |
| POST /workouts/{id}/start | | `Workout` |
| PUT /workouts/{id}/exercises/{we_id}/sets/{n} | `{amount, weight_kg}` | `Workout` |
| DELETE /workouts/{id}/exercises/{we_id}/sets/{n} | | `Workout` |
| GET /workouts/{id}/exercises/{we_id}/alternatives | | `Exercise[]` |
| PUT /workouts/{id}/exercises/{we_id} | `{exercise_id, apply_to: "this" \| "remaining"}` | `Workout` |
| POST /workouts/{id}/complete | `WorkoutLogInput` | `Workout` |
| PATCH /workouts/{id}/schedule | `{scheduled_on}` (same week, free day) | `Workout` |
| GET /meal-plans | `?week=` (any day in the week) | `MealPlan` or `null` |
| POST /meal-plans/print | `{week, weeks}` (1-4); plans missing weeks first | `RecipesPrintWeek[]` |
| POST /meal-plans | `{week, regenerate: boolean}` | 201 `MealPlan` |
| GET /meal-plans/meals/{id} | | `MealDetail` |
| PATCH /meal-plans/meals/{id} | `{completed}` | `Meal` |
| PUT /meal-plans/meals/{id}/recipe | `{recipe_id}`; `null` picks another suitable one | `Meal` |
| PUT /meal-plans/meals/{id}/ingredients/{ing_id} | `{food_id?, grams?}` | `Meal` |
| GET /meal-plans/prep | `?week=` | `PrepPlan` or `null` |
| PATCH /meal-plans/prep/tasks/{id} | `{checked}` | `PrepPlan` |
| GET /recipes | `?q=&slot=breakfast\|snack\|lunch\|dinner&favorites=&max_minutes=&include_blocked=` | `RecipeSummary[]` |
| GET /recipes/{id} | | `Recipe` |
| PUT, DELETE /recipes/{id}/favorite | | 204 |
| GET /recipes/discover | `?q=&area=Italian` (TheMealDB) | `{external_id, title, image_url, saved_recipe_id: string \| null}[]` |
| POST /recipes/discover/{external_id} | saves the recipe to the catalogue | 201 `Recipe` |
| GET /nutrition/foods | `?q=` local catalogue | `Food[]` |
| GET /nutrition/usda | `?q=` | `{external_id, name, per_100g}[]` |
| POST /nutrition/usda/{external_id} | saves as a private food | 201 `Food` |
| GET /nutrition/products | `?q=` (Open Food Facts) | `Product[]` |
| GET /nutrition/products/{barcode} | | `Product` = `{barcode, name, brand, image_url, ingredients_text, allergens, allergens_verified, per_100g, blocked_by}` |
| POST /nutrition/products/{barcode} | saves as a private food | 201 `Food` |
| GET /shopping | `?week=` | `ShoppingList` or `null` |
| POST /shopping/{list_id}/items | `{name, category, note}` | 201 `ShoppingItem` |
| PATCH /shopping/items/{id} | `{checked}` | `ShoppingItem` |
| DELETE /shopping/items/{id} | manual items only | 204 |
| GET /progress/dashboard | | `Dashboard` |
| GET /progress/logs/{date}, PUT /progress/logs/{date} | any `DailyLog` fields; omitted ones are kept | `DailyLog` |
| GET /progress/overview | | `ProgressOverview` |
| GET /progress/exercises/{exercise_id} | | `ExerciseHistory` |
| GET /reviews | | `WeeklyReview[]` |
| GET /reviews/{week_number}, PUT /reviews/{week_number} | `ReviewInput` | `ReviewScreen` |
| GET /notifications | | `{unread: number, items: AppNotification[]}` |
| POST /notifications/{id}/read, POST /notifications/read-all | | 204 |
| GET /health | | `{status: "ok"}` |
