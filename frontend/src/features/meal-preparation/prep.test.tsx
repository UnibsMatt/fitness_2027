import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { mockApi, plan, renderPage } from "@/features/nutrition/tests/fixtures";
import type { PrepPlan, PrepTask } from "@/types/api";

import { PrepPage } from "./prep-page";
import { clockAt, groupByStart, prepWeek } from "./prep-time";

afterEach(() => {
  vi.useRealTimers();
});

const task = (id: string, start_minute: number): PrepTask => ({
  id, start_minute, stage: "batch_cook", title: `Task ${id}`, detail: "", storage: "Fridge, 3 days", minutes: 20, checked: false,
});

it("groups tasks that start together and turns minutes into clock times", () => {
  const groups = groupByStart([task("b", 15), task("a", 0), task("c", 15)]);
  expect(groups.map((group) => [group.minute, group.tasks.length])).toEqual([[0, 1], [15, 2]]);
  expect(clockAt("10:50", 15)).toBe("11:05");
});

it("prepares the coming week on a Sunday and the current one otherwise", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 0, 10, 12)); // Saturday
  expect(prepWeek()).toBe("2026-01-05");
  vi.setSystemTime(new Date(2026, 0, 11, 12));
  expect(prepWeek()).toBe("2026-01-12");
});

it("ticks a task and links the daily list to the meal plan", async () => {
  const user = userEvent.setup();
  const meals = plan();
  let prep: PrepPlan = {
    week_start: meals.week_start, prep_day: meals.week_start, total_minutes: 90, tasks: [task("a", 0), task("b", 15)],
    fresh: [{ food: "Rocket", days: [meals.week_start] }], storage_tips: ["Cool food before it goes in the fridge."],
    daily: [{ date: meals.week_start, meals: [{ slot: "lunch", title: "Lentil bowl", status: "ready", note: "" }] }],
  };
  mockApi(({ method, path }) => {
    if (method === "PATCH") prep = { ...prep, tasks: prep.tasks.map((t) => (t.id === "a" ? { ...t, checked: true } : t)) };
    return { body: path.startsWith("/meal-plans/prep") ? prep : meals };
  });
  renderPage(<PrepPage />, "/prep", `/prep?week=${meals.week_start}`);
  await user.click(await screen.findByRole("checkbox", { name: /Task a/ }));
  expect(await screen.findByRole("img", { name: "1 of 2 tasks done" })).toBeInTheDocument();
  expect(await screen.findByRole("checkbox", { name: "Lunch done" })).toBeInTheDocument();
});
