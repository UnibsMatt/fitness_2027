import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

beforeAll(() => {
  localStorage.setItem("fiveplate-locale", "it");
  vi.resetModules();
});
afterAll(() => localStorage.removeItem("fiveplate-locale"));

it("states the allergy rules in Italian without weakening them", async () => {
  const user = userEvent.setup();
  const { ExclusionsPage } = await import("../exclusions-page");
  const { mockApi, renderPage } = await import("./fixtures");
  mockApi(() => ({ body: { exclusions: [], allergies: [] } }));
  renderPage(<ExclusionsPage />);

  const allergies = await screen.findByRole("region", { name: "Allergie e intolleranze" });
  expect(allergies).toHaveTextContent("Escludiamo anche gli alimenti di cui non possiamo confermare gli allergeni.");
  expect(allergies).toHaveTextContent("«può contenere»");
  await user.click(within(allergies).getByRole("checkbox", { name: "Latte" }));
  expect(within(allergies).getByRole("radio", { name: "Allergia" })).toBeChecked();
  expect(within(allergies).getByRole("radio", { name: "Intolleranza" })).not.toBeChecked();
  expect(screen.getByRole("button", { name: "Escludi funghi" })).toBeInTheDocument();
});
