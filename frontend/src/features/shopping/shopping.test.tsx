import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { held, mockApi, renderPage } from "@/features/nutrition/tests/fixtures";
import type { ShoppingItem, ShoppingList } from "@/types/api";

import { ShoppingPage } from "./shopping-page";

const item = (id: string, name: string, over: Partial<ShoppingItem> = {}): ShoppingItem => ({
  id, name, category: "vegetables", grams: 300, unit_name: null, unit_grams: null, note: "", checked: false,
  is_manual: false, in_pantry: false, ...over,
});
const list: ShoppingList = {
  id: "l-1", week_start: "2026-01-05",
  items: [
    item("1", "Carrots"),
    item("2", "Eggs", { category: "protein", grams: 240, unit_name: "egg", unit_grams: 60 }),
    item("3", "Olive oil", { category: "other", in_pantry: true }),
  ],
};

it("ticks at once, then takes back only the tick that failed", async () => {
  const user = userEvent.setup();
  const carrotSave = held();
  let items = list.items;
  mockApi(({ method, path }) => {
    if (method !== "PATCH") return { body: { ...list, items } };
    if (path.endsWith("/1")) return carrotSave.reply;
    items = items.map((entry) => (entry.id === "2" ? { ...entry, checked: true } : entry));
    return { body: items[1] };
  });
  renderPage(<ShoppingPage />);
  const carrots = await screen.findByRole("checkbox", { name: /Carrots/ });
  expect(screen.getByText("2 of 2 left to find")).toBeInTheDocument();

  await user.click(carrots);
  await waitFor(() => expect(carrots).toBeChecked());
  await user.click(screen.getByRole("checkbox", { name: /Eggs/ }));
  expect(await screen.findByText("All in the basket")).toBeInTheDocument();

  carrotSave.release({ status: 500 });
  await waitFor(() => expect(carrots).not.toBeChecked());
  expect(await screen.findByText("That tick was not saved. Try again.")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: /Eggs/ })).toBeChecked();
  expect(screen.getByText("1 of 2 left to find")).toBeInTheDocument();
});

it("counts pantry items apart, uses kitchen units and hides ticked items", async () => {
  const user = userEvent.setup();
  mockApi(() => ({ body: { ...list, items: [item("1", "Carrots", { checked: true }), ...list.items.slice(1)] } }));
  renderPage(<ShoppingPage />);
  expect(await screen.findByText("1 of 2 left to find")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Probably at home" })).toHaveTextContent("Olive oil");
  expect(screen.getByText("4 eggs (240 g)")).toBeInTheDocument();
  await user.click(screen.getByRole("switch", { name: "Hide ticked" }));
  expect(screen.queryByText("Carrots")).not.toBeInTheDocument();
});

it("adds and removes an item of the user's own", async () => {
  const user = userEvent.setup();
  let items = list.items;
  const calls = mockApi(({ method }) => {
    if (method === "DELETE") {
      items = list.items;
      return { status: 204 };
    }
    if (method !== "POST") return { body: { ...list, items } };
    const added = item("9", "Coffee", { category: "other", grams: null, is_manual: true });
    items = [...items, added];
    return { status: 201, body: added };
  });
  renderPage(<ShoppingPage />);
  await user.type(await screen.findByLabelText("Item"), "Coffee{Enter}");
  await user.click(await screen.findByRole("button", { name: "Remove Coffee" }));
  await waitFor(() => expect(screen.queryByText("Coffee")).not.toBeInTheDocument());
  expect(calls.find((call) => call.method === "POST")).toMatchObject({
    path: "/shopping/l-1/items",
    body: { name: "Coffee", category: "other", note: "" },
  });
  expect(screen.queryByRole("button", { name: "Remove Carrots" })).not.toBeInTheDocument();
});
