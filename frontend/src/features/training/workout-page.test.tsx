import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/services/client";
import type { Workout } from "@/types/api";
import { addDays, todayIso } from "@/utils/format";
import { makeEntry, makeExercise, makeWorkout } from "./fixtures";
import { renderRoute } from "./render-route";
import { withSet } from "./workout/set-logic";
import { WorkoutPage } from "./workout-page";

let server: Workout;
const show = () => renderRoute(<WorkoutPage />, "/training/workouts/:id", "/training/workouts/w-1");
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const findButton = (name: string | RegExp) => screen.findByRole("button", { name });

beforeEach(() => {
  server = makeWorkout();
  vi.spyOn(api, "get").mockImplementation(async (path) =>
    (path.endsWith("/alternatives") ? [makeExercise({ id: "ex-9", name: "Leg press" })] : server) as never,
  );
  vi.spyOn(api, "put").mockImplementation(async (path, body) => {
    const [, exerciseId = "", number] = /exercises\/([^/]+)\/sets\/(\d+)/.exec(path) ?? [];
    const values = body as { amount: number; weight_kg: number | null };
    server = withSet(server, { exerciseId, setNumber: Number(number), ...values });
    return server as never;
  });
});

describe("logging sets", () => {
  it("saves the set, shows it and starts the rest timer", async () => {
    show();
    fireEvent.change(await screen.findByRole("textbox", { name: /^Weight in kg/ }), { target: { value: "12,5" } });
    click("Reps: 1 more");
    click("Log set 1 of 2");
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/workouts/w-1/exercises/we-1/sets/1", { amount: 9, weight_kg: 12.5 }),
    );
    expect(await screen.findByText("9 × 12.5 kg")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Rest timer" })).toHaveTextContent("1:30");
    expect(screen.getByRole("button", { name: "Log set 2 of 2" })).toBeInTheDocument();
  });

  it("keeps the second set on screen while the first is still being saved", async () => {
    const answers: (() => void)[] = [];
    const save = vi.mocked(api.put).getMockImplementation()!;
    vi.mocked(api.put).mockImplementation(async (path, body) => {
      await new Promise<void>((resolve) => answers.push(resolve));
      return save(path, body) as never;
    });
    show();
    fireEvent.click(await findButton("Log set 1 of 2"));
    fireEvent.click(await findButton("Log set 2 of 2"));
    const next = await findButton("Next: Reverse lunge");
    await waitFor(() => expect(answers).toHaveLength(1));
    answers[0]!();
    await waitFor(() => expect(answers).toHaveLength(2)); // sent one after the other
    expect(next).toBeInTheDocument();
    answers[1]!();
    await waitFor(() => expect(server.completed_sets).toBe(2));
  });

  it("goes back to the saved state when a set cannot be saved", async () => {
    let fail = () => {};
    vi.mocked(api.put).mockImplementation(
      () => new Promise((_resolve, reject) => (fail = () => reject(new Error("Offline")))),
    );
    show();
    fireEvent.click(await findButton("Log set 1 of 2"));
    expect(await findButton("Log set 2 of 2")).toBeInTheDocument();
    await waitFor(() => expect(api.put).toHaveBeenCalled());
    fail();
    expect(await findButton("Log set 1 of 2")).toBeInTheDocument();
  });

  it("has no weight field for bodyweight exercises and sends no weight", async () => {
    show();
    fireEvent.click(await findButton(/^Reverse lunge/));
    expect(screen.queryByLabelText(/^Weight in kg/)).not.toBeInTheDocument();
    click("Log set 1 of 2");
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/workouts/w-1/exercises/we-2/sets/1", { amount: 8, weight_kg: null }),
    );
  });
});

describe("swapping", () => {
  it("swaps in all remaining workouts", async () => {
    show();
    fireEvent.click(await findButton("Swap"));
    fireEvent.click(await screen.findByRole("radio", { name: /^Leg press/ }));
    fireEvent.click(screen.getByRole("radio", { name: /^All remaining workouts/ }));
    vi.mocked(api.put).mockResolvedValue(server as never);
    click("Swap exercise");
    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/workouts/w-1/exercises/we-1", { exercise_id: "ex-9", apply_to: "remaining" }),
    );
  });

  it("is closed once sets are logged", async () => {
    server = makeWorkout({ exercises: [makeEntry({ sets: [{ set_number: 1, amount: 8, weight_kg: 10 }] })] });
    show();
    fireEvent.click(await findButton("Swap"));
    expect(screen.getByRole("dialog")).toHaveTextContent("You already logged sets here");
    expect(screen.queryByRole("button", { name: "Swap exercise" })).not.toBeInTheDocument();
  });
});

describe("finishing", () => {
  it("needs the answers, tells people to stop when something hurts, then shows the summary", async () => {
    vi.spyOn(api, "post").mockImplementation(async (_path, body) => {
      server = { ...server, status: "completed", log: body as Workout["log"] };
      return server as never;
    });
    show();
    fireEvent.click(await findButton("Finish"));
    const dialog = within(await screen.findByRole("dialog"));
    const pick = (group: string, score: string) =>
      fireEvent.click(within(dialog.getByRole("radiogroup", { name: group })).getByRole("radio", { name: score }));

    fireEvent.click(dialog.getByRole("button", { name: "Save workout" }));
    expect(dialog.getByRole("alert")).toHaveTextContent("Answer effort, energy and pain");
    expect(api.post).not.toHaveBeenCalled();

    pick("Effort", "3");
    pick("Energy", "4");
    fireEvent.click(dialog.getByRole("radio", { name: /^Yes, I felt pain/ }));
    expect(dialog.getByText("Stop the movement that hurt.")).toBeInTheDocument();
    expect(dialog.getByText(/doctor or physiotherapist/)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Save workout" }));

    expect(await screen.findByText("What you did")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/workouts/w-1/complete", {
      duration_minutes: 30, effort: 3, energy: 4, had_pain: true, notes: "",
    });
  });
});

describe("before the start", () => {
  it("cannot start a workout planned for later", async () => {
    server = makeWorkout({ status: "planned", scheduled_on: addDays(todayIso(), 2), notices: ["Ask your doctor first."] });
    show();
    expect(await screen.findByText(/You can start this on/)).toBeInTheDocument();
    expect(screen.getByText("Ask your doctor first.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start workout" })).not.toBeInTheDocument();
  });

  it("lets a missed workout be done anyway, without blame", async () => {
    server = makeWorkout({ status: "missed", scheduled_on: addDays(todayIso(), -1) });
    vi.spyOn(api, "post").mockImplementation(async () => (server = makeWorkout()) as never);
    show();
    expect(await screen.findByText("Not done")).toBeInTheDocument();
    click("Do it anyway");
    expect(await findButton("Log set 1 of 2")).toBeInTheDocument();
  });
});
