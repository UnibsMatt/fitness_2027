# Fiveplate

A personal fitness coach for a 20-week challenge. It plans your training for 3, 4 or 5 days a week, five meals a day,
Sunday meal prep and the shopping list, and adapts each week to how the last one went. In Italian and English.

React and FastAPI with PostgreSQL, run by Docker Compose.

## Quick start

You need Docker with Compose.

1. Copy `.env.example` to `.env`.
2. Set `POSTGRES_PASSWORD` and `JWT_SECRET`. The file shows a command that creates secrets.
3. Start it:

   ```
   docker compose up -d --build
   ```

4. Open http://localhost:8080 and create an account.

The first start creates the database and loads the exercise, food and recipe catalogue. `docker compose ps` shows when all
four services are healthy.

## Use it from your phone

Login cookies are only sent over HTTPS, with an exception for `http://localhost` in most browsers (not Safari). To open the
app from a phone you have two options:

- **HTTPS (recommended).** Put any HTTPS proxy or private tunnel in front of port 8080, and set `APP_URL` in `.env` to its
  `https://` address.
- **Plain HTTP at home.** Set `COOKIE_SECURE=false`, run `docker compose up -d`, and open `http://<your computer's IP>:8080`.
  Anyone on that network could then read passwords and cookies, so only do this on a network you trust.

## Configuration

Every setting is explained in [.env.example](.env.example). Two are worth knowing about:

- `USDA_API_KEY` turns on the USDA food search. The built-in foods work without it.
- `SMTP_HOST` and the settings next to it turn on password-reset emails. Without them, no reset email is sent.

## Development

```
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

This reloads backend and frontend code as you edit, and serves API docs at `/api/docs`.

**Backend tests** need Python 3.13 and a PostgreSQL server where they can create databases:

```
cd backend
pip install -e ".[dev]"
TEST_DATABASE_URL=postgresql+psycopg://postgres:<password>@127.0.0.1:5432/postgres pytest -n 4
```

**Frontend checks** run in `frontend/` after `npm ci`: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

After changing a model, create a migration with `alembic revision --autogenerate -m "what changed"`. Migrations run at start-up.

## How it is built

| Folder | Contents |
|---|---|
| `backend/app/api` | HTTP routes, no business logic |
| `backend/app/services/training`, `challenge` | Splits, sets and reps, load advice, weekly adaptation |
| `backend/app/services/nutrition`, `recipes` | Exclusion rules, meal planner, shopping, Sunday prep |
| `backend/app/integrations` | Cached clients for the food APIs |
| `backend/app/seed` | The built-in catalogue |
| `frontend/src/features` | One folder per area of the app |
| `nginx` | Reverse proxy and security headers |

See [docs/API.md](docs/API.md) for the endpoints, [docs/DESIGN.md](docs/DESIGN.md) for the design system and
[docs/I18N.md](docs/I18N.md) for the languages.

**What a session contains.** Warm-up, weights, abs, one block of cardio and stretching. A gym session lasts 90, 105 or 120 minutes,
as you choose. Lighter weeks have fewer sets and fill the time with easy cardio and stretching. Sessions can be shorter at home, and
for people under 18, over 65 or with a health condition. Plans made with older rules are rebuilt once, from today on; workouts you
started or finished stay as they are.

**How weeks adapt.** Each finished week is reviewed, using your feedback if you gave any and your logs if not. Pain, poor
sleep, low energy or low recovery make the next week lighter. Missed sessions, or no recovery information, keep it level. Only a
consistent, well-recovered week lets the plan get harder. Every fourth week is a recovery week.

## Food data

- **USDA FoodData Central (SR Legacy)**: nutrients of the built-in foods. `backend/scripts/build_usda_seed.py` rebuilds them from
  the public dataset; none are typed by hand.
- **Open Food Facts**: packaged products and barcodes, under the Open Database License.
- **TheMealDB**: extra recipes and photos.

A value is *verified* when it comes straight from a source, *estimated* when it is added up from a recipe's ingredients, and
*partial* when some ingredients have no data.

## Safety

- Nobody gets calorie targets, calorie deficits or weight-loss plans.
- The minimum age is 14. From 14 to 17, a guardian must agree, calories and body measurements are hidden, and training uses
  beginner exercises and moderate repetitions. Sessions last at most 90 minutes, as they do for people over 65 or with a health
  condition.
- People who report a health condition, and people over 65, are asked to have the plan checked by a professional.
- Allergies and unwanted foods are both strict exclusions, including ingredients hidden inside other foods. The app can't know
  about traces or a manufacturer's recipe changes: **always read the label if you have an allergy.**

Fiveplate is not medical advice.

## Backup and restore

```
docker compose exec -T postgres pg_dump -U fiveplate -Fc fiveplate > fiveplate.dump
docker compose exec -T postgres pg_restore -U fiveplate -d fiveplate --clean --if-exists < fiveplate.dump
```

Run these in bash or cmd; older versions of PowerShell damage binary files when redirecting. Restoring replaces the current data.

## Troubleshooting

- **A service isn't healthy:** `docker compose logs backend` (or `postgres`, `frontend`, `nginx`).
- **"password authentication failed":** the database keeps the password it was created with. Changing `POSTGRES_PASSWORD` later
  does not change it there.
- **Login seems to work, but you are sent back to the login page:** the browser dropped the cookie. See "Use it from your phone".
- **Port 8080 is taken:** set `HTTP_PORT` in `.env`.
