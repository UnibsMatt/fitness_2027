import { describe, expect, it } from "vitest";

import { makeEntry, makeExercise, makeWorkout } from "../fixtures";
import { readSet, stepValue } from "./number-input";
import { nextOpenIndex, nextSetNumber, sessionMinutes, setText, startingValues, withSet, withoutSet } from "./set-logic";

const set = (set_number: number, amount = 10, weight_kg: number | null = 12) => ({ set_number, amount, weight_kg });

describe("sets", () => {
  it("fills the gap left by a removed set first", () => {
    expect(nextSetNumber(makeEntry())).toBe(1);
    expect(nextSetNumber(makeEntry({ sets: [set(2)] }))).toBe(1);
    expect(nextSetNumber(makeEntry({ sets: [set(1), set(2)] }))).toBeNull();
  });

  it("adds, replaces and removes sets, and keeps the count right", () => {
    const input = { exerciseId: "we-1", setNumber: 1, amount: 8, weight_kg: 10 };
    const twice = withSet(withSet(makeWorkout(), input), { ...input, amount: 9 });
    expect(twice.exercises[0]?.sets).toEqual([set(1, 9, 10)]);
    expect(twice.completed_sets).toBe(1);
    expect(withoutSet(twice, input).completed_sets).toBe(0);
  });

  it("looks forward for an open exercise, then back", () => {
    const done = makeEntry({ sets: [set(1), set(2)] });
    expect(nextOpenIndex([makeEntry(), done, makeEntry()], 1)).toBe(2);
    expect(nextOpenIndex([makeEntry(), done], 1)).toBe(0);
    expect(nextOpenIndex([done, done])).toBeNull();
  });

  it("prefills from this session, then the suggestion, within the target", () => {
    const previous = { date: "2027-01-01", sets: [set(1, 30, 9)] };
    expect(startingValues(makeEntry({ previous }), 1)).toEqual({ amount: 12, weight_kg: 12 });
    expect(startingValues(makeEntry({ previous, sets: [set(1, 9, 14)] }), 2)).toEqual({ amount: 9, weight_kg: 14 });
    const bodyweight = makeEntry({ exercise: makeExercise({ load_kind: "bodyweight" }), previous });
    expect(startingValues(bodyweight, 1).weight_kg).toBeNull();
  });

  it("writes sets the way people say them", () => {
    expect(setText(set(1), "reps")).toBe("10 × 12 kg");
    expect(setText(set(1, 10, null), "reps")).toBe("10 reps");
    expect(setText(set(1, 30, null), "seconds")).toBe("30 s");
  });

  it("falls back to the estimate when the workout was left open", () => {
    const now = Date.now();
    const startedAgo = (hours: number) => makeWorkout({ started_at: new Date(now - hours * 3_600_000).toISOString() });
    expect(sessionMinutes(startedAgo(0.5), now)).toBe(30);
    expect(sessionMinutes(startedAgo(20), now)).toBe(45);
  });
});

describe("number input", () => {
  it("steps to the next multiple and stops at the minimum", () => {
    expect(stepValue("21", 2.5, 1, 0)).toBe("22.5");
    expect(stepValue("22,5", 2.5, -1, 0)).toBe("20");
    expect(stepValue("", 2.5, 1, 0)).toBe("2.5");
    expect(stepValue("1", 1, -1, 1)).toBe("1");
  });

  it("reads decimal commas and rejects nonsense", () => {
    expect(readSet("10", "22,5", "reps")).toEqual({ values: { amount: 10, weight_kg: 22.5 } });
    expect(readSet("10", "", "reps")).toEqual({ values: { amount: 10, weight_kg: null } });
    for (const [amount, weight] of [["0", ""], ["2.5", ""], ["", ""], ["10", "abc"], ["10", "-5"]] as const) {
      expect(readSet(amount, weight, "reps")).toHaveProperty("error");
    }
  });
});
