import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import type { Exclusions } from "../api";
import { ExclusionsPage } from "../exclusions-page";
import { mockApi, renderPage } from "./fixtures";

it("saves allergens and unwanted foods as separate rules, including a food typed but not added", async () => {
  const user = userEvent.setup();
  let saved: Exclusions = { exclusions: ["olives"], allergies: [] };
  const calls = mockApi(({ method, body }) => {
    if (method === "PUT") saved = body as Exclusions;
    return { body: saved };
  });
  renderPage(<ExclusionsPage />);

  const allergies = await screen.findByRole("region", { name: "Allergies and intolerances" });
  expect(within(allergies).getAllByRole("checkbox")).toHaveLength(14);
  const save = screen.getByRole("button", { name: "Save rules" });
  expect(save).toBeDisabled();

  await user.click(within(allergies).getByRole("checkbox", { name: "Milk" }));
  await user.click(within(allergies).getByRole("radio", { name: "Intolerance" }));

  const unwanted = screen.getByRole("region", { name: "Foods you just don't want" });
  await user.click(within(unwanted).getByRole("button", { name: "Leave out mushrooms" }));
  await user.click(within(unwanted).getByRole("button", { name: "Remove olives" }));
  await user.type(within(unwanted).getByLabelText("Food to leave out"), "  Capers ");
  await user.click(save);

  await waitFor(() =>
    expect(calls.find((call) => call.method === "PUT")?.body).toEqual({
      allergies: [{ allergen: "milk", kind: "intolerance" }],
      exclusions: ["mushrooms", "capers"],
    }),
  );
  expect(await screen.findByText("Your rules are saved.")).toBeInTheDocument();
});

it("keeps the edits when saving fails", async () => {
  const user = userEvent.setup();
  mockApi(({ method }) => (method === "PUT" ? { status: 503 } : { body: { exclusions: [], allergies: [] } }));
  renderPage(<ExclusionsPage />);
  await user.click(await screen.findByRole("checkbox", { name: "Peanuts" }));
  await user.click(screen.getByRole("button", { name: "Save rules" }));
  expect(await screen.findByText("Your rules were not saved. Try again.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Save rules" })).toBeEnabled();
  expect(screen.getByRole("checkbox", { name: "Peanuts" })).toBeChecked();
});
