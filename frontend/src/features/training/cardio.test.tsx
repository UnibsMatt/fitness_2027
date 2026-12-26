import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/services/client";
import type { Workout } from "@/types/api";
import { patternLabel } from "./exercises/labels";
import { makeEntry, makeExercise, makeWorkout } from "./fixtures";
import { renderRoute } from "./render-route";
import { setText, targetText, withSet } from "./workout/set-logic";
import { WorkoutPage } from "./workout-page";

const cardio = makeEntry({
  exercise: makeExercise({ name: "Stationary bike", pattern: "conditioning", unit: "seconds", load_kind: "bodyweight" }),
  target_sets: 1, target_min: 1860, target_max: 1860, rest_seconds: 60, suggested_weight_kg: null,
});

describe("a cardio block", () => {
  let server: Workout;
  beforeEach(() => {
    server = makeWorkout({ exercises: [cardio, makeEntry({ id: "we-2" })] });
    vi.spyOn(api, "get").mockImplementation(async () => server as never);
    vi.spyOn(api, "put").mockImplementation(async (_path, body) => {
      const values = body as { amount: number; weight_kg: number | null };
      server = withSet(server, { exerciseId: "we-1", setNumber: 1, ...values });
      return server as never;
    });
  });

  it("is written in minutes", () => {
    expect(targetText(cardio)).toBe("31 min");
    expect(setText({ amount: 1830, weight_kg: null }, "seconds")).toBe("30 min 30 s");
    expect(patternLabel("conditioning")).toBe("Cardio");
    expect(patternLabel("abs")).toBe("Abs");
  });

  it("is logged in minutes and saved in seconds", async () => {
    renderRoute(<WorkoutPage />, "/training/workouts/:id", "/training/workouts/w-1");
    const minutes = await screen.findByRole("textbox", { name: "Minutes" });
    expect(minutes).toHaveValue("31");
    expect(screen.getByText("1 set of 31 min")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Minutes: 1 more" }));
    fireEvent.click(screen.getByRole("button", { name: "Log set 1 of 1" }));
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/workouts/w-1/exercises/we-1/sets/1", { amount: 1920, weight_kg: null }),
    );
    expect(await screen.findByText("32 min")).toBeInTheDocument();
  });
});
