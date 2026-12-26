import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { mockApi, plan, recipe, renderPage, summary } from "@/features/nutrition/tests/fixtures";
import { todayIso } from "@/utils/format";

import { RecipePage } from "./recipe-page";
import { RecipesPage } from "./recipes-page";

it("filters by meal and marks recipes that break a rule", async () => {
  const user = userEvent.setup();
  const calls = mockApi(({ path }) => ({
    body: path.includes("include_blocked")
      ? [{ ...summary("r-9", "Prawn rice"), blocked_by: ["Contains crustaceans (allergy)"] }]
      : [summary("r-1", "Lentil bowl")],
  }));
  renderPage(<RecipesPage />);
  expect(await screen.findByText("Lentil bowl")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Lunch" }));
  await waitFor(() => expect(calls.at(-1)?.path).toBe("/recipes?slot=lunch"));
  await user.click(screen.getByRole("checkbox", { name: "Also show recipes that break my rules" }));
  expect(await screen.findByText(/Not for you: Contains crustaceans/)).toBeInTheDocument();
});

it("puts a recipe on the plan for today", async () => {
  const user = userEvent.setup();
  const calls = mockApi(({ path }) => ({ body: path.startsWith("/recipes") ? recipe : plan() }));
  renderPage(<RecipePage />, "/recipes/:id", "/recipes/r-1");
  await user.click(await screen.findByRole("button", { name: "Add to my week" }));
  await user.click(await screen.findByRole("button", { name: "Add this recipe" }));
  await waitFor(() =>
    expect(calls.find((call) => call.method === "PUT")).toMatchObject({
      path: `/meal-plans/meals/${todayIso()}-lunch/recipe`,
      body: { recipe_id: "r-1" },
    }),
  );
});

it("never offers a blocked recipe for the plan", async () => {
  mockApi(() => ({ body: { ...recipe, blocked_by: ["You exclude lentils"] } }));
  renderPage(<RecipePage />, "/recipes/:id", "/recipes/r-1");
  expect(await screen.findByText("This recipe breaks your rules")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Add to my week" })).not.toBeInTheDocument();
});
