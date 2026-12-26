import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { makeChallenge, makeEntry, makeExercise, makeWeek, makeWorkout } from "@/features/training/fixtures";
import { renderRoute } from "@/features/training/render-route";
import { mockApi, reply } from "@/test/mock-api";
import type { TrainingPrintWeek } from "@/types/api";
import { addDays, formatDate } from "@/utils/format";
import { TrainingPrintPage } from "./training-print-page";

const cardio = makeEntry({
  id: "we-3", target_sets: 1, target_min: 1800, target_max: 1800, rest_seconds: 0, suggested_weight_kg: null,
  exercise: makeExercise({
    id: "ex-3", name: "Brisk walk", pattern: "conditioning", unit: "seconds", load_kind: "bodyweight",
  }),
});

function printWeek(number: number): TrainingPrintWeek {
  const week = makeWeek(number);
  const workout = (id: string, scheduled_on: string) =>
    makeWorkout({ id, scheduled_on, status: "planned", exercises: [makeEntry(), cardio] });
  const wednesday = addDays(week.starts_on, 2);
  return { week, workouts: [workout("w-1", week.starts_on), workout("w-2", wednesday)] };
}

const show = (address = "/print/training") => renderRoute(<TrainingPrintPage />, "/print/training", address);

function routes(first: number, weeks: number, currentWeek = 3) {
  return mockApi({
    "GET /challenges/current": makeChallenge({ current_week: currentWeek, notices: ["Talk to your doctor first."] }),
    [`GET /training/print?first=${first}&weeks=${weeks}`]: [printWeek(first)],
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.removeItem("fiveplate-locale");
  vi.resetModules();
});

it("prints all seven days of the current week, rest days included", async () => {
  routes(3, 1);
  show();

  const week = await screen.findByRole("region", { name: "Week 3, Foundation" });
  const days = within(week).getAllByRole("heading", { level: 3 });
  expect(days).toHaveLength(7);
  expect(days.filter((day) => day.textContent?.endsWith("Rest day"))).toHaveLength(5);
  expect(days[0]).toHaveTextContent(formatDate(makeWeek(3).starts_on, "long"));
  expect(screen.getByText("Talk to your doctor first.")).toBeInTheDocument();
  expect(screen.getByText(/Stop if something hurts/)).toBeInTheDocument();
  // Technique notes only the first time in the week.
  expect(within(week).getAllByText(/Hold the weight close/)).toHaveLength(2);
});

it("shows cardio in minutes with a single tick box", async () => {
  routes(3, 1);
  show();

  const [row] = await screen.findAllByRole("row", { name: /Brisk walk/ });
  const cells = within(row!).getAllByRole("cell");
  expect(cells[0]).toHaveTextContent(/^30 min$/);
  expect(cells[2]).toHaveTextContent(/^Done$/);
  const [strength] = screen.getAllByRole("row", { name: /Goblet squat/ });
  expect(within(strength!).getAllByRole("listitem")).toHaveLength(2);
});

it("starts a month at the first week of its phase", async () => {
  const calls = routes(5, 4);
  show("/print/training?week=7&weeks=4");

  expect(await screen.findByRole("region", { name: "Week 5, Consistency" })).toBeInTheDocument();
  expect(calls.map((call) => call.path)).toContain("/training/print?first=5&weeks=4");
  expect(screen.getByRole("combobox", { name: "Start week" })).toHaveValue("7");
});

it("follows the controls", async () => {
  const calls = mockApi({
    "GET /challenges/current": makeChallenge({ current_week: 0 }),
    "GET /training/print?first=1&weeks=1": [printWeek(1)],
    "GET /training/print?first=9&weeks=1": [printWeek(9)],
    "GET /training/print?first=1&weeks=20": [printWeek(1)],
  });
  show();
  await screen.findByRole("region", { name: "Week 1, Foundation" });

  fireEvent.change(screen.getByRole("combobox", { name: "Start week" }), { target: { value: "9" } });
  await screen.findByRole("region", { name: "Week 9, Development" });
  fireEvent.change(screen.getByRole("combobox", { name: "How much" }), { target: { value: "20" } });
  await screen.findByRole("region", { name: "Week 1, Foundation" });

  expect(calls.at(-1)?.path).toBe("/training/print?first=1&weeks=20");
  expect(screen.getByRole("combobox", { name: "Start week" })).toBeDisabled();
});

it("offers to set up a challenge when there is nothing to print", async () => {
  mockApi({
    "GET /challenges/current": makeChallenge(),
    "GET /training/print?first=1&weeks=1": () => reply(404, { detail: "You don't have a challenge to print yet." }),
  });
  show();

  expect(await screen.findByRole("link", { name: "Set up my challenge" })).toHaveAttribute("href", "/challenge");
});

it("opens the print window", async () => {
  routes(3, 1);
  const print = vi.fn();
  vi.stubGlobal("print", print);
  show();
  await screen.findByRole("region", { name: "Week 3, Foundation" });

  fireEvent.click(screen.getByRole("button", { name: "Print or save as PDF" }));
  expect(print).toHaveBeenCalledOnce();
});

it("prints in Italian, with decimal commas", async () => {
  localStorage.setItem("fiveplate-locale", "it");
  vi.resetModules(); // the language is read once, when the modules load
  const { renderRoute: renderItalian } = await import("@/features/training/render-route");
  const { TrainingPrintPage: ItalianPage } = await import("./training-print-page");
  const item = printWeek(4);
  item.workouts = [{ ...item.workouts[0]!, exercises: [makeEntry({ suggested_weight_kg: 12.5 })] }];
  mockApi({
    "GET /challenges/current": makeChallenge({ current_week: 4 }),
    "GET /training/print?first=4&weeks=1": [item],
  });
  renderItalian(<ItalianPage />, "/print/training");

  expect(await screen.findByRole("region", { name: "Settimana 4, Fondamenta" })).toBeInTheDocument();
  expect(screen.getByText(/settimana di scarico/)).toBeInTheDocument();
  expect(screen.getByText("Consigliato: 12,5 kg")).toBeInTheDocument();
  expect(screen.getByText("2 × 8–12 ripetizioni")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Stampa o salva in PDF" })).toBeEnabled();
});
