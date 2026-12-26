import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";

import { mockApi } from "@/test/mock-api";
import type { Ingredient, Meal, MealPlan, Recipe, RecipesPrintWeek, Slot } from "@/types/api";
import { addDays, mondayOf, todayIso } from "@/utils/format";

import { RecipesPrintPage } from "./recipes-print-page";

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  localStorage.removeItem("fiveplate-locale");
  vi.unstubAllGlobals();
});

const start = mondayOf(todayIso());
const rice: Ingredient = {
  id: "i-rice", food_id: "f-rice", name: "Brown rice", grams: 80, measure: "", unit_name: null, unit_grams: null,
  color: "#ccaa88", category: "grains", allergens: [],
};
const nutrition = { energy_kcal: null, protein_g: 24, carbs_g: 60, fat_g: 12, fiber_g: 9, basis: "estimated" as const };
const recipe: Recipe = {
  id: "r-1", title: "Lentil bowl", title_it: "Lentil bowl", slots: ["lunch"], total_minutes: 25, cost: 1, tags: [],
  image_url: null, colors: [], source: "fiveplate", nutrition, favorite: false, blocked_by: [], prep_minutes: 10,
  cook_minutes: 15, steps: ["Cook the rice."], ingredients: [rice], source_url: null, make_ahead: "Cook the lentils.",
  fridge_days: 3, freezable: false, fresh_note: null, substitutes: {},
};

const meal = (day: number, slot: Slot, over: Partial<Meal> = {}): Meal => ({
  id: `${day}-${slot}`, slot, date: addDays(start, day), completed: false, customized: false, recipe,
  ingredients: [rice], nutrition, ...over,
});

/** Monday: lunch and dinner share a recipe. Tuesday: the same with more rice, and an empty dinner. */
function week(): RecipesPrintWeek {
  const days = [
    [meal(0, "lunch"), meal(0, "dinner")],
    [meal(1, "lunch", { customized: true, ingredients: [{ ...rice, grams: 120 }] }), meal(1, "dinner", { recipe: null, ingredients: [] })],
  ];
  const plan: MealPlan = {
    id: "p-1", week_start: start, servings: 2, notes: [],
    days: days.map((meals, index) => ({ date: addDays(start, index), is_training_day: index === 0, meals, nutrition })),
  };
  return { plan, recipes: [recipe] };
}

const rules = { exclusions: ["mushrooms"], allergies: [{ allergen: "milk", kind: "allergy" }] };

function setup(planned: boolean, Page: ComponentType = RecipesPrintPage) {
  document.cookie = "fp_csrf=test";
  const calls = mockApi({
    [`GET /meal-plans?week=${start}`]: planned ? week().plan : () => new Response("null"),
    "POST /meal-plans/print": [week()],
    "GET /profile/exclusions": rules,
  });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <Page />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return calls;
}

const posts = (calls: ReturnType<typeof setup>) => calls.filter((call) => call.method === "POST");

it("plans nothing until asked, then sends the chosen weeks", async () => {
  const user = userEvent.setup();
  const calls = setup(false);
  await screen.findByRole("button", { name: "Prepare" });
  await user.click(screen.getByRole("radio", { name: "Next week" }));
  await user.click(screen.getByRole("radio", { name: "3 weeks" }));
  expect(screen.getByText("Weeks without a plan will be planned now.")).toBeInTheDocument();
  expect(posts(calls)).toHaveLength(0);
  expect(screen.getByRole("button", { name: /Print or save/ })).toBeDisabled();

  await user.click(screen.getByRole("button", { name: "Prepare" }));
  await screen.findByRole("table");
  expect(posts(calls).map((call) => call.body)).toEqual([{ week: addDays(start, 7), weeks: 3 }]);
});

it("prepares one planned week at once, with the rules, references and no invented values", async () => {
  const calls = setup(true);
  await screen.findByRole("table");
  expect(posts(calls).map((call) => call.body)).toEqual([{ week: start, weeks: 1 }]);
  expect(screen.queryByRole("button", { name: "Prepare" })).not.toBeInTheDocument();

  expect(screen.getByText(/Allergies: Milk\. Foods left out: mushrooms/)).toBeInTheDocument();
  expect(screen.getByText(/print it again\. Always read the label, including the “may contain” line/)).toBeInTheDocument();
  expect(screen.getByText(/You cook for 2: multiply them by 2/)).toBeInTheDocument();

  const [monLunch, monDinner, tueLunch, tueDinner] = screen.getAllByRole("article") as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  expect(screen.getAllByText("Cook the rice.")).toHaveLength(1);
  expect(monLunch).toHaveTextContent("Cook the rice.");
  expect(monLunch).toHaveTextContent("Keeps 3 days in the fridge.");
  expect(monDinner).toHaveTextContent(/Recipe on \w+, lunch\./);
  expect(within(monDinner).queryByText("Ingredients for one person")).not.toBeInTheDocument();
  expect(tueLunch).toHaveTextContent("Brown rice: 120 g");
  expect(tueLunch).toHaveTextContent("the steps may name the original food");
  expect(tueDinner).toHaveTextContent("Nothing planned: choose something you know is safe.");
  expect(document.body).not.toHaveTextContent("kcal");
});

it("never prints a meal as fine when its recipe is missing", async () => {
  document.cookie = "fp_csrf=test";
  mockApi({
    [`GET /meal-plans?week=${start}`]: week().plan,
    "POST /meal-plans/print": [{ ...week(), recipes: [] }],
    "GET /profile/exclusions": { exclusions: [], allergies: [] },
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <RecipesPrintPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  const [first] = await screen.findAllByRole("article");
  expect(first).toHaveTextContent("Don't cook it from this sheet");
  expect(first).not.toHaveTextContent("Brown rice");
  expect(screen.getByText(/no allergies, intolerances or foods to avoid/)).toBeInTheDocument();
});

it("keeps the safety texts in Italian", async () => {
  localStorage.setItem("fiveplate-locale", "it");
  vi.resetModules();
  const { RecipesPrintPage: Italian } = await import("./recipes-print-page");
  setup(true, Italian);
  await screen.findByRole("table");
  expect(screen.getByText(/Allergie: Latte\. Cibi esclusi: mushrooms/)).toBeInTheDocument();
  expect(screen.getByText(/stampala di nuovo\. Leggi sempre l'etichetta, anche la riga «può contenere»/)).toBeInTheDocument();
  expect(screen.getByText("Niente in programma: scegli qualcosa che sai che è sicuro.")).toBeInTheDocument();
});
