import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeWeek } from "@/features/training/fixtures";
import { renderRoute } from "@/features/training/render-route";
import { api } from "@/services/client";
import type { ReviewInput, ReviewMetrics, ReviewScreen } from "@/types/api";
import { ReviewPage } from "./review-page";

const metrics: ReviewMetrics = {
  planned: 3, completed: 2, missed: 1, set_completion: 0.9, avg_effort: 3, avg_energy: 4, avg_recovery: null, avg_sleep: 7.25,
  meal_adherence: 0.8, pain_reported: false, volume_kg: 4200,
};
const open: ReviewScreen = { week: makeWeek(1), can_submit: true, metrics, review: null, next_week: makeWeek(2) };
const pick = (group: string, score: RegExp) =>
  fireEvent.click(within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: score }));

describe("ReviewPage", () => {
  let data: ReviewScreen;
  beforeEach(() => {
    data = open;
    vi.spyOn(api, "get").mockImplementation(async (path) => {
      if (path === "/progress/dashboard") return { review_due: 1, challenge: null } as never;
      return (path === "/reviews" ? [] : data) as never;
    });
    vi.spyOn(api, "put").mockImplementation(async (_path, body) => {
      const review = { ...(body as ReviewInput), week_number: 1, submitted_by_user: true, metrics };
      data = { ...open, review: { ...review, decision: "hold", reasons: ["You did 2 of 3 workouts."] } };
      return data as never;
    });
  });

  it("opens the review that is due, needs every score, then explains the decision", async () => {
    renderRoute(<ReviewPage />, "/review");
    fireEvent.click(await screen.findByRole("button", { name: "Save and plan next week" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Pick a score");
    expect(api.put).not.toHaveBeenCalled();

    pick("Energy", /^4/);
    pick("Recovery", /^3/);
    pick("Difficulty", /^2/);
    fireEvent.change(screen.getByLabelText(/^Journal/), { target: { value: " Good week " } });
    fireEvent.click(screen.getByRole("button", { name: "Save and plan next week" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/reviews/1", { energy: 4, recovery: 3, difficulty: 2, journal: "Good week" }),
    );
    expect(await screen.findByText("Next week stays the same")).toBeInTheDocument();
    expect(screen.getByText("You did 2 of 3 workouts.")).toBeInTheDocument();
  });

  it("leaves out numbers nobody logged", async () => {
    renderRoute(<ReviewPage />, "/review/:week", "/review/1");
    expect(await screen.findByText("2 of 3")).toBeInTheDocument();
    expect(screen.queryByText("Average recovery")).not.toBeInTheDocument();
  });

  it("has no form when the week cannot be reviewed", async () => {
    data = { ...open, can_submit: false };
    renderRoute(<ReviewPage />, "/review/:week", "/review/1");
    expect(await screen.findByText("This review isn't open")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save and plan next week" })).not.toBeInTheDocument();
  });
});
