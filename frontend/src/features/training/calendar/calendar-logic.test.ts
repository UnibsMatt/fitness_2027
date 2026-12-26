import { describe, expect, it } from "vitest";

import { makeChallenge, makeSummary } from "../fixtures";
import { buildWeeks, completionPercent, currentWeekNumber, moveOptions, upcomingWorkouts } from "./calendar-logic";

const TODAY = "2027-01-06"; // Wednesday of week 1
const monday = makeSummary({ id: "mon", scheduled_on: "2027-01-04", status: "completed" });
const tuesday = makeSummary({ id: "tue", scheduled_on: "2027-01-05", status: "missed" });
const friday = makeSummary({ id: "fri", scheduled_on: "2027-01-08" });
const workouts = [
  monday, tuesday, makeSummary({ id: "wed", scheduled_on: TODAY }), friday,
  makeSummary({ id: "next", scheduled_on: "2027-01-11", week_number: 2 }),
];
const weeks = buildWeeks(makeChallenge(), workouts, TODAY);
const first = weeks[0]!;

describe("calendar", () => {
  it("covers all 20 weeks with seven days each", () => {
    expect(weeks).toHaveLength(20);
    expect(weeks.every((week) => week.days.length === 7)).toBe(true);
    expect(weeks.at(-1)?.days.at(-1)?.date).toBe("2027-05-23"); // across the change to summer time
  });

  it("gives every day a state", () => {
    expect(first.days.map((day) => day.state)).toEqual([
      "completed", "not_done", "today", "rest", "planned", "rest", "rest",
    ]);
  });

  it("works out weekly completion", () => {
    expect(completionPercent(first)).toBe(25);
    expect(completionPercent({ planned: 0, completed: 0 })).toBeNull();
  });

  it("finds the current week, also before and after the challenge", () => {
    expect(currentWeekNumber(weeks, "2027-01-10")).toBe(1);
    expect(currentWeekNumber(weeks, "2027-01-11")).toBe(2);
    expect(currentWeekNumber(weeks, "2026-12-26")).toBe(1);
    expect(currentWeekNumber(weeks, "2027-08-01")).toBe(20);
  });

  it("lists what comes after today", () => {
    expect(upcomingWorkouts(weeks, TODAY, 3).map((workout) => workout.id)).toEqual(["fri", "next"]);
  });

  it("offers free days of the same week from today on, for planned and missed workouts", () => {
    const free = ["2027-01-07", "2027-01-09", "2027-01-10"];
    expect(moveOptions(first, friday, TODAY)).toEqual(free);
    expect(moveOptions(first, tuesday, TODAY)).toEqual(free);
    expect(moveOptions(first, monday, TODAY)).toEqual([]);
  });
});
