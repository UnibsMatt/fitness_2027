import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { held, meal, mockApi, nutrition, renderPage, SLOTS } from "@/features/nutrition/tests/fixtures";
import type { ChallengeWeek, DailyLog, Dashboard, Workout, WorkoutSummary } from "@/types/api";
import { addDays, todayIso } from "@/utils/format";

import { DashboardPage } from "./dashboard-page";

const date = todayIso();

const weeks = Array.from({ length: 20 }, (_, index): ChallengeWeek => ({
  number: index + 1, phase: Math.floor(index / 4) + 1, starts_on: addDays(date, index * 7), ends_on: addDays(date, index * 7 + 6),
  is_deload: index % 4 === 3, status: index === 0 ? "current" : "upcoming", planned: 3, completed: 0, adaptation: null,
  adaptation_reasons: [],
}));

const next: WorkoutSummary = {
  id: "w-2", title: "Upper body", scheduled_on: addDays(date, 1), status: "planned", week_number: 1, phase: 1,
  is_deload: false, exercise_count: 5, set_count: 15, completed_sets: 0, estimated_minutes: 45,
};

const workout: Workout = {
  ...next, id: "w-1", title: "Lower body", scheduled_on: date, exercise_count: 1, set_count: 3, started_at: null,
  completed_at: null, log: null, notices: [],
  exercises: [{
    id: "we-1", position: 1, target_sets: 3, target_min: 8, target_max: 12, rest_seconds: 90, suggested_weight_kg: null,
    suggestion: "", previous: null, sets: [],
    exercise: {
      id: "e-1", key: "squat", name: "Goblet squat", pattern: "squat", muscles: [], equipment: [], level: 1,
      load_kind: "dumbbell", unit: "reps", description: "", technique: [], caution: "", available: true,
    },
  }],
};

const log: DailyLog = {
  date, water_ml: 500, notes: "", weight_kg: null, waist_cm: null, sleep_hours: 7, energy: null, recovery: null, soreness: null,
};

const today = (over: Partial<Dashboard> = {}): Dashboard => ({
  date, first_name: "Anna", policy: { is_minor: false, show_energy: true, allow_body_metrics: true, notices: [] },
  challenge: { status: "active", current_week: 1, phase: 1, phase_name: "Foundation", is_deload: false, weeks },
  workout, next_workout: next, meals: SLOTS.map((slot) => ({ ...meal(slot, date), id: slot })), nutrition, log,
  week: { planned: 3, completed: 1, remaining: 2, rest_days: [], shopping_total: 10, shopping_checked: 4 },
  review_due: null, ...over,
});

const show = (over: Partial<Dashboard> = {}) => {
  mockApi(() => ({ body: today(over) }));
  renderPage(<DashboardPage />);
};

it("puts today's workout first, with its exercises, meals and week", async () => {
  show({ review_due: 3 });
  expect(await screen.findByRole("link", { name: "Start workout" })).toHaveAttribute("href", "/training/workouts/w-1");
  expect(screen.getByText("Goblet squat")).toBeInTheDocument();
  expect(screen.getByText("3 × 8–12 reps")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Rest timer" })).toBeInTheDocument();
  expect(screen.getAllByRole("checkbox", { name: /done$/ })).toHaveLength(5);
  expect(screen.getByText("4 of 10 items ticked")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Review week 3/ })).toHaveAttribute("href", "/review/3");
  expect(document.body).not.toHaveTextContent("kcal");
});

it.each<[string, Partial<Dashboard>, string, string, string]>([
  ["a rest day", { workout: null }, "Rest day", "Upper body", "/training/workouts/w-2"],
  ["no challenge", { workout: null, next_workout: null, challenge: null }, "Twenty weeks, one plate at a time", "Set up my challenge", "/challenge"],
  ["a finished workout", { workout: { ...workout, status: "completed" } }, "Lower body", "See what you did", "/training/workouts/w-1"],
  ["no meal plan", { meals: [], nutrition: null }, "Lower body", "Plan my meals", "/nutrition"],
])("says what to do next on %s", async (_state, over, heading, link, href) => {
  show(over);
  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: new RegExp(link) })).toHaveAttribute("href", href);
});

