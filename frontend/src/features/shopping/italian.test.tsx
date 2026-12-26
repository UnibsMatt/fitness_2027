import { screen } from "@testing-library/react";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

beforeAll(() => {
  localStorage.setItem("fiveplate-locale", "it");
  vi.resetModules();
});
afterAll(() => localStorage.removeItem("fiveplate-locale"));

it("shows the list in Italian with a decimal comma", async () => {
  const { ShoppingPage } = await import("./shopping-page");
  const { mockApi, renderPage } = await import("@/features/nutrition/tests/fixtures");
  const item = {
    id: "1", name: "Carote", category: "vegetables", grams: 1500, unit_name: null, unit_grams: null, note: "",
    checked: false, is_manual: false, in_pantry: false,
  };
  mockApi(() => ({ body: { id: "l-1", week_start: "2026-01-05", items: [item] } }));
  renderPage(<ShoppingPage />);
  expect(await screen.findByText("1,5 kg")).toBeInTheDocument();
  expect(screen.getByText("Ne manca 1 su 1")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Verdura" })).toBeInTheDocument();
});
