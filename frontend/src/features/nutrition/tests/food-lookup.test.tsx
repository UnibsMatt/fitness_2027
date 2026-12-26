import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import type { Product } from "../api";
import { FoodLookupPage } from "../food-lookup-page";
import { mockApi, renderPage } from "./fixtures";

const product: Product = {
  barcode: "8001234567890", name: "Pesto", brand: "Casa", image_url: null, ingredients_text: "Basil, cashew nuts",
  allergens: ["nuts"], allergens_verified: false, blocked_by: ["Contains nuts (allergy)"],
  per_100g: { energy_kcal: null, protein_g: 5, carbs_g: 6, fat_g: 40, fiber_g: null },
};

it("looks a barcode up directly and says why the product is blocked", async () => {
  const user = userEvent.setup();
  const calls = mockApi(({ path }) => ({ body: path.includes(product.barcode) ? product : [] }));
  renderPage(<FoodLookupPage />);
  await user.click(screen.getByRole("tab", { name: "Products" }));
  await user.type(screen.getByLabelText("Product name or barcode number"), `${product.barcode}{Enter}`);
  expect(await screen.findByText("Not for you: Contains nuts (allergy)")).toBeInTheDocument();
  expect(screen.getByText("Allergens not confirmed. Known so far: Tree nuts")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Save Pesto" })).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent("kcal");
  expect(calls.map((call) => call.path)).toContain(`/nutrition/products/${product.barcode}`);
});

it("explains when an outside source is down and offers a retry", async () => {
  const user = userEvent.setup();
  mockApi(({ path }) => (path.startsWith("/nutrition/usda") ? { status: 503 } : { body: [] }));
  renderPage(<FoodLookupPage />);
  await user.click(screen.getByRole("tab", { name: "USDA" }));
  await user.type(screen.getByLabelText("Food name, in English"), "lentils{Enter}");
  expect(await screen.findByRole("alert")).toHaveTextContent("USDA FoodData Central isn't answering right now");
  expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
});