it("names the start day before the challenge begins", async () => {
  const challenge = { ...today().challenge!, current_week: 0 };
  show({ workout: null, challenge });
  expect(await screen.findByRole("heading", { name: /^You start on/ })).toBeInTheDocument();
});

it("explains a recovery week", async () => {
  show({ challenge: { ...today().challenge!, is_deload: true } });
  expect(await screen.findByText("Recovery week.")).toBeInTheDocument();
});

it("hides body measurements when the policy does not allow them", async () => {
  show({ policy: { is_minor: true, show_energy: false, allow_body_metrics: false, notices: [] } });
  expect(await screen.findByLabelText("Sleep last night")).toBeInTheDocument();
  expect(screen.queryByLabelText("Weight")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Waist")).not.toBeInTheDocument();
});

it("counts quick water taps in order and shows them at once", async () => {
  const user = userEvent.setup();
  const first = held();
  let saved = log;
  const calls = mockApi(async ({ method, body }) => {
    if (method !== "PUT") return { body: today({ log: saved }) };
    if (saved.water_ml === 500) await first.reply;
    saved = { ...saved, ...(body as Partial<DailyLog>) };
    return { body: saved };
  });
  renderPage(<DashboardPage />);
  const add = await screen.findByRole("button", { name: /Add a glass/ });
  await user.click(add);
  await user.click(add);
  expect(await within(screen.getByRole("group", { name: "Water" })).findByText("1")).toBeInTheDocument();
  expect(saved.water_ml).toBe(500);
  first.release({});
  await waitFor(() => expect(saved.water_ml).toBe(1000));
  expect(calls.filter((call) => call.method === "PUT").map((call) => call.body)).toEqual([{ water_ml: 750 }, { water_ml: 1000 }]);
});

it("takes water and a meal tick back when saving fails", async () => {
  const user = userEvent.setup();
  const water = held();
  const tick = held();
  mockApi(({ method }) => (method === "PUT" ? water.reply : method === "PATCH" ? tick.reply : { body: today() }));
  renderPage(<DashboardPage />);
  await user.click(await screen.findByRole("button", { name: /Add a glass/ }));
  expect(await screen.findByText("0.75")).toBeInTheDocument();
  water.release({ status: 500 });
  expect(await screen.findByText("0.5")).toBeInTheDocument();

  const lunch = screen.getByRole("checkbox", { name: "Lunch done" });
  await user.click(lunch);
  await waitFor(() => expect(lunch).toBeChecked());
  expect(screen.getByText("1 of 5 done")).toBeInTheDocument();
  tick.release({ status: 500 });
  await waitFor(() => expect(lunch).not.toBeChecked());
});

it("saves sleep and notes on leaving the field, ignores impossible sleep and clears an emptied one", async () => {
  const user = userEvent.setup();
  let saved = log;
  const calls = mockApi(({ method, body }) => {
    if (method === "PUT") saved = { ...saved, ...(body as Partial<DailyLog>) };
    return { body: method === "PUT" ? saved : today({ log: saved }) };
  });
  const puts = () => calls.filter((call) => call.method === "PUT").map((call) => call.body);
  renderPage(<DashboardPage />);
  const sleep = await screen.findByLabelText("Sleep last night");
  fireEvent.change(sleep, { target: { value: "30" } });
  fireEvent.blur(sleep);
  expect(sleep).toHaveValue(7);
  expect(puts()).toEqual([]);
  await user.clear(sleep);
  await user.type(sleep, "7.5{Enter}");
  await waitFor(() => expect(puts()).toEqual([{ sleep_hours: 7.5 }]));
  await user.clear(sleep);
  await user.tab();
  await waitFor(() => expect(puts().at(-1)).toEqual({ sleep_hours: null }));
  await user.type(screen.getByLabelText("Notes"), "Slept well");
  await user.tab();
  await waitFor(() => expect(puts().at(-1)).toEqual({ notes: "Slept well" }));
  expect(screen.getByLabelText("Notes")).toHaveValue("Slept well");
});
