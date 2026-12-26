import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/services/client";
import type { Challenge } from "@/types/api";
import { addDays, formatDate, mondayOf, todayIso } from "@/utils/format";
import { CalendarPage } from "./calendar-page";
import { makeChallenge, makeSummary, makeWeek, makeWorkout } from "./fixtures";
import { renderRoute } from "./render-route";

const start = mondayOf(todayIso());
const sunday = addDays(start, 6);
const monday = addDays(start, 7);
/** Week 1 is this week and week 2 is all ahead, so its workout can move whatever day the test runs. */
const challenge = makeChallenge({
  start_date: start,
  end_date: addDays(start, 139),
  weeks: Array.from({ length: 20 }, (_, index) =>
    makeWeek(index + 1, { starts_on: addDays(start, index * 7), ends_on: addDays(start, index * 7 + 6) }),
  ),
});

describe("CalendarPage", () => {
  let current: Challenge | null;
  beforeEach(() => {
    current = challenge;
    vi.spyOn(api, "get").mockImplementation(async (path) =>
      (path === "/challenges/current"
        ? current
        : [makeSummary({ scheduled_on: monday, week_number: 2, title: "Upper body" })]) as never,
    );
  });

  it("shows a month of four weeks and asks for all 20", async () => {
    renderRoute(<CalendarPage />, "/training");
    expect(await screen.findByRole("region", { name: "Week 4" })).toHaveTextContent("Deload");
    expect(screen.queryByRole("region", { name: "Week 5" })).not.toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/training/calendar", { start, end: addDays(start, 139) });
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByRole("heading", { name: "Month 2: Consistency" })).toBeInTheDocument();
  });

  it("moves a workout to a free day in the same week", async () => {
    vi.spyOn(api, "patch").mockResolvedValue(makeWorkout() as never);
    renderRoute(<CalendarPage />, "/training", "/training?view=week&week=2");
    fireEvent.click(await screen.findByRole("button", { name: "Move Upper body" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByRole("button", { name: formatDate(sunday, "long") })).not.toBeInTheDocument();
    const target = addDays(monday, 2);
    fireEvent.click(dialog.getByRole("button", { name: formatDate(target, "long") }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/workouts/w-1/schedule", { scheduled_on: target }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("points to the challenge page when there is none", async () => {
    current = null;
    renderRoute(<CalendarPage />, "/training");
    expect(await screen.findByRole("link", { name: "Set up my challenge" })).toHaveAttribute("href", "/challenge");
  });
});
