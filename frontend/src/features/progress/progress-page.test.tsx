import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeChallenge } from "@/features/training/fixtures";
import { renderRoute } from "@/features/training/render-route";
import { api } from "@/services/client";
import type { FinalReport, ProgressOverview } from "@/types/api";
import { ProgressPage } from "./progress-page";
import { ReportPage } from "./report-page";

const overview: ProgressOverview = {
  weeks: makeChallenge().weeks.map(({ number, phase, planned }) => ({
    number, phase, planned, completed: number === 1 ? 2 : 0, volume_kg: 0, meal_adherence: null,
  })),
  recovery: [], habits: [{ key: "workouts", label: "Workouts", rate: 0.5 }], records: [], exercises: [],
  body: [{ date: "2027-01-04", weight_kg: 70, waist_cm: null }], streak_weeks: 1,
};
const report: FinalReport = {
  is_final: false, weeks_done: 6, planned: 18, completed: 15, total_volume_kg: 12000, total_minutes: 600, phases: [],
  improvements: [], meal_adherence: null, journal: [], highlights: [],
};

describe("ProgressPage", () => {
  let allowBody: boolean;
  beforeEach(() => {
    allowBody = true;
    const answers: Record<string, () => unknown> = {
      "/progress/overview": () => overview,
      "/challenges/current": () => makeChallenge(),
      "/challenges/current/report": () => report,
      "/profile": () => ({ policy: { allow_body_metrics: allowBody } }),
    };
    vi.spyOn(api, "get").mockImplementation(async (path) => answers[path]?.() as never);
  });

  it("offers the same numbers as a table", async () => {
    renderRoute(<ProgressPage />, "/progress");
    fireEvent.click(await screen.findByRole("button", { name: "Show table: Workouts per week" }));
    const rows = within(screen.getByRole("region", { name: "Workouts per week, table" })).getAllByRole("row");
    expect(rows).toHaveLength(21);
    expect(rows[1]).toHaveTextContent("123"); // week 1, 2 done, 3 planned
  });

  it("shows weight only when the policy allows it", async () => {
    const { unmount } = renderRoute(<ProgressPage />, "/progress");
    expect(await screen.findByRole("heading", { name: "Weight" })).toBeInTheDocument();
    unmount();

    allowBody = false;
    renderRoute(<ProgressPage />, "/progress");
    expect(await screen.findByRole("heading", { name: "Consistency" })).toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(api.get).mock.calls.filter(([path]) => path === "/profile")).toHaveLength(2));
    await Promise.resolve();
    expect(screen.queryByRole("heading", { name: "Weight" })).not.toBeInTheDocument();
  });

  it("has a report that is useful midway", async () => {
    renderRoute(<ReportPage />, "/progress/report");
    expect(await screen.findByRole("heading", { name: "Your report so far" })).toBeInTheDocument();
    expect(screen.getByText(/You finished 15 of 18 workouts, trained for 10 h, moved 12,000 kg/)).toBeInTheDocument();
  });
});
