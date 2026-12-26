import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import type { Ingredient, Meal, MealDetail, MealPlan, Nutrition, Recipe, RecipeSummary, Slot } from "@/types/api";
import { addDays, mondayOf, todayIso } from "@/utils/format";

// Whole pages with many controls: role queries in jsdom take seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

export const nutrition: Nutrition = {
  energy_kcal: null, protein_g: 24, carbs_g: 60, fat_g: 12, fiber_g: 9, basis: "estimated",
};

export const summary = (id: string, title: string): RecipeSummary => ({
  id, title, title_it: title, slots: ["lunch"], total_minutes: 25, cost: 1, tags: [], image_url: null,
  colors: [{ color: "#884422", share: 1 }], source: "fiveplate", nutrition, favorite: false, blocked_by: [],
});

export const rice: Ingredient = {
  id: "i-rice", food_id: "f-rice", name: "Brown rice", grams: 80, measure: "", unit_name: null, unit_grams: null,
  color: "#ccaa88", category: "grains", allergens: [],
};

export const recipe: Recipe = {
  ...summary("r-1", "Lentil bowl"), prep_minutes: 10, cook_minutes: 15, steps: ["Cook the rice."], ingredients: [rice],
  source_url: null, make_ahead: null, fridge_days: 3, freezable: false, fresh_note: null,
  substitutes: { "i-rice": [{ food_id: "f-quinoa", name: "Quinoa" }] },
};

export const meal = (slot: Slot, date: string, over: Partial<Meal> = {}): Meal => ({
  id: `${date}-${slot}`, slot, date, completed: false, customized: false, recipe: summary("r-1", "Lentil bowl"),
  ingredients: [rice], nutrition, ...over,
});

export const mealDetail: MealDetail = { ...meal("lunch", todayIso()), id: "m-1", full_recipe: recipe };

export const SLOTS: Slot[] = ["breakfast", "morning_snack", "lunch", "afternoon_snack", "dinner"];

/** This week, with every dinner left empty because nothing safe fits. */
export function plan(): MealPlan {
  const start = mondayOf(todayIso());
  return {
    id: "p-1", week_start: start, servings: 2, notes: ["Dinner has no safe recipe this week."],
    days: Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start, index);
      return {
        date, is_training_day: index % 2 === 0, nutrition,
        meals: SLOTS.map((slot) => meal(slot, date, slot === "dinner" ? { recipe: null, ingredients: [] } : {})),
      };
    }),
  };
}

export interface Call { method: string; path: string; body: unknown }
interface Reply { status?: number; body?: unknown }

/** Answers "/api" requests with `reply` and records them. */
export function mockApi(reply: (call: Call) => Reply | Promise<Reply>): Call[] {
  document.cookie = "fp_csrf=test";
  const calls: Call[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const call: Call = {
      method: init.method ?? "GET",
      path: url.replace(/^\/api/, ""),
      body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
    };
    calls.push(call);
    const { status = 200, body } = await reply(call);
    return new Response(status === 204 ? null : JSON.stringify(body ?? null), { status });
  });
  return calls;
}

/** An answer the test releases when it is ready. */
export function held() {
  let release: (reply: Reply) => void = () => {};
  const reply = new Promise<Reply>((resolve) => {
    release = resolve;
  });
  return { reply, release };
}

export function renderPage(element: ReactElement, path = "/", url = path) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path, element }, { path: "*", element: null }], { initialEntries: [url] });
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>,
  );
}
