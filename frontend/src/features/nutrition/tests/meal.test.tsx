import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import type { MealDetail } from "@/types/api";

import { MealPage } from "../meal-page";
import { mealDetail, mockApi, recipe, renderPage, rice, summary } from "./fixtures";

const open = () => renderPage(<MealPage />, "/nutrition/meals/:id", "/nutrition/meals/m-1");

it("swaps an ingredient for one of the safe substitutes", async () => {
  const user = userEvent.setup();
  let current: MealDetail = mealDetail;
  const calls = mockApi(({ method }) => {
    if (method === "PUT") {
      current = { ...current, customized: true, ingredients: [{ ...rice, food_id: "f-quinoa", name: "Quinoa" }] };
    }
    return { body: current };
  });
  open();
  await user.click(await screen.findByRole("button", { name: "Swap Brown rice" }));
  await user.click(await screen.findByRole("menuitem", { name: "Quinoa" }));
  expect(await screen.findByRole("spinbutton", { name: "Quinoa, grams" })).toHaveValue(80);
  expect(calls.find((call) => call.method === "PUT")).toMatchObject({
    path: "/meal-plans/meals/m-1/ingredients/i-rice",
    body: { food_id: "f-quinoa" },
  });
});

it("never sends an amount out of range", async () => {
  const user = userEvent.setup();
  const calls = mockApi(() => ({ body: mealDetail }));
  open();
  const grams = await screen.findByRole("spinbutton", { name: "Brown rice, grams" });
  await user.clear(grams);
  await user.type(grams, "5000{Enter}");
  expect(grams).toHaveValue(80);
  expect(calls.some((call) => call.method === "PUT")).toBe(false);
});

it("puts the old amount back and says why when a change is refused", async () => {
  const user = userEvent.setup();
  const calls = mockApi(({ method }) =>
    method === "PUT" ? { status: 409, body: { detail: "This meal is already done." } } : { body: mealDetail },
  );
  open();
  const grams = await screen.findByRole("spinbutton", { name: "Brown rice, grams" });
  await user.clear(grams);
  await user.type(grams, "120{Enter}");
  expect(await screen.findByText("This meal is already done.")).toBeInTheDocument();
  expect(calls.find((call) => call.method === "PUT")?.body).toEqual({ grams: 120 });
  expect(grams).toHaveValue(80);
});

it("swaps the whole meal with Surprise me", async () => {
  const user = userEvent.setup();
  let current: MealDetail = mealDetail;
  const soup = summary("r-2", "Bean soup");
  const calls = mockApi(({ method, path }) => {
    if (path.startsWith("/recipes")) return { body: [soup] };
    if (method === "PUT") current = { ...current, recipe: soup, full_recipe: { ...recipe, ...soup, steps: ["Warm the soup."] } };
    return { body: current };
  });
  open();
  await user.click(await screen.findByRole("button", { name: "Change recipe" }));
  await user.click(screen.getByRole("button", { name: "Surprise me" }));
  expect(await screen.findByText("Warm the soup.")).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(screen.getByRole("heading", { level: 1, name: "Bean soup" })).toBeInTheDocument();
  expect(calls.find((call) => call.method === "PUT")).toMatchObject({
    path: "/meal-plans/meals/m-1/recipe",
    body: { recipe_id: null },
  });
});
