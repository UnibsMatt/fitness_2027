import { fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { makeEntry, makeWorkout } from "./fixtures";

afterEach(() => {
  localStorage.removeItem("fiveplate-locale");
  vi.resetModules();
});

it("shows the workout in Italian, with decimal commas", async () => {
  localStorage.setItem("fiveplate-locale", "it");
  vi.resetModules(); // the language is read once, when the modules load
  const { api } = await import("@/services/client");
  const { renderRoute } = await import("./render-route");
  const { WorkoutPage } = await import("./workout-page");
  const workout = makeWorkout({
    exercises: [makeEntry({ suggested_weight_kg: 12.5, sets: [{ set_number: 1, amount: 9, weight_kg: 22.5 }] })],
  });
  vi.spyOn(api, "get").mockImplementation(async () => workout as never);

  renderRoute(<WorkoutPage />, "/training/workouts/:id", "/training/workouts/w-1");

  expect(await screen.findByText("9 × 22,5 kg")).toBeInTheDocument();
  expect(screen.getByText("2 serie da 8–12 ripetizioni")).toBeInTheDocument();
  const weight = screen.getByRole("textbox", { name: /^Peso in kg/ });
  expect(weight).toHaveValue("22,5");
  fireEvent.click(screen.getByRole("button", { name: "Peso in kg: 1 in più" }));
  expect(weight).toHaveValue("23");
  expect(screen.getByRole("button", { name: "Registra la serie 2 di 2" })).toBeInTheDocument();
});
