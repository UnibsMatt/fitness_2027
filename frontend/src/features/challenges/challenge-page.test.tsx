import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeChallenge, makeWeek } from "@/features/training/fixtures";
import { renderRoute } from "@/features/training/render-route";
import { api } from "@/services/client";
import type { Challenge } from "@/types/api";
import { ChallengePage } from "./challenge-page";

describe("ChallengePage", () => {
  let current: Challenge | null;
  beforeEach(() => {
    current = makeChallenge();
    vi.spyOn(api, "get").mockImplementation(async () => current as never);
    vi.spyOn(api, "post").mockImplementation(async (path) => {
      current = makeChallenge({ status: path.endsWith("/stop") ? "stopped" : "active" });
      return current as never;
    });
  });

  it("starts this week or next Monday", async () => {
    current = null;
    renderRoute(<ChallengePage />, "/challenge");
    fireEvent.click(await screen.findByRole("radio", { name: /^This week/ }));
    fireEvent.click(screen.getByRole("button", { name: "Start my 20 weeks" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/challenges", { start: "this_week" }));
    expect(await screen.findByRole("heading", { name: "Month by month" })).toBeInTheDocument();
  });

  it("shows five months, 20 weeks and why a week changed", async () => {
    const weeks = makeChallenge().weeks.with(1, makeWeek(2, { adaptation: "recover", adaptation_reasons: ["Sleep was short."] }));
    current = makeChallenge({ weeks, notices: ["Train with a coach present."] });
    renderRoute(<ChallengePage />, "/challenge");
    expect(await screen.findByRole("heading", { name: "Month 5: Consolidation" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /^Week \d+/, hidden: true })).toHaveLength(20);
    expect(screen.getByText("Sleep was short.")).toBeInTheDocument();
    expect(screen.getByText("Foundation goal")).toBeInTheDocument();
    expect(screen.getByText("Train with a coach present.")).toBeInTheDocument();
  });

  it("stops only after confirmation, then offers a new start", async () => {
    renderRoute(<ChallengePage />, "/challenge");
    const ask = await screen.findByRole("button", { name: "Stop this challenge" });
    fireEvent.click(ask);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Keep going" }));
    expect(api.post).not.toHaveBeenCalled();

    fireEvent.click(ask);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Stop challenge" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/challenges/current/stop"));
    expect(await screen.findByRole("heading", { name: "Ready to begin again?" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Stop this challenge" })).not.toBeInTheDocument();
  });
});
