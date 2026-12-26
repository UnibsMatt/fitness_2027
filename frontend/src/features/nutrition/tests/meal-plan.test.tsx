import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { MealPlanPage } from "../meal-plan-page";
import { mockApi, plan, renderPage } from "./fixtures";

it("says plainly when a meal has no safe recipe, and hides energy the API withholds", async () => {
  mockApi(() => ({ body: plan() }));
  renderPage(<MealPlanPage />);
  expect(await screen.findByText("No safe recipe for this meal")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Pick a recipe" })).toHaveAttribute("href", expect.stringMatching(/-dinner$/));
  expect(screen.getAllByText("Lentil bowl")).toHaveLength(4);
  expect(screen.getByText("Dinner has no safe recipe this week.")).toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(/kcal|null/);
});

it("shows seven days by five meals on a wide screen", async () => {
  vi.spyOn(window, "matchMedia").mockReturnValue({
    matches: true, addEventListener() {}, removeEventListener() {},
  } as unknown as MediaQueryList);
  mockApi(() => ({ body: plan() }));
  renderPage(<MealPlanPage />);
  const table = await screen.findByRole("table");
  expect(within(table).getAllByRole("link")).toHaveLength(35);
  expect(within(table).getAllByText("Training")).toHaveLength(4);
  expect(within(table).getAllByText(/No safe recipe/)).toHaveLength(7);
});

it("asks before planning the week again", async () => {
  const user = userEvent.setup();
  const calls = mockApi(() => ({ body: plan() }));
  renderPage(<MealPlanPage />);
  await user.click(await screen.findByRole("button", { name: "Plan again" }));
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveTextContent("Meals you have marked done stay as they are.");
  expect(calls.some((call) => call.method === "POST")).toBe(false);
  await user.click(within(dialog).getByRole("button", { name: "Plan again" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(calls.find((call) => call.method === "POST")?.body).toEqual({ week: plan().week_start, regenerate: true });
});

it("plans a week that has no meals", async () => {
  const user = userEvent.setup();
  let made = false;
  mockApi(({ method }) => {
    made ||= method === "POST";
    return { body: made ? plan() : null };
  });
  renderPage(<MealPlanPage />);
  await user.click(await screen.findByRole("button", { name: "Plan this week" }));
  expect(await screen.findAllByText("Lentil bowl")).toHaveLength(4);
});
