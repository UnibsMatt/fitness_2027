import { describe, expect, it } from "vitest";

import { fillDays, historyPoints, isIsolated } from "./chart-data";

describe("chart data", () => {
  it("keeps days without a log as gaps", () => {
    const days = fillDays([{ date: "2027-01-07", value: 7 }, { date: "2027-01-04", value: 6 }]);
    expect(days.map((day) => day.value)).toEqual([6, null, null, 7]);
    expect(isIsolated(days, 0)).toBe(true);
    expect(isIsolated(days, 1)).toBe(false);
    expect(fillDays([{ date: "2027-01-04", value: null }])).toEqual([]);
  });

  it("interrupts an exercise line after a long break", () => {
    const session = (date: string, weight: number | null) => ({
      date, week_number: 1, best_weight_kg: weight, best_amount: 10, volume_kg: 0,
    });
    const sessions = [session("2027-01-04", 20), session("2027-01-11", 22), session("2027-02-15", 20)];
    expect(historyPoints(sessions, "weight").map((point) => point.value)).toEqual([20, 22, null, 20]);
    expect(historyPoints(sessions, "amount").map((point) => point.value)).toEqual([10, 10, null, 10]);
  });
});
